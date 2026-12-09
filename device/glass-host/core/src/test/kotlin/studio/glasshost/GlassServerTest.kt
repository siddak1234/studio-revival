package studio.glasshost

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertInstanceOf
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Assertions.fail
import org.junit.jupiter.api.Assumptions.abort
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.EnumSource
import studio.glasshost.contract.Volume
import studio.glasshost.dev.DEV_PAIRING_TOKEN
import studio.glasshost.dev.fakePorts
import java.io.IOException
import java.net.ConnectException
import java.net.Inet6Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.http.WebSocketHandshakeException
import java.util.Collections
import java.util.Locale
import java.util.concurrent.ExecutionException
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/** What glass-host adds around the mock host's behaviour: where it listens and how it reads sockets. */
class GlassServerTest {
    private var harness: Harness? = null

    private fun start(
        manifests: AppManifests = AppManifests { TEST_MANIFESTS },
        ports: Ports = fakePorts(),
        remoteAddress: InetAddress = IPV4_LOOPBACK,
    ) = Harness(manifests, ports, remoteAddress).also { harness = it }

    @AfterEach
    fun stop() {
        harness?.stop()
    }

    @Test
    fun `runs a task on the host's thread, and none once it has stopped`() {
        val h = Harness()
        val ran = LinkedBlockingQueue<String>()
        h.server.onHostThread { ran.add(Thread.currentThread().name) }
        assertEquals("glass-host", ran.poll(5, TimeUnit.SECONDS))
        h.stop()
        h.server.onHostThread { ran.add("after the stop") }
        assertNull(ran.poll(200, TimeUnit.MILLISECONDS))
    }

    private fun refusal(connect: () -> Unit): Throwable =
        assertThrows(ExecutionException::class.java) { connect() }.cause!!

    @Test
    fun `listens for the Capability API on 127_0_0_1 only, wherever the Control protocol listens`() {
        val other = otherLoopback()
        val h = start(remoteAddress = other)
        h.ui("clock")
        // Bound to the Control protocol's address, or to every address, /ui would answer here too.
        assertInstanceOf(
            ConnectException::class.java,
            refusal { TestSocket.connect(Side.UI, h.server.uiPort, address = uriHost(other)) },
        )
    }

