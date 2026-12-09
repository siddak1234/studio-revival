package studio.glasshost

import kotlinx.serialization.json.JsonElement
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
import studio.glasshost.contract.CapabilityFailure
import studio.glasshost.contract.CapabilityFailureError
import studio.glasshost.contract.CapabilityFailureErrorCode
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.nio.ByteBuffer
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
 * text `JSON.parse` would reject is dropped; a binary message closes the socket with 1003, after the
 * messages before it; a message whose handling fails closes only its socket, with 1011, unless it is
 * a request at `/ui` with a usable id, which is answered with `internal`; a socket whose session
 * cannot be made is closed with 1011; and a message over the contract's limit for its path
 * ([UI_MESSAGE_LIMIT], [REMOTE_MESSAGE_LIMIT]) closes the socket with 1009. Every call into the host
 * runs on one thread, each socket's messages in the order they arrive; a socket's close can reach
 * the host before a message that was still being read, which the host then ignores ([Session]).
 *
 * Port 0 picks a free port; [uiPort] and [remotePort] report the ports bound. [onFailure] is called,
 * on a library thread, when a listener stops serving after [start] for any reason but [stop]:
 * Java-WebSocket stops a listener for good after a fatal error in one of its threads, such as
 * running out of memory. The other listener keeps serving.
 *
 * The internal constructor takes each listener's limit and its sessions' source, so that the tests
 * can serve sessions that fail, or a limit the library cannot reserve.
 */
