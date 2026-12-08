package studio.glasshost

import org.java_websocket.WebSocket
import org.java_websocket.drafts.Draft
import org.java_websocket.drafts.Draft_6455
import org.java_websocket.exceptions.InvalidDataException
import org.java_websocket.exceptions.WebsocketNotConnectedException
import org.java_websocket.framing.CloseFrame
import org.java_websocket.handshake.ClientHandshake
import org.java_websocket.handshake.ServerHandshakeBuilder
import org.java_websocket.server.WebSocketServer
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.URI
import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.TimeUnit

/**
 * glass-host's local WebSocket server (decision 12, docs/plan/README.md): the Capability API at
 * `/ui` on 127.0.0.1 and the Control protocol at `/remote` on the LAN. A listening socket binds one
 * address, so the server listens twice: `/ui` only on 127.0.0.1, where nothing off the device can
 * reach it, and `/remote` on the address its caller gives (the plan binds the control channel to
 * the trusted LAN, p. 18). Each listener serves only its own path.
 *
 * Messages are handled as the mock host's transport handles them (tooling/preview/mock/plugin.ts):
 * text `JSON.parse` would reject is dropped, a binary message is read as UTF-8 text, and a message
 * larger than 100 MiB, the `ws` library's default limit, closes the socket. Every call into [host]
 * runs on one thread, in the order the messages arrive.
 *
 * Port 0 picks a free port; [uiPort] and [remotePort] report the ports bound.
 */
class GlassServer(
    private val host: GlassHost,
    uiPort: Int,
    remoteAddress: InetAddress,
    remotePort: Int,
) {
    private val hostThread: ExecutorService = Executors.newSingleThreadExecutor { task ->
        Thread(task, "glass-host")
    }
    private val uiListener = Listener<CapabilityMessage>(
        InetSocketAddress(LOOPBACK, uiPort),
        "/ui",
        encode = { it.toJson().toString() },
        connect = host::connectUi,
    )
    private val remoteListener = Listener<ControlMessage>(
        InetSocketAddress(remoteAddress, remotePort),
        "/remote",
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
                // The socket closed first; its close reaches the host next.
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
        private val encode: (M) -> String,
        private val connect: (Connection<M>) -> Session,
    ) : WebSocketServer(address, listOf<Draft>(Draft_6455(emptyList(), MAX_MESSAGE_BYTES))) {
        val started = CountDownLatch(1)

        @Volatile
        var failure: Exception? = null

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
            started.countDown()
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

    private companion object {
        val LOOPBACK: InetAddress = InetAddress.getByAddress("localhost", byteArrayOf(127, 0, 0, 1))
        const val MAX_MESSAGE_BYTES = 100 * 1024 * 1024
        const val STOP_TIMEOUT_MILLIS = 2_000

        /** The request path, resolved as the mock's `new URL(request.url, 'http://localhost').pathname`. */
        fun pathOf(target: String): String? = try {
            URI("http://localhost").resolve(target).rawPath
        } catch (e: IllegalArgumentException) {
            null
        }
    }
}