    @Test
    fun `listens for the Control protocol on the address it is given, and only there`() {
        val other = otherLoopback()
        val h = start(remoteAddress = other)
        h.remote(address = uriHost(other))
        assertInstanceOf(
            ConnectException::class.java,
            refusal { TestSocket.connect(Side.REMOTE, h.server.remotePort, address = "127.0.0.1") },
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
    fun `ignores the query, whatever characters a browser leaves in it, as the mock's URL parsing does`() {
        val h = start()
        val targets = listOf("/ui?from=test", "/ui?x={}", "/ui?q=a|b", "/ui?a=%zz", "/ui?c=^`\\", "/ui#top")
        for (target in targets) {
            val (socket, status) = RawSocket.upgrade(Side.UI, h.server.uiPort, target)
            socket.use {
                assertTrue(status.startsWith("HTTP/1.1 101 "), "$target: $status")
                it.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
                assertEquals(json("""{"kind":"welcome","version":1}"""), it.next())
            }
        }
        val (remote, status) = RawSocket.upgrade(Side.REMOTE, h.server.remotePort, """/remote?t={"a":1}""")
        remote.use { assertTrue(status.startsWith("HTTP/1.1 101 "), status) }
    }

    @Test
    fun `takes at ui only sockets from the origin it is given, to its loopback address`() {
        val origin = "http://127.0.0.1:7073"
        val host = GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { it == DEV_PAIRING_TOKEN }, fakePorts())
        val server = GlassServer(host, 0, IPV4_LOOPBACK, 0, { fail("a listener stopped: $it") }, uiOrigin = origin)
        server.start()
        try {
            val port = server.uiPort
            fun status(side: Side, host: String, origin: String?): String {
                val (socket, status) = RawSocket.upgrade(side, if (side == Side.UI) port else server.remotePort, host = host, origin = origin)
                socket.close()
                return status
            }
            assertTrue(status(Side.UI, "127.0.0.1:$port", origin).startsWith("HTTP/1.1 101 "))
            assertTrue(status(Side.UI, "localhost:$port", origin).startsWith("HTTP/1.1 101 "))
            for ((asHost, asOrigin) in listOf(
                "127.0.0.1:$port" to "http://192.168.1.30",
                "127.0.0.1:$port" to null,
                "127.0.0.1:$port" to "$origin/",
                "attacker.example:$port" to origin,
                "127.0.0.1" to origin,
            )) {
                assertTrue(status(Side.UI, asHost, asOrigin).startsWith("HTTP/1.1 404 "), "$asHost from $asOrigin")
            }
            // A phone's remote comes from the home network: /remote asks no origin of it.
            assertTrue(status(Side.REMOTE, "127.0.0.1:${server.remotePort}", "http://192.168.1.30").startsWith("HTTP/1.1 101 "))
        } finally {
            server.stop()
        }
    }

    @Test
    fun `compares the path as sent, resolving no dot segments`() {
        assertEquals("/ui", GlassServer.pathOf("/ui?x=1#y"))
        assertEquals("/x/../ui", GlassServer.pathOf("/x/../ui?x=1"))
        val h = start()
        for (target in listOf("/x/../ui", "/./ui", "/other?x={}", "/ui/")) {
            val (socket, status) = RawSocket.upgrade(Side.UI, h.server.uiPort, target)
            socket.use { assertTrue(status.startsWith("HTTP/1.1 404 "), "$target: $status") }
        }
    }

    @Test
    fun `closes a binary frame's socket with 1003 only after answering the messages before it`() {
        // A slow hello keeps the host thread busy while the binary frame behind it arrives.
        val h = start(
            AppManifests {
                Thread.sleep(200)
                TEST_MANIFESTS
            },
        )
        val socket = h.connect(Side.UI)
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
        socket.sendBinary("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
        assertEquals(WELCOME, socket.next())
        assertEquals(1003, socket.awaitClose())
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
        // 65 emoji: 65 characters to the schema, one more than a RequestId has.
        val emoji = "😀".repeat(65)
        socket.send("""{"kind":"request","id":"$emoji","app":"clock","capability":"camera","op":"keepAwake"}""")
        assertEquals(emptyList<Any>(), socket.drain())
    }

    @Test
    fun `answers invalid to a message whose id has 64 characters, counted as the schema counts them`() {
        val h = start()
        val socket = h.ui("clock")
        // 64 emoji: 64 characters to the schema and to the mock's ajv, though 128 UTF-16 units.
        val id = "😀".repeat(64)
        socket.send("""{"kind":"request","id":"$id","app":"clock","capability":"camera","op":"keepAwake"}""")
        assertEquals("invalid", failureCode(id, socket.next()))
    }

    @Test
    fun `answers invalid with its message cut to the contract's limit, however long the reason`() {
        val h = start()
        val socket = h.ui("clock")
        // The reason names the extra property, so it runs past ErrorMessage's 1,024 characters.
        val key = "😀".repeat(5_000)
        socket.send("""{"kind":"request","id":"1","app":"clock","capability":"camera","op":"status","$key":1}""")
        val answer = socket.next()
        assertEquals("invalid", failureCode("1", answer))
        val message = ((answer.getValue("error") as JsonObject).getValue("message") as JsonPrimitive).content
        assertEquals(1_024, message.codePointCount(0, message.length))
        assertTrue(message.endsWith("😀…"), message.takeLast(8))
    }

    @Test
    fun `echoes a request id that is a lone surrogate, escaped as JSON_stringify escapes it`() {
        val h = start()
        val socket = h.ui("clock")
        // The id is the escape \ud800, one character to JSON Schema: a RequestId. UTF-8 cannot carry it raw.
        socket.send("""{"kind":"request","id":"\ud800","app":"clock","capability":"camera","op":"status"}""")
        assertEquals(success("\ud800", "camera", "status", """{"available":true,"permission":"prompt"}"""), socket.next())
    }

    @Test
    fun `takes its message limits from the contract, as glass_schema_json states them`() {
        val description = (json(Schema.file.readText()).getValue("description") as JsonPrimitive).content
        val bytes = { limit: Int -> "%,d bytes".format(Locale.US, limit) }
        assertTrue(description.contains("${bytes(GlassServer.UI_MESSAGE_LIMIT)} on /ui"), description)
        assertTrue(description.contains("${bytes(GlassServer.REMOTE_MESSAGE_LIMIT)} on /remote"), description)
    }

    @Test
    fun `closes a second hello's socket with a close frame, not by dropping the connection`() {
        val h = start()
        val socket = h.ui("calendar")
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"calendar"}""")
        assertEquals(1000, socket.awaitClose())
    }

    @Test
    fun `refuses a remote hello without a version number as invalid, before looking at its token`() {
        val h = start()
        for (hello in listOf(
            """{"kind":"hello","protocol":"control","pairingToken":""}""",
            """{"kind":"hello","protocol":"control","version":"1"}""",
            """{"kind":"hello","protocol":"control","version":null,"pairingToken":123}""",
        )) {
            val socket = h.connect(Side.REMOTE)
            socket.send(hello)
            assertEquals(json("""{"kind":"denied","reason":"invalid"}"""), socket.next(), hello)
            socket.awaitClose()
        }
    }

    @Test
    fun `closes a refused hello's socket with a close frame, on either path`() {
        val h = start()
        val ui = h.connect(Side.UI)
        // A hello that carries an id is refused as a hello; only a request is answered by id.
        ui.send("""{"kind":"hello","id":"1","protocol":"capability","version":1,"app":"clock"}""")
        assertEquals(json("""{"kind":"denied","reason":"invalid"}"""), ui.next())
        assertEquals(1000, ui.awaitClose())
        val remote = h.connect(Side.REMOTE)
        remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
        assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), remote.next())
        assertEquals(1000, remote.awaitClose())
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
            ports.feed,
            ports.photos,
            ports.pairing,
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
    fun `ignores what only the host sends from a paired remote, and closes it with a close frame at its next hello`() {
        val h = start()
        val ui = h.ui("calendar")
        val remote = h.remote()
        remote.send("""{"kind":"welcome","version":1}""")
        remote.send("""{"kind":"denied","reason":"version"}""")
        remote.send("""{"kind":"input","input":{"action":"up"}}""")
        assertEquals(event("control", """{"action":"up"}"""), ui.next())
        remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
        assertEquals(1000, remote.awaitClose())
        assertEquals(emptyList<Any>(), remote.drain(quietMillis = 0) + ui.drain())
    }

    @Test
    fun `answers input before pairing with not-paired, and keeps the socket open`() {
        val h = start()
        val ui = h.ui("calendar")
        val remote = h.connect(Side.REMOTE)
        remote.send("""{"kind":"input","input":{"action":"up"}}""")
        assertEquals(json("""{"kind":"denied","reason":"not-paired"}"""), remote.next())
        remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
        assertEquals(WELCOME, remote.next())
        remote.send("""{"kind":"input","input":{"action":"down"}}""")
        assertEquals(event("control", """{"action":"down"}"""), ui.next())
    }

    @Test
    fun `closes only the socket whose message fails, with 1011, and keeps the failure inside the host thread`() {
        // On Android an exception that escapes a thread ends the app, so none may escape the host's.
        val escaped = Collections.synchronizedList(ArrayList<Throwable>())
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { _, e -> escaped.add(e) }
        val throwing = PairingCheck { token -> if (token == "boom") error("broken check") else token == DEV_PAIRING_TOKEN }
        val server = GlassServer(
            GlassHost(AppManifests { TEST_MANIFESTS }, throwing, fakePorts()),
            uiPort = 0,
            remoteAddress = IPV4_LOOPBACK,
            remotePort = 0,
            onFailure = { escaped.add(it) },
        )
        try {
            server.start()
            val ui = TestSocket.connect(Side.UI, server.uiPort)
            ui.send("""{"kind":"hello","protocol":"capability","version":1,"app":"calendar"}""")
            assertEquals(WELCOME, ui.next())
            val paired = TestSocket.connect(Side.REMOTE, server.remotePort)
            paired.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
            assertEquals(WELCOME, paired.next())
            // Frames behind the failure reach nothing, though the library still delivers them: sent
            // with it in one write, so they reach glass-host whatever it does with the failure.
            RawSocket.open(Side.REMOTE, server.remotePort).use { failed ->
                failed.write(
                    failed.textFrame("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"boom"}"""),
                    failed.textFrame("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}"""),
                    failed.textFrame("""{"kind":"input","input":{"action":"up"}}"""),
                )
                // Nothing before the close: RawSocket reads the next frame, and it must be the close.
                assertEquals(1011, failed.closeCode())
            }
            // The other socket, and the server, keep serving.
            paired.send("""{"kind":"input","input":{"action":"select"}}""")
            assertEquals(event("control", """{"action":"select"}"""), ui.next())
            val remote = TestSocket.connect(Side.REMOTE, server.remotePort)
            remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
            assertEquals(WELCOME, remote.next())
            for (socket in listOf(ui, paired, remote)) {
                socket.checkContract()
                socket.close()
            }
        } finally {
            server.stop()
            Thread.setDefaultUncaughtExceptionHandler(previous)
        }
        assertEquals(emptyList<Throwable>(), escaped.toList())
    }

    /** plugin.test.ts's "takes a message of exactly the limit and closes one byte over with 1009", per path. */
    @ParameterizedTest
    @EnumSource(Side::class)
    fun `reads a message of exactly its listener's limit, and closes one a byte longer with 1009`(side: Side) {
        val h = start()
        RawSocket.open(side, h.port(side)).use { socket ->
            socket.send(padded(side.hello, side.limit))
            assertEquals(WELCOME, socket.next())
        }
        RawSocket.open(side, h.port(side)).use { socket ->
            // The header alone; the payload never follows.
            socket.frame(RawSocket.TEXT, ByteArray(0), announced = side.limit + 1L)
            assertEquals(1009, socket.closeCode())
        }
    }

    @ParameterizedTest
    @EnumSource(Side::class)
    fun `reserves nothing for a frame announcing more than its listener's limit, so headers cannot fill the heap`(
        side: Side,
    ) {
        val h = start()
        // Java-WebSocket reserves a frame's announced length when its header arrives, so before the
        // limits a few headers announcing `ws`'s default 100 MiB filled the heap and stopped the listener.
        val headers = minOf(Runtime.getRuntime().maxMemory() / WS_DEFAULT_LIMIT + 2, 100L)
        repeat(headers.toInt()) {
            RawSocket.open(side, h.port(side)).use { socket ->
                socket.frame(RawSocket.TEXT, ByteArray(0), announced = WS_DEFAULT_LIMIT)
                assertEquals(1009, socket.closeCode())
            }
        }
        RawSocket.open(side, h.port(side)).use { socket ->
            socket.send(side.hello)
            assertEquals(WELCOME, socket.next())
        }
    }

    @ParameterizedTest
    @EnumSource(Side::class)
    fun `counts a message in fragments whole, and closes it with 1009 once it passes the limit`(side: Side) {
        val h = start()
        val limit = side.limit
        RawSocket.open(side, h.port(side)).use { socket ->
            val text = padded(side.hello, limit)
            socket.checkAgreement(text)
            val bytes = text.toByteArray(Charsets.UTF_8)
            socket.frame(RawSocket.TEXT, bytes.copyOfRange(0, limit / 2), fin = false)
            socket.frame(RawSocket.CONTINUATION, bytes.copyOfRange(limit / 2, limit - 1), fin = false)
            socket.frame(RawSocket.CONTINUATION, bytes.copyOfRange(limit - 1, limit))
            assertEquals(WELCOME, socket.next())
        }
        RawSocket.open(side, h.port(side)).use { socket ->
            val half = ByteArray(limit / 2) { ' '.code.toByte() }
            socket.frame(RawSocket.TEXT, half, fin = false)
            socket.frame(RawSocket.CONTINUATION, half, fin = false)
            // One byte past the limit, before the message's last frame.
            socket.frame(RawSocket.CONTINUATION, byteArrayOf(' '.code.toByte()), fin = false)
            assertEquals(1009, socket.closeCode())
        }
    }

    @Test
    fun `reads the largest message each contract bounds, with every character escaped`() {
        val emoji = "😀"
        // An app id's characters are ASCII (AppId's pattern), so each is one escape.
        val app = "a".repeat(64)
        // Each string is at the schema's maximum: one character more breaks the contract.
        assertNotEquals(emptyList<String>(), Side.UI.errors(request(emoji.repeat(65), "clock", "camera", "status")))
        assertNotEquals(emptyList<String>(), Side.UI.errors(request("1", app + "a", "camera", "status")))
        assertNotEquals(emptyList<String>(), Side.UI.errors(request("1", "clock", "storage", "get", """{"key":"${"k".repeat(129)}"}""")))
        assertNotEquals(
            emptyList<String>(),
            Side.UI.errors(request("1", "clock", "storage", "set", """{"key":"k","value":"${emoji.repeat(65_537)}"}""")),
        )
        assertNotEquals(
            emptyList<String>(),
            Side.REMOTE.errors("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"${emoji.repeat(257)}"}"""),
        )
        assertNotEquals(
            emptyList<String>(),
            Side.REMOTE.errors("""{"kind":"setting","key":"calendarLink","value":"${emoji.repeat(301)}"}"""),
        )
        val upload = "u".repeat(64)
        val piece = { data: String ->
            mapOf(
                "kind" to "photoPut",
                "put" to mapOf("upload" to upload, "part" to "thumbnail", "offset" to 6_291_455, "data" to data),
            )
        }
        assertNotEquals(emptyList<String>(), Side.REMOTE.errors(escapedJson(piece("A".repeat(16_385)))))
        val id = emoji.repeat(64)
        val set = escapedJson(
            mapOf(
                "kind" to "request",
                "id" to id,
                "app" to app,
                "capability" to "storage",
                "op" to "set",
                "args" to mapOf("key" to "k".repeat(128), "value" to emoji.repeat(65_536)),
            ),
        )
        // The largest messages the schema's string limits allow, both within the contract's limits.
        assertEquals(788_700, set.toByteArray(Charsets.UTF_8).size)
        val hello = escapedJson(
            mapOf("kind" to "hello", "protocol" to "control", "version" to 1, "pairingToken" to emoji.repeat(256)),
        )
        assertEquals(3_354, hello.toByteArray(Charsets.UTF_8).size)
        val setting = escapedJson(mapOf("kind" to "setting", "key" to "calendarLink", "value" to emoji.repeat(300)))
        assertEquals(3_805, setting.toByteArray(Charsets.UTF_8).size)
        // The largest on /remote: a piece of a photo the phone sends, base64's characters escaped too.
        val put = escapedJson(piece("A".repeat(16_384)))
        assertEquals(98_993, put.toByteArray(Charsets.UTF_8).size)
        assertTrue(788_700 <= GlassServer.UI_MESSAGE_LIMIT && 98_993 <= GlassServer.REMOTE_MESSAGE_LIMIT)
        val h = start(AppManifests { TEST_MANIFESTS + AppManifest(app, setOf("storage")) })
        RawSocket.open(Side.UI, h.server.uiPort).use { socket ->
            socket.send(escapedJson(mapOf("kind" to "hello", "protocol" to "capability", "version" to 1, "app" to app)))
            assertEquals(WELCOME, socket.next())
            socket.send(set)
            assertEquals(success(id, "storage", "set", "{}"), socket.next())
        }
        RawSocket.open(Side.REMOTE, h.server.remotePort).use { socket ->
            socket.send(hello)
            assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), socket.next())
        }
        RawSocket.open(Side.REMOTE, h.server.remotePort).use { socket ->
            socket.send(escapedJson(mapOf("kind" to "hello", "protocol" to "control", "version" to 1, "pairingToken" to DEV_PAIRING_TOKEN)))
            assertEquals(WELCOME, socket.next())
            // Read whole (no 1009): the piece is refused, as no upload is open, which only a host
            // that read it all can say.
            socket.send(put)
            assertEquals(
                json("""{"kind":"photoRefused","upload":"$upload","reason":"invalid","message":"no upload $upload is open on this socket"}"""),
                socket.next(),
            )
            // Read whole too, and ignored, as no host fetches a link of emoji: the next hello, a
            // second one, then closes the socket normally.
            socket.send(setting)
            socket.send(escapedJson(mapOf("kind" to "hello", "protocol" to "control", "version" to 1, "pairingToken" to DEV_PAIRING_TOKEN)))
            assertEquals(1000, socket.closeCode())
        }
    }

    @Test
    fun `reports a listener the library stops after a fatal error, and keeps the other serving`() {
        // A frame this long cannot be reserved on this heap, so its header alone runs the library out of memory.
        val announced = Int.MAX_VALUE - 64L
        assumeTrue(Runtime.getRuntime().maxMemory() < announced, "the test heap could hold the frame")
        val failures = LinkedBlockingQueue<IOException>()
        val host = GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { it == DEV_PAIRING_TOKEN }, fakePorts())
        val server = GlassServer(
            uiPort = 0,
            remoteAddress = IPV4_LOOPBACK,
            remotePort = 0,
            onFailure = { failures.add(it) },
            uiMessageLimit = GlassServer.UI_MESSAGE_LIMIT,
            remoteMessageLimit = Int.MAX_VALUE,
            connectUi = host::connectUi,
            connectRemote = host::connectRemote,
        )
        try {
            server.start()
            RawSocket.open(Side.REMOTE, server.remotePort).use { socket ->
                socket.frame(RawSocket.TEXT, ByteArray(0), announced = announced)
                val failure = failures.poll(TestSocket.TIMEOUT_SECONDS, TimeUnit.SECONDS)
                    ?: fail("glass-host did not report the stopped listener")
                assertTrue(failure.message!!.contains("/remote"), failure.message)
            }
            awaitRefused(server.remotePort)
            val ui = TestSocket.connect(Side.UI, server.uiPort)
            ui.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
            assertEquals(WELCOME, ui.next())
            ui.checkContract()
            ui.close()
        } finally {
            server.stop()
        }
        assertEquals(emptyList<IOException>(), failures.toList(), "a stop was reported twice, or stop() was")
    }

    @Test
    fun `fails to start when a port is taken, and leaves nothing listening`() {
        ServerSocket(0, 1, IPV4_LOOPBACK).use { taken ->
            val failures = LinkedBlockingQueue<IOException>()
            val server = GlassServer(
                GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { false }, fakePorts()),
                uiPort = taken.localPort,
                remoteAddress = IPV4_LOOPBACK,
                remotePort = 0,
                onFailure = { failures.add(it) },
            )
            assertThrows(IOException::class.java) { server.start() }
            assertInstanceOf(
                ConnectException::class.java,
                refusal { TestSocket.connect(Side.REMOTE, server.remotePort) },
            )
            // start() reports a listener that cannot listen by throwing; onFailure is for one lost later.
            assertNull(failures.poll(TestSocket.QUIET_MILLIS, TimeUnit.MILLISECONDS))
        }
    }

    @Test
    fun `acts on nothing a socket sends once it is closing, whoever closed it`() {
        val h = start()
        val ui = h.ui("calendar")
        val hello = """{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}"""
        val input = """{"kind":"input","input":{"action":"select"}}"""
        // Each socket sends what closes it and the frames behind it in one write, so all of them
        // reach glass-host, whatever it does with the first (RawSocket.write).
        // A second hello: the session closes the socket.
        RawSocket.open(Side.REMOTE, h.server.remotePort).use { second ->
            second.send(hello)
            assertEquals(WELCOME, second.next())
            second.write(second.textFrame(hello), second.textFrame(input))
            assertEquals(1000, second.closeCode())
        }
        // A refused hello: the session refuses and closes.
        RawSocket.open(Side.REMOTE, h.server.remotePort).use { refused ->
            val wrong = """{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}"""
            refused.write(refused.textFrame(wrong), refused.textFrame(hello), refused.textFrame(input))
            assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), refused.next())
            assertEquals(1000, refused.closeCode())
        }
        // A binary frame: the listener closes the socket with 1003.
        RawSocket.open(Side.REMOTE, h.server.remotePort).use { binary ->
            binary.send(hello)
            assertEquals(WELCOME, binary.next())
            binary.write(binary.encode(0x2, byteArrayOf(1, 2, 3)), binary.textFrame(input))
            assertEquals(1003, binary.closeCode())
        }
        assertEquals(emptyList<Any>(), ui.drain())
    }

    @Test
    fun `binds a port whose last connections linger in TIME_WAIT, so it can start again at once`() {
        // What a stop leaves, seen by running `pnpm test:e2e:glass-host` twice in a row: the server
        // side ended each connection first, so it lingers in TIME_WAIT on the server's port for up
        // to a minute, and a listener without address reuse cannot bind that port until then.
        val port = ServerSocket().use { listener ->
            listener.reuseAddress = true
            listener.bind(InetSocketAddress(IPV4_LOOPBACK, 0))
            Socket(IPV4_LOOPBACK, listener.localPort).use { client ->
                listener.accept().close()
                assertEquals(-1, client.getInputStream().read())
            }
            listener.localPort
        }
        val server = GlassServer(
            GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { false }, fakePorts()),
            uiPort = port,
            remoteAddress = IPV4_LOOPBACK,
            remotePort = 0,
            onFailure = {},
        )
        try {
            server.start()
            val ui = TestSocket.connect(Side.UI, server.uiPort)
            ui.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
            assertEquals(WELCOME, ui.next())
            ui.close()
        } finally {
            server.stop()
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

    companion object {
        /** `ws`'s default `maxPayload`, 100 MiB: a few headers announcing it would fill the test heap if reserved. */
        const val WS_DEFAULT_LIMIT = 100L * 1024 * 1024

        val WELCOME = json("""{"kind":"welcome","version":1}""")

        val Side.limit: Int
            get() = if (this == Side.UI) GlassServer.UI_MESSAGE_LIMIT else GlassServer.REMOTE_MESSAGE_LIMIT

        /** A hello glass-host welcomes on this side's socket. */
        val Side.hello: String
            get() = if (this == Side.UI) {
                """{"kind":"hello","protocol":"capability","version":1,"app":"clock"}"""
            } else {
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}"""
            }

        /** [message] with spaces after its opening brace, to [size] bytes of UTF-8. */
        fun padded(message: String, size: Int): String {
            val padding = size - message.toByteArray(Charsets.UTF_8).size
            return "{" + " ".repeat(padding) + message.substring(1)
        }

        /** JSON in which every character of every string, keys included, is written as a `\u` escape. */
        fun escapedJson(value: Any): String = when (value) {
            is String -> buildString {
                append('"')
                for (char in value) append("\\u%04x".format(char.code))
                append('"')
            }
            is Int -> value.toString()
            is Map<*, *> -> value.entries.joinToString(",", "{", "}") { (key, item) ->
                escapedJson(key as String) + ":" + escapedJson(item!!)
            }
            else -> error("cannot write $value")
        }

        /**
         * A loopback address other than 127.0.0.1 that this machine can listen on, so that the two
         * listeners' addresses differ: the IPv6 loopback, or 127.0.0.2 where only IPv4 is set up.
         */
        fun otherLoopback(): InetAddress {
            val candidates = listOf(InetAddress.getByName("::1"), InetAddress.getByAddress(byteArrayOf(127, 0, 0, 2)))
            return candidates.firstOrNull { address -> runCatching { ServerSocket(0, 1, address).close() }.isSuccess }
                ?: abort("this machine has no loopback address but 127.0.0.1")
        }

        fun uriHost(address: InetAddress): String =
            if (address is Inet6Address) "[${address.hostAddress}]" else address.hostAddress

        /** Waits until nothing listens on [port] at 127.0.0.1. */
        fun awaitRefused(port: Int) {
            val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(TestSocket.TIMEOUT_SECONDS)
            while (runCatching { Socket(IPV4_LOOPBACK, port).close() }.isSuccess) {
                if (System.nanoTime() > deadline) fail<Unit>("port $port still accepts connections")
                Thread.sleep(10)
            }
        }
    }
}