class GlassServer internal constructor(
    uiPort: Int,
    remoteAddress: InetAddress,
    remotePort: Int,
    private val onFailure: (IOException) -> Unit,
    uiMessageLimit: Int,
    remoteMessageLimit: Int,
    connectUi: (Connection<CapabilityMessage>) -> Session,
    connectRemote: (Connection<ControlMessage>) -> Session,
    uiOrigin: String? = null,
) {
    /**
     * Serves [host]: each socket at `/ui` and `/remote` gets its [Session]. With [uiOrigin], `/ui`
     * takes only a socket opened by that origin's pages, to its own loopback address: the device's
     * page server, `http://127.0.0.1:<port>`, whose pages are the bundle. Without it, as in the dev
     * host, `/ui` takes any local client (README.md, choice 21).
     */
    constructor(
        host: GlassHost,
        uiPort: Int,
        remoteAddress: InetAddress,
        remotePort: Int,
        onFailure: (IOException) -> Unit,
        uiOrigin: String? = null,
    ) : this(
        uiPort,
        remoteAddress,
        remotePort,
        onFailure,
        UI_MESSAGE_LIMIT,
        REMOTE_MESSAGE_LIMIT,
        host::connectUi,
        host::connectRemote,
        uiOrigin,
    )

    private val hostThread: ExecutorService = Executors.newSingleThreadExecutor { task ->
        Thread(task, "glass-host")
    }
    private val uiListener = Listener<CapabilityMessage>(
        InetSocketAddress(LOOPBACK, uiPort),
        "/ui",
        uiMessageLimit,
        encode = { JsonText.write(it.toJson()) },
        connect = connectUi,
        // A request is answered, as the contract answers requests; anything else closes its socket.
        answerFailure = { message ->
            idToAnswer(message)?.let { id ->
                CapabilityFailure(id, CapabilityFailureError(CapabilityFailureErrorCode.INTERNAL, "glass-host failed"))
            }
        },
        origin = uiOrigin,
    )
    private val remoteListener = Listener<ControlMessage>(
        InetSocketAddress(remoteAddress, remotePort),
        "/remote",
        remoteMessageLimit,
        encode = { JsonText.write(it.toJson()) },
        connect = connectRemote,
        answerFailure = { null },
    )

    val uiPort: Int get() = uiListener.port

    val remotePort: Int get() = remoteListener.port

    /**
     * Binds `/ui`, then `/remote`, each once the one before it listens, so that a client that finds
     * `/remote` listening finds `/ui` listening too. Throws, with both stopped, if either cannot
     * listen within [timeoutMillis]; a listener that was never started then never binds.
     */
    fun start(timeoutMillis: Long = 10_000) {
        val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMillis)
        for (listener in listOf(uiListener, remoteListener)) {
            listener.start()
            val settled = listener.started.await(deadline - System.nanoTime(), TimeUnit.NANOSECONDS)
            if (!settled || listener.failure != null) {
                stop()
                throw IOException("glass-host could not listen on ${listener.address}", listener.failure)
            }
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

    /**
     * Runs [task] on the host's thread, where every call into the host runs: each socket's messages,
     * and news from the device, such as [GlassHost.linkChanged]. A task that throws does not stop
     * the thread; once the server stops, a task is dropped.
     */
    fun onHostThread(task: () -> Unit) {
        try {
            hostThread.execute {
                try {
                    task()
                } catch (e: Exception) {
                    // No failure may stop the host thread; a message's own is handled where it is read.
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

    /**
     * One listening socket. [answerFailure] gives the answer to a message whose handling failed, or
     * null to close its socket with 1011 instead.
     */
    private inner class Listener<M>(
        address: InetSocketAddress,
        private val path: String,
        limit: Int,
        private val encode: (M) -> String,
        private val connect: (Connection<M>) -> Session,
        private val answerFailure: (JsonElement) -> M?,
        /** The one origin whose pages may connect, to this listener's loopback address; null for any. */
        private val origin: String? = null,
    ) : WebSocketServer(address, listOf<Draft>(MessageLimit(limit))) {
        init {
            // The sockets a stop closes linger in TIME_WAIT on this side for up to a minute; without
            // address reuse a new server could not bind this port until they expire.
            isReuseAddr = true
        }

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
            if (origin != null && !fromOrigin(request)) {
                throw InvalidDataException(CloseFrame.POLICY_VALIDATION, "not from the mirror's own pages")
            }
            return super.onWebsocketHandshakeReceivedAsServer(conn, draft, request)
        }

        /**
         * Whether [request] comes from [origin]'s pages, sent to this listener by its loopback name: a
         * page elsewhere can neither send that Origin from a browser nor, by rebinding a name of its
         * own to 127.0.0.1, that Host.
         */
        private fun fromOrigin(request: ClientHandshake): Boolean {
            val host = request.getFieldValue("Host")
            return request.getFieldValue("Origin") == origin && (host == "127.0.0.1:$port" || host == "localhost:$port")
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
            onHostThread {
                try {
                    link.session = connect(link)
                } catch (e: Exception) {
                    // A socket the host cannot take is ended alone, as the mock ends an upgrade it fails on.
                    conn.close(CloseFrame.UNEXPECTED_CONDITION, "glass-host error")
                }
            }
        }

        override fun onMessage(conn: WebSocket, message: String) = received(conn, message)

        /**
         * The contract carries JSON in text frames only (glass.schema.json), so a binary message
         * closes its socket with 1003. The close waits on the host thread behind the messages that
         * came before it, so they are answered first, as the mock's transport answers them.
         */
        override fun onMessage(conn: WebSocket, message: ByteBuffer) {
            if (!links.containsKey(conn)) return
            onHostThread { conn.close(CloseFrame.REFUSE, "text frames only") }
        }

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
            onHostThread {
                // The library still delivers frames that arrive while a socket closes. Once this one
                // is closing, whoever closed it (its session, a 1003 or 1011 here, or the library for
                // a bad frame), none may act, as on the mock host.
                if (!conn.isOpen) return@onHostThread
                try {
                    link.session?.receive(message)
                } catch (e: Exception) {
                    // A failure ends only this socket, or answers this message if it can be answered.
                    val answer = answerFailure(message)
                    if (answer != null) {
                        link.send(answer)
                    } else {
                        conn.close(CloseFrame.UNEXPECTED_CONDITION, "glass-host error")
                    }
                }
            }
        }
    }

    internal companion object {
        /**
         * The largest message `/ui` reads: the contract's 1,048,576 bytes (glass.schema.json's
         * description; `MESSAGE_LIMITS.ui` in packages/bridge). It is above the largest message the
         * schema's string limits allow, a storage.set with a 64-character app id and a
         * 65,536-character value with every character written as a `\u` escape, 788,700 bytes.
         */
        const val UI_MESSAGE_LIMIT = 1_048_576

        /**
         * The largest message `/remote` reads: the contract's 131,072 bytes (`MESSAGE_LIMITS.remote`),
         * above its largest message counted the same way, a piece of a photo the phone sends
         * (ControlPhotoPut, with 16,384 characters of base64), 98,993 bytes.
         */
        const val REMOTE_MESSAGE_LIMIT = 131_072

        private val LOOPBACK: InetAddress = InetAddress.getByAddress("localhost", byteArrayOf(127, 0, 0, 1))
        private const val STOP_TIMEOUT_MILLIS = 2_000

        /**
         * The path of a request target: the target up to its query or fragment, taken as written, as
         * the mock reads an origin-form target (tooling/preview/mock/target.ts), so `//x/ui` is not
         * `/ui` and dot segments (`/x/../ui`) are not resolved. The absolute form, which only a proxy
         * sends, names no path here.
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
