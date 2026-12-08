package studio.glasshost

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertInstanceOf
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import studio.glasshost.contract.Volume
import java.io.IOException
import java.net.ConnectException
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.http.WebSocketHandshakeException
import java.nio.ByteBuffer
import java.util.Collections
import java.util.concurrent.ExecutionException

/** What glass-host adds around the mock host's behaviour: where it listens and how it reads sockets. */
class GlassServerTest {
    private var harness: Harness? = null

    private fun start(
        manifests: AppManifests = AppManifests { TEST_MANIFESTS },
        ports: Ports = fakePorts(),
    ) = Harness(manifests, ports).also { harness = it }

    @AfterEach
    fun stop() {
        harness?.stop()
    }

    private fun refusal(connect: () -> Unit): Throwable =
        assertThrows(ExecutionException::class.java) { connect() }.cause!!

    @Test
    fun `listens for the Capability API on 127_0_0_1 only`() {
        val h = start()
        h.ui("clock")
        // Bound to every interface, the port would also answer on the IPv6 loopback address.
        assertInstanceOf(
            ConnectException::class.java,
            refusal { TestSocket.connect(Side.UI, h.server.uiPort, address = "[::1]") },
        )
    }

    @Test
    fun `listens for the Control protocol on the address it is given`() {
        val h = start()
        h.remote()
        assertInstanceOf(
            ConnectException::class.java,
            refusal { TestSocket.connect(Side.REMOTE, h.server.remotePort, address = "[::1]") },
        )
    }

    @Test
    fun `serves the Capability API only on the UI listener, so the LAN cannot reach it`() {
        val h = start()
        val onRemoteListener = refusal { TestSocket.connect(Side.UI, h.server.remotePort, path = "/ui") }
        assertInstanceOf(WebSocketHandshakeException::class.java, onRemoteListener)
        val onUiListener = refusal { TestSocket.connect(Side.REMOTE, h.server.uiPort, path = "/remote") }
        assertInstanceOf(WebSocketHandshakeException::class.java, onUiListener)
        assertInstanceOf(WebSocketHandshakeException::class.java, refusal { h.connect(Side.UI, "/other") })
    }

    @Test
    fun `matches the path as the mock does, ignoring the query`() {
        val h = start()
        val socket = h.connect(Side.UI, "/ui?from=test")
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
        assertEquals(json("""{"kind":"welcome","version":1}"""), socket.next())
    }

