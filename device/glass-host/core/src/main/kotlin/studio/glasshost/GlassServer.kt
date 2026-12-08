package studio.glasshost

import org.java_websocket.WebSocket
import org.java_websocket.WebSocketImpl
import org.java_websocket.drafts.Draft
import org.java_websocket.drafts.Draft_6455
import org.java_websocket.enums.Opcode
import org.java_websocket.exceptions.InvalidDataException
import org.java_websocket.exceptions.LimitExceededException
import org.java_websocket.exceptions.WebsocketNotConnectedException
import org.java_websocket.framing.CloseFrame
import org.java_websocket.framing.Framedata
import org.java_websocket.handshake.ClientHandshake
import org.java_websocket.handshake.ServerHandshakeBuilder
import org.java_websocket.server.WebSocketServer
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/**
 * glass-host's local WebSocket server (decision 12, docs/plan/README.md): the Capability API at
 * `/ui` on 127.0.0.1 and the Control protocol at `/remote` on the LAN. A listening socket binds one
 * address, so the server listens twice: `/ui` only on 127.0.0.1, where nothing off the device can
 * reach it, and `/remote` on the address its caller gives (the plan binds the control channel to
 * the trusted LAN, p. 18). Each listener serves only its own path.
 *
 * Messages are handled as the mock host's transport handles them (tooling/preview/mock/plugin.ts):
 * text `JSON.parse` would reject is dropped, a binary message is read as UTF-8 text, and a message
 * over the listener's limit closes the socket with 1009. The limits are set from the contracts
 * ([UI_MESSAGE_LIMIT], [REMOTE_MESSAGE_LIMIT]), not from `ws`'s 100 MiB, because Java-WebSocket
 * reserves a frame's whole announced length as soon as its header arrives. Every call into [host]
 * runs on one thread, each socket's messages in the order they arrive; a socket's close can reach
 * the host before a message that was still being read, which the host then ignores ([Session]).
 *
 * Port 0 picks a free port; [uiPort] and [remotePort] report the ports bound. [onFailure] is called,
 * on a library thread, when a listener stops serving after [start] for any reason but [stop]:
 * Java-WebSocket stops a listener for good after a fatal error in one of its threads, such as
 * running out of memory. The other listener keeps serving.
 */