    @Test
    fun `reads a binary message as UTF-8 text, as the mock's transport does`() {
        val h = start()
        val socket = h.connect(Side.UI)
        socket.sendBinary("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
        assertEquals(json("""{"kind":"welcome","version":1}"""), socket.next())
    }

    @Test
    fun `drops text JSON_parse rejects, even with an id it could answer`() {
        val h = start()
        val socket = h.ui("clock")
        socket.send(request("1", "clock", "speaker", "setVolume", """{"level":01}"""))
        socket.send(request("2", "clock", "speaker", "setVolume", """{"level":NaN}"""))
        socket.send("""{"kind":"request","id":"3","app":"clock","capability":"storage","op":"set","args":{"key":"k","value":"a""" + "\n" + """b"}}""")
        socket.send(request("4", "clock", "speaker", "setVolume", """{"level":0.2}""") + " trailing")
        assertEquals(emptyList<Any>(), socket.drain())
        socket.send(request("5", "clock", "speaker", "setVolume", """{"level":2}"""))
        assertEquals("invalid", failureCode("5", socket.next()))
    }

    @Test
    fun `answers nothing to an invalid message without an id it can echo`() {
        val h = start()
        val socket = h.ui("clock")
        socket.send("""{"kind":"request","id":"","app":"clock","capability":"camera","op":"status"}""")
        socket.send("""{"kind":"request","id":"${"x".repeat(65)}","app":"clock","capability":"camera","op":"status"}""")
        socket.send("""{"kind":"request","id":7,"app":"clock","capability":"camera","op":"status"}""")
        socket.send("""["kind","request"]""")
        // 40 emoji: 40 characters to the schema, 80 to the mock's `id.length`, which it checks.
        val emoji = "\uD83D\uDE00".repeat(40)
        socket.send("""{"kind":"request","id":"$emoji","app":"clock","capability":"camera","op":"keepAwake"}""")
        assertEquals(emptyList<Any>(), socket.drain())
    }

    @Test
    fun `closes a second hello's socket with a close frame, not by dropping the connection`() {
        val h = start()
        val socket = h.ui("calendar")
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"calendar"}""")
        assertEquals(1000, socket.awaitClose())
    }

    @Test
    fun `denies a request sent before hello`() {
        val h = start()
        val socket = h.connect(Side.UI)
        socket.send(request("1", "clock", "camera", "status"))
        assertEquals("denied", failureCode("1", socket.next()))
    }

    @Test
    fun `ignores the messages only the host sends`() {
        val h = start()
        val socket = h.ui("clock")
        socket.send("""{"kind":"welcome","version":1}""")
        socket.send("""{"kind":"event","topic":"speaker","data":{"level":0.5}}""")
        socket.send("""{"kind":"response","id":"1","ok":false,"error":{"code":"denied","message":"no"}}""")
        assertEquals(emptyList<Any>(), socket.drain())
    }

    @Test
    fun `reads the manifests at each hello`() {
        var manifests = listOf(AppManifest("clock", emptySet()))
        val h = start(AppManifests { manifests })
        val before = h.ui("clock")
        manifests = listOf(AppManifest("clock", setOf("display")))
        val after = h.ui("clock")
        before.send(request("1", "clock", "display", "info"))
        assertEquals("denied", failureCode("1", before.next()))
        after.send(request("1", "clock", "display", "info"))
        assertEquals(
            success("1", "display", "info", """{"width":1080,"height":1920,"density":null,"orientation":"portrait"}"""),
            after.next(),
        )
    }

    @Test
    fun `answers internal when a port fails or breaks the contract`() {
        val ports = fakePorts()
        val failing = Ports(
            ports.camera,
            ports.mic,
            ports.display,
            ports.storage,
            object : SpeakerPort {
                override fun getVolume(): Volume = error("the speaker is gone")

                override fun setVolume(args: Volume) = Volume(args.level * 2)
            },
        )
        val h = start(ports = failing)
        val clock = h.ui("clock")
        val weather = h.ui("weather")
        clock.send(request("1", "clock", "speaker", "getVolume"))
        assertEquals("internal", failureCode("1", clock.next()))
        clock.send(request("2", "clock", "speaker", "setVolume", """{"level":0.9}"""))
        assertEquals("internal", failureCode("2", clock.next()))
        assertEquals(emptyList<Any>(), clock.drain() + weather.drain())
    }

    @Test
    fun `relays remote input to every UI that said hello, and to no other socket`() {
        val h = start()
        val known = h.ui("calendar")
        val unknown = h.ui("nope")
        val silent = h.connect(Side.UI)
        h.remote().send("""{"kind":"input","input":{"action":"home"}}""")
        assertEquals(event("control", """{"action":"home"}"""), known.next())
        assertEquals(event("control", """{"action":"home"}"""), unknown.next())
        assertEquals(emptyList<Any>(), silent.drain())
    }

    @Test
    fun `checks the token again at a remote's next hello`() {
        val h = start()
        val ui = h.ui("calendar")
        val remote = h.remote()
        remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
        assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), remote.next())
        remote.send("""{"kind":"input","input":{"action":"up"}}""")
        assertEquals(json("""{"kind":"denied","reason":"not-paired"}"""), remote.next())
        remote.send("""{"kind":"welcome","version":1}""")
        remote.send("""{"kind":"denied","reason":"version"}""")
        assertEquals(emptyList<Any>(), remote.drain() + ui.drain())
    }

    @Test
    fun `keeps a message whose handling throws inside the host thread, and keeps serving`() {
        // On Android an exception that escapes a thread ends the app, so none may escape the host's.
        val escaped = Collections.synchronizedList(ArrayList<Throwable>())
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { _, e -> escaped.add(e) }
        val throwing = PairingCheck { token -> if (token == "boom") error("broken check") else token == DEV_PAIRING_TOKEN }
        val server = GlassServer(
            GlassHost(AppManifests { TEST_MANIFESTS }, throwing, fakePorts()),
            uiPort = 0,
            remoteAddress = InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1)),
            remotePort = 0,
        )
        try {
            server.start()
            val remote = TestSocket.connect(Side.REMOTE, server.remotePort)
            remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"boom"}""")
            remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
            assertEquals(json("""{"kind":"welcome","version":1}"""), remote.next())
            remote.checkContract()
            remote.close()
        } finally {
            server.stop()
            Thread.setDefaultUncaughtExceptionHandler(previous)
        }
        assertEquals(emptyList<Throwable>(), escaped.toList())
    }

    @Test
    fun `closes a socket whose message is over 100 MiB, the mock's ws limit`() {
        val h = start()
        Socket("127.0.0.1", h.server.uiPort).use { socket ->
            socket.soTimeout = 5_000
            val output = socket.getOutputStream()
            val input = socket.getInputStream()
            output.write(
                (
                    "GET /ui HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
                        "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n"
                    ).toByteArray(Charsets.US_ASCII),
            )
            val response = StringBuilder()
            while (!response.endsWith("\r\n\r\n")) response.append(input.read().toChar())
            assertEquals("HTTP/1.1 101", response.substring(0, 12))
            // A masked text frame header announcing 100 MiB + 1 bytes; the payload never follows.
            val header = ByteBuffer.allocate(14)
                .put(0x81.toByte())
                .put((0x80 or 127).toByte())
                .putLong(100L * 1024 * 1024 + 1)
                .put(byteArrayOf(1, 2, 3, 4))
            output.write(header.array())
            output.flush()
            assertEquals(0x88, input.read(), "expected a close frame")
            val length = input.read()
            val code = (input.read() shl 8) or input.read()
            assertEquals(true, length >= 2)
            assertEquals(1009, code)
        }
    }

    @Test
    fun `fails to start when a port is taken, and leaves nothing listening`() {
        ServerSocket(0, 1, InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1))).use { taken ->
            val server = GlassServer(
                GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { false }, fakePorts()),
                uiPort = taken.localPort,
                remoteAddress = InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1)),
                remotePort = 0,
            )
            assertThrows(IOException::class.java) { server.start() }
            assertInstanceOf(
                ConnectException::class.java,
                refusal { TestSocket.connect(Side.REMOTE, server.remotePort) },
            )
        }
    }

    @Test
    fun `closes every socket when it stops`() {
        val h = start()
        val ui = h.ui("clock")
        val remote = h.remote()
        h.server.stop()
        assertEquals(1001, ui.awaitClose())
        assertEquals(1001, remote.awaitClose())
    }
}