class GlassServer internal constructor(
    private val host: GlassHost,
    uiPort: Int,
    remoteAddress: InetAddress,
    remotePort: Int,
    private val onFailure: (IOException) -> Unit,
    uiMessageLimit: Int,
    remoteMessageLimit: Int,
) {
    constructor(
        host: GlassHost,
        uiPort: Int,
        remoteAddress: InetAddress,
        remotePort: Int,
        onFailure: (IOException) -> Unit,
    ) : this(host, uiPort, remoteAddress, remotePort, onFailure, UI_MESSAGE_LIMIT, REMOTE_MESSAGE_LIMIT)

    private val hostThread: ExecutorService = Executors.newSingleThreadExecutor { task ->
        Thread(task, "glass-host")
    }
    private val uiListener = Listener<CapabilityMessage>(
        InetSocketAddress(LOOPBACK, uiPort),
        "/ui",
        uiMessageLimit,
        encode = { it.toJson().toString() },
        connect = host::connectUi,
    )
    private val remoteListener = Listener<ControlMessage>(
        InetSocketAddress(remoteAddress, remotePort),
        "/remote",
        remoteMessageLimit,
        encode = { it.toJson().toString() },
        connect = host::connectRemote,
    )

    val uiPort: Int get() = uiListener.port

    val remotePort: Int get() = remoteListener.port

    /** Binds both listeners; throws, with both stopped, if either cannot listen within [timeoutMillis]. */
    fun start(timeoutMillis: Long = 10_000) {
        val listeners = listOf(uiListener, remoteListener)
        listeners.forEach { it.start() }
        // Wait for both to settle before stopping either, so that none binds after the stop.
        val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMillis)
        for (listener in listeners) {
            if (!listener.started.await(deadline - System.nanoTime(), TimeUnit.NANOSECONDS)) break
        }
        val failed = listeners.firstOrNull { it.started.count > 0 || it.failure != null }
        if (failed != null) {
            stop()
            throw IOException("glass-host could not listen on ${failed.address}", failed.failure)
        }
    }

    /** Closes every socket, stops both listeners and the host thread. */
    fun stop() {
        uiListener.stopping = true
        remoteListener.stopping = true
        uiListener.stop(STOP_TIMEOUT_MILLIS)
        remoteListener.stop(STOP_TIMEOUT_MILLIS)
        hostThread.shutdown()
        hostThread.awaitTermination(STOP_TIMEOUT_MILLIS.toLong(), TimeUnit.MILLISECONDS)
    }

    private fun onHostThread(task: () -> Unit) {
        try {
            hostThread.execute {
                try {
                    task()
                } catch (e: Exception) {
                    // One message's failure must not stop the host; the message is dropped.
                }
            }
        } catch (e: RejectedExecutionException) {
            // The server is stopping.
        }
    }

    /** One socket's [Connection], and the [Session] the host keeps for it. */
    private class Link<M>(private val socket: WebSocket, private val encode: (M) -> String) : Connection<M> {
        /** Set and read on the host thread only. */
        var session: Session? = null

        override fun send(message: M) {
            try {
                socket.send(encode(message))
            } catch (e: WebsocketNotConnectedException) {
                // The socket has closed; the host hears of it through Session.close.
            }
        }

        /**
         * A normal closure (1000). The mock's `ws.close()` sends no status code (the client sees 1005);
         * Java-WebSocket always sends one. No contract or client reads the code.
         */
        override fun close() = socket.close()
    }

    private inner class Listener<M>(
        address: InetSocketAddress,
        private val path: String,
        limit: Int,
        private val encode: (M) -> String,
        private val connect: (Connection<M>) -> Session,
    ) : WebSocketServer(address, listOf<Draft>(MessageLimit(limit))) {
        val started = CountDownLatch(1)

        @Volatile
        var failure: Exception? = null

        /** Set before [GlassServer.stop] stops this listener, so that its stop is not reported. */
        @Volatile
        var stopping = false

        @Volatile
        private var listening = false

        private val reported = AtomicBoolean(false)

        private val links = ConcurrentHashMap<WebSocket, Link<M>>()

        override fun onWebsocketHandshakeReceivedAsServer(
            conn: WebSocket,
            draft: Draft,
            request: ClientHandshake,
        ): ServerHandshakeBuilder {
            if (pathOf(request.resourceDescriptor) != path) {
                throw InvalidDataException(CloseFrame.POLICY_VALIDATION, "no such path")
            }
            return super.onWebsocketHandshakeReceivedAsServer(conn, draft, request)
        }

        override fun onStart() {
            listening = true
            started.countDown()
        }

        /** Every stop comes here: [GlassServer.stop]'s, and the library's own after a fatal error. */
        override fun stop(timeout: Int, closeMessage: String?) {
            try {
                super.stop(timeout, closeMessage)
            } finally {
                // The library interrupts its own stop after a fatal error, so this runs in finally.
                if (listening && !stopping && reported.compareAndSet(false, true)) {
                    onFailure(IOException("glass-host stopped listening for $path on port $port: $closeMessage"))
                }
            }
        }

        override fun onOpen(conn: WebSocket, handshake: ClientHandshake) {
            val link = Link(conn, encode)
            links[conn] = link
            onHostThread { link.session = connect(link) }
        }

        override fun onMessage(conn: WebSocket, message: String) = received(conn, message)

        override fun onMessage(conn: WebSocket, message: ByteBuffer) =
            received(conn, StandardCharsets.UTF_8.decode(message).toString())

        override fun onClose(conn: WebSocket, code: Int, reason: String?, remote: Boolean) {
            val link = links.remove(conn) ?: return
            onHostThread { link.session?.close() }
        }

        override fun onError(conn: WebSocket?, ex: Exception) {
            if (conn == null) {
                // The listener itself failed, for example because its port is taken.
                failure = ex
                started.countDown()
            }
        }

        private fun received(conn: WebSocket, text: String) {
            val link = links[conn] ?: return
            val message = JsonText.parse(text) ?: return
            onHostThread { link.session?.receive(message) }
        }
    }

    internal companion object {
        /**
         * The largest message `/ui` reads: 1 MiB. Counting only what the schema bounds, with the app
         * id `clock` and every character of every string written as a `\u` escape (12 bytes for one
         * outside the Basic Multilingual Plane), the Capability API's largest message, a storage.set
         * with a 65,536-character value, is 788,346 bytes; the limit is that rounded up to a power of
         * two (README.md, choice 11).
         */
        const val UI_MESSAGE_LIMIT = 1 shl 20

        /**
         * The largest message `/remote` reads: 4 KiB, the Control protocol's largest message counted
         * the same way, a hello with a 256-character pairing token (3,354 bytes), rounded up.
         */
        const val REMOTE_MESSAGE_LIMIT = 1 shl 12

        private val LOOPBACK: InetAddress = InetAddress.getByAddress("localhost", byteArrayOf(127, 0, 0, 1))
        private const val STOP_TIMEOUT_MILLIS = 2_000

        /**
         * The path of a request target: the target up to its query or fragment. For any target a
         * browser sends, that is the mock's `new URL(request.url, 'http://localhost').pathname`.
         * Unlike it, dot segments (`/x/../ui`) and a full URL (`http://host/ui`) are not resolved.
         */
        fun pathOf(target: String): String {
            val end = target.indexOfFirst { it == '?' || it == '#' }
            return if (end < 0) target else target.substring(0, end)
        }
    }
}

/**
 * RFC 6455 framing that closes a socket with 1009 once a message passes [limit] bytes, as `ws` does
 * with its `maxPayload`. Draft_6455 checks each frame's announced length against [limit] at its
 * header, before it reserves that length, but checks a fragmented message's total only at its first
 * and last frames, keeping every fragment in between; so the running total is checked here at each
 * frame. A socket's unfinished message thus holds at most [limit] bytes, plus one frame being read.
 */
private class MessageLimit(private val limit: Int) : Draft_6455(emptyList(), limit) {
    /** The bytes of the fragmented message being read; a socket's frames are read on one library thread. */
    private var fragments = 0L

    override fun processFrame(webSocketImpl: WebSocketImpl, frame: Framedata) {
        val size = frame.payloadData.remaining()
        when (frame.opcode) {
            Opcode.TEXT, Opcode.BINARY -> fragments = if (frame.isFin) 0 else size.toLong()
            Opcode.CONTINUOUS -> {
                fragments += size
                if (fragments > limit) throw LimitExceededException("Message limit reached.", limit)
                if (frame.isFin) fragments = 0
            }
            else -> Unit
        }
        super.processFrame(webSocketImpl, frame)
    }

    /** The library copies the draft for each socket; the copy must keep the limit. */
    override fun copyInstance(): Draft = MessageLimit(limit)
}
