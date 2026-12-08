package studio.glasshost

import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.Arguments
import org.junit.jupiter.params.provider.MethodSource
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import java.io.IOException
import java.util.Collections
import java.util.concurrent.atomic.AtomicBoolean

/**
 * The scenarios of tooling/preview/test/mock-host.test.ts, the reference behaviour of glass-host,
 * and those of tooling/preview/test/plugin.test.ts that glass-host's transport shares with the mock's,
 * run against the Kotlin server over real WebSockets (plan p. 22: "The Capability API, Control
 * protocol, and service specs each get conformance tests, so a change on one side that breaks the
 * contract fails CI, not the device"). Each test keeps the name of the scenario it ports.
 */
class MockHostScenariosTest {
    private var harness: Harness? = null

    private fun start(manifests: AppManifests = AppManifests { TEST_MANIFESTS }) =
        Harness(manifests).also { harness = it }

    @AfterEach
    fun stop() {
        harness?.stop()
    }

    /** Sends [hello] on a new socket at [side], which must answer it with `denied` for [reason] alone, then close. */
    private fun assertRefused(side: Side, hello: String, reason: String) {
        val socket = start().connect(side)
        socket.send(hello)
        assertEquals(json("""{"kind":"denied","reason":"$reason"}"""), socket.next())
        socket.awaitClose()
        assertEquals(emptyList<Any>(), socket.drain(quietMillis = 0))
    }

    @Nested
    inner class `mock Capability API` {
        @Test
        fun `serves what an app manifest lists and denies the rest`() {
            val h = start()
            val clock = h.ui("clock")
            clock.send(request("1", "clock", "display", "info"))
            assertEquals(success("1", "display", "info", DISPLAY), clock.next())
            val calendar = h.ui("calendar")
            calendar.send(request("1", "calendar", "camera", "status"))
            assertEquals("denied", failureCode("1", calendar.next()))
            val unknown = h.ui("nope")
            unknown.send(request("1", "nope", "storage", "get", """{"key":"a"}"""))
            assertEquals("denied", failureCode("1", unknown.next()))
        }

        @Test
        fun `keeps each app storage separate`() {
            val h = start()
            val clock = h.ui("clock")
            val weather = h.ui("weather")
            clock.send(request("1", "clock", "storage", "set", """{"key":"city","value":"Topeka"}"""))
            assertEquals(success("1", "storage", "set", "{}"), clock.next())
            clock.send(request("2", "clock", "storage", "get", """{"key":"city"}"""))
            assertEquals(success("2", "storage", "get", """{"value":"Topeka"}"""), clock.next())
            weather.send(request("1", "weather", "storage", "get", """{"key":"city"}"""))
            assertEquals(success("1", "storage", "get", """{"value":null}"""), weather.next())
            clock.send(request("3", "clock", "storage", "remove", """{"key":"city"}"""))
            assertEquals(success("3", "storage", "remove", "{}"), clock.next())
            clock.send(request("4", "clock", "storage", "get", """{"key":"city"}"""))
            assertEquals(success("4", "storage", "get", """{"value":null}"""), clock.next())
        }

        @Test
        fun `refuses a request whose app is not the one that said hello`() {
            val h = start()
            val socket = h.ui("weather")
            socket.send(request("9", "clock", "storage", "get", """{"key":"k"}"""))
            assertEquals("denied", failureCode("9", socket.next()))
            assertEquals(emptyList<Any>(), socket.drain())
        }

        @Test
        fun `denies a request sent before hello`() {
            val socket = start().connect(Side.UI)
            socket.send(request("1", "clock", "display", "info"))
            assertEquals(
                json("""{"kind":"response","id":"1","ok":false,"error":{"code":"denied","message":"send hello first"}}"""),
                socket.next(),
            )
        }

        @Test
        fun `closes a socket whose second hello is malformed, without a refusal`() {
            val socket = start().ui("clock")
            socket.send("""{"kind":"hello","protocol":"capability","version":2,"app":"clock"}""")
            socket.awaitClose()
            assertEquals(emptyList<Any>(), socket.drain(quietMillis = 0))
        }

        @Test
        fun `closes a socket that says hello a second time, as another app`() {
            val h = start()
            val socket = h.ui("calendar")
            socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
            socket.awaitClose()
            val clock = h.ui("clock")
            clock.send(request("1", "clock", "speaker", "setVolume", """{"level":0.7}"""))
            assertEquals(event("speaker", """{"level":0.7}"""), clock.next())
            assertEquals(success("1", "speaker", "setVolume", """{"level":0.7}"""), clock.next())
            assertEquals(emptyList<Any>(), socket.drain())
        }

        @ParameterizedTest(name = "refuses the hello {0} with {1}, then closes the socket")
        @MethodSource("studio.glasshost.MockHostScenariosTest#capabilityRefusals")
        fun `refuses the hello, then closes the socket`(hello: String, reason: String) {
            assertRefused(Side.UI, hello, reason)
        }

        @Test
        fun `answers all 11 operations by the schema for an app that lists every capability`() {
            val all = AppManifest("kitchen-sink", setOf("camera", "mic", "display", "storage", "speaker"))
            val client = start(AppManifests { listOf(all) }).ui("kitchen-sink")
            val prompt = """{"available":true,"permission":"prompt"}"""
            val granted = """{"available":true,"permission":"granted"}"""
            // Each operation, its arguments and its result, in the mock scenario's order.
            val calls = listOf(
                Triple("camera.status", null, prompt),
                Triple("camera.request", null, granted),
                Triple("mic.status", null, prompt),
                Triple("mic.request", null, granted),
                Triple("mic.status", null, granted),
                Triple("display.info", null, DISPLAY),
                Triple("display.keepAwake", """{"on":true}""", """{"on":true}"""),
                Triple("storage.set", """{"key":"k","value":"v"}""", "{}"),
                Triple("storage.get", """{"key":"k"}""", """{"value":"v"}"""),
                Triple("storage.remove", """{"key":"k"}""", "{}"),
                Triple("speaker.getVolume", null, """{"level":0.5}"""),
                Triple("speaker.setVolume", """{"level":0.2}""", """{"level":0.2}"""),
            )
            val events = ArrayList<JsonObject>()
            for ((i, call) in calls.withIndex()) {
                val (operation, args, result) = call
                val (capability, op) = operation.split(".")
                val id = "${i + 1}"
                client.send(request(id, "kitchen-sink", capability, op, args))
                // TestSocket checks every message against the schema as it arrives.
                var answer = client.next()
                while (answer["kind"] == JsonPrimitive("event")) {
                    events.add(answer)
                    answer = client.next()
                }
                assertEquals(success(id, capability, op, result), answer, operation)
            }
            assertEquals(
                listOf(event("camera", granted), event("mic", granted), event("speaker", """{"level":0.2}""")),
                events,
            )
        }

        @Test
        fun `reads the manifests at each hello, so an edited manifest applies to the next socket`() {
            var manifests = listOf(AppManifest("clock", emptySet()))
            val h = start(AppManifests { manifests })
            val before = h.ui("clock")
            before.send(request("1", "clock", "display", "info"))
            assertEquals("denied", failureCode("1", before.next()))
            manifests = listOf(AppManifest("clock", setOf("display")))
            val after = h.ui("clock")
            after.send(request("1", "clock", "display", "info"))
            assertEquals(success("1", "display", "info", DISPLAY), after.next())
            // The socket that said hello before the edit keeps what its hello read.
            before.send(request("2", "clock", "display", "info"))
            assertEquals("denied", failureCode("2", before.next()))
        }

        @Test
        fun `answers nothing that is not a request, even with an id`() {
            val socket = start().ui("clock")
            socket.send("""{"id":"7"}""")
            socket.send("""{"kind":"event","id":"8","topic":"nope"}""")
            socket.send("""{"kind":"welcome","id":"9"}""")
            assertEquals(emptyList<Any>(), socket.drain())
        }

        @Test
        fun `keeps a failure message within the contract limit`() {
            assertEquals("short", withinLimit("short"))
            val long = withinLimit("x".repeat(5000))
            assertEquals(1024, long.codePointCount(0, long.length))
            assertTrue(long.endsWith("…"))
            // JSON Schema counts characters, not UTF-16 units: an emoji is one.
            val emoji = withinLimit("😀".repeat(2000))
            assertEquals(1024, emoji.codePointCount(0, emoji.length))
        }

        @Test
        fun `answers a malformed request with invalid`() {
            val h = start()
            val socket = h.ui("clock")
            socket.send(request("7", "clock", "speaker", "setVolume", """{"level":3}"""))
            assertEquals("invalid", failureCode("7", socket.next()))
            assertEquals(emptyList<Any>(), socket.drain())
        }

        @Test
        fun `sends a capability event only to apps whose manifest lists that capability`() {
            val h = start()
            val clock = h.ui("clock")
            val calendar = h.ui("calendar")
            val weather = h.ui("weather")
            clock.send(request("1", "clock", "speaker", "setVolume", """{"level":0.3}"""))
            assertEquals(event("speaker", """{"level":0.3}"""), clock.next())
            assertEquals(success("1", "speaker", "setVolume", """{"level":0.3}"""), clock.next())
            clock.send(request("2", "clock", "camera", "request"))
            val granted = """{"available":true,"permission":"granted"}"""
            assertEquals(event("camera", granted), clock.next())
            assertEquals(success("2", "camera", "request", granted), clock.next())
            assertEquals(emptyList<Any>(), calendar.drain())
            assertEquals(emptyList<Any>(), weather.drain())
        }
    }

    @Nested
    inner class `mock Control protocol` {
        @Test
        fun `pairs with the dev token and relays input to every UI, whatever its manifest`() {
            val h = start()
            val ui = h.ui("calendar")
            val remote = h.remote(DEV_PAIRING_TOKEN)
            remote.send("""{"kind":"input","input":{"action":"right"}}""")
            remote.send("""{"kind":"input","input":{"action":"openApp","app":"closet"}}""")
            assertEquals(event("control", """{"action":"right"}"""), ui.next())
            assertEquals(event("control", """{"action":"openApp","app":"closet"}"""), ui.next())
            assertEquals(emptyList<Any>(), remote.drain())
        }

        @Test
        fun `refuses a wrong token, input before pairing and another protocol version`() {
            val h = start()
            val wrong = h.connect(Side.REMOTE)
            wrong.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
            assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), wrong.next())
            wrong.awaitClose()
            val socket = h.connect(Side.REMOTE)
            socket.send("""{"kind":"input","input":{"action":"select"}}""")
            socket.send("""{"kind":"hello","protocol":"control","version":2,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
            assertEquals(json("""{"kind":"denied","reason":"not-paired"}"""), socket.next())
            assertEquals(json("""{"kind":"denied","reason":"version"}"""), socket.next())
            socket.awaitClose()
            assertEquals(emptyList<Any>(), socket.drain(quietMillis = 0))
        }

        @ParameterizedTest(name = "refuses the hello {0} with {1}, then closes the socket")
        @MethodSource("studio.glasshost.MockHostScenariosTest#controlRefusals")
        fun `refuses the hello, then closes the socket`(hello: String, reason: String) {
            assertRefused(Side.REMOTE, hello, reason)
        }

        @Test
        fun `closes a paired socket that says hello again, valid or not, and sends it nothing`() {
            val hello = """"kind":"hello","protocol":"control""""
            val again = listOf(
                """{$hello,"version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""",
                """{$hello,"version":1,"pairingToken":"wrong"}""",
                """{$hello,"version":2,"pairingToken":"$DEV_PAIRING_TOKEN"}""",
            )
            val h = start()
            for (message in again) {
                val socket = h.remote()
                socket.send(message)
                socket.awaitClose()
                assertEquals(emptyList<Any>(), socket.drain(quietMillis = 0), message)
            }
        }
    }

    @Nested
    inner class `the repository manifests` {
        @Test
        fun `give the Phase 0 shell no capabilities, so the host denies it any`() {
            val h = start(AppManifests { repositoryManifests() })
            val home = h.ui("home")
            home.send(request("1", "home", "display", "keepAwake", """{"on":true}"""))
            assertEquals("denied", failureCode("1", home.next()))
        }
    }

    /** plugin.test.ts: the transport, on a real socket. */
    @Nested
    inner class `the mock host on a real socket` {
        @Test
        fun `closes a socket that sends a binary frame, with 1003`() {
            val socket = start().connect(Side.UI)
            socket.sendBinary("""{"kind":"hello"}""")
            assertEquals(1003, socket.awaitClose())
        }

        @Test
        fun `closes the socket, not the server, when handling a hello fails`() {
            val failing = AtomicBoolean(true)
            val h = start(
                AppManifests {
                    if (failing.get()) throw IllegalStateException("the manifests could not be read") else TEST_MANIFESTS
                },
            )
            val socket = h.connect(Side.UI)
            socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"clock"}""")
            assertEquals(1011, socket.awaitClose())
            failing.set(false)
            h.ui("clock")
        }

        @Test
        fun `ignores upgrades for other targets, including ones that do not parse, and stays up`() {
            val h = start()
            // The mock leaves such an upgrade unanswered, for another listener; glass-host refuses it.
            for (target in listOf("//", "//ui", "http://[::1/ui", "/elsewhere")) {
                val (raw, status) = RawSocket.upgrade(Side.UI, h.server.uiPort, target)
                raw.use { assertTrue(status.startsWith("HTTP/1.1 404 "), "$target: $status") }
            }
            h.ui("clock")
        }

        @Test
        fun `ends an upgrade whose handling fails, and stays up`() {
            // plugin.test.ts also checks the mock's log; glass-host keeps none.
            val host = GlassHost(AppManifests { emptyList() }, PairingCheck { it == DEV_PAIRING_TOKEN }, fakePorts())
            val stopped = Collections.synchronizedList(ArrayList<IOException>())
            val server = GlassServer(
                uiPort = 0,
                remoteAddress = IPV4_LOOPBACK,
                remotePort = 0,
                onFailure = { stopped.add(it) },
                uiMessageLimit = GlassServer.UI_MESSAGE_LIMIT,
                remoteMessageLimit = GlassServer.REMOTE_MESSAGE_LIMIT,
                connectUi = { _: Connection<CapabilityMessage> -> throw IllegalStateException("connectUi failed") },
                connectRemote = host::connectRemote,
            )
            try {
                server.start()
                val ui = TestSocket.connect(Side.UI, server.uiPort)
                assertNotEquals(1000, ui.awaitClose())
                val remote = TestSocket.connect(Side.REMOTE, server.remotePort)
                remote.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
                assertEquals(json("""{"kind":"welcome","version":1}"""), remote.next())
                ui.checkContract()
                remote.checkContract()
                remote.close()
            } finally {
                server.stop()
            }
            assertEquals(emptyList<IOException>(), stopped.toList())
        }
    }

    /** plugin.test.ts: a host whose sessions throw on every message, as a bug in the host would. */
    @Nested
    inner class `the mock host when its own handling fails` {
        @Test
        fun `answers a request with internal, and closes the socket for anything else`() {
            val stopped = Collections.synchronizedList(ArrayList<IOException>())
            val server = GlassServer(
                uiPort = 0,
                remoteAddress = IPV4_LOOPBACK,
                remotePort = 0,
                onFailure = { stopped.add(it) },
                uiMessageLimit = GlassServer.UI_MESSAGE_LIMIT,
                remoteMessageLimit = GlassServer.REMOTE_MESSAGE_LIMIT,
                connectUi = { _: Connection<CapabilityMessage> -> Failing },
                connectRemote = { _: Connection<ControlMessage> -> Failing },
            )
            try {
                server.start()
                val socket = TestSocket.connect(Side.UI, server.uiPort)
                socket.send("""{"kind":"request","id":"4","app":"clock","capability":"display"}""")
                assertEquals("internal", failureCode("4", socket.next()))
                socket.send("""{"kind":"event","id":"5"}""")
                assertEquals(1011, socket.awaitClose())
                socket.checkContract()
            } finally {
                server.stop()
            }
            assertEquals(emptyList<IOException>(), stopped.toList())
        }
    }

    /** A session that fails on every message. */
    private object Failing : Session {
        override fun receive(message: JsonElement) {
            error("a bug in the host")
        }

        override fun close() = Unit
    }

    companion object {
        const val DISPLAY = """{"width":1080,"height":1920,"density":null,"orientation":"portrait"}"""

        /** mock-host.test.ts's hellos the Capability API refuses, each with its reason. */
        @JvmStatic
        fun capabilityRefusals(): List<Arguments> = listOf(
            Arguments.of("""{"kind":"hello","protocol":"capability","version":2,"app":"clock"}""", "version"),
            Arguments.of("""{"kind":"hello","protocol":"capability","version":1,"app":"Clock!"}""", "invalid"),
            Arguments.of("""{"kind":"hello","protocol":"capability","version":1}""", "invalid"),
            Arguments.of("""{"kind":"hello","protocol":"capability","app":"clock"}""", "invalid"),
            Arguments.of("""{"kind":"hello","protocol":"capability","version":"1","app":"clock"}""", "invalid"),
            Arguments.of("""{"kind":"hello","protocol":"control","version":2,"pairingToken":"$DEV_PAIRING_TOKEN"}""", "invalid"),
        )

        /** mock-host.test.ts's hellos the Control protocol refuses, each with its reason. */
        @JvmStatic
        fun controlRefusals(): List<Arguments> {
            val hello = """"kind":"hello","protocol":"control","version":1"""
            return listOf(
                Arguments.of("""{$hello,"pairingToken":""}""", "bad-token"),
                Arguments.of("""{$hello,"pairingToken":"${"x".repeat(257)}"}""", "bad-token"),
                Arguments.of("""{$hello,"pairingToken":123}""", "bad-token"),
                Arguments.of("""{$hello}""", "bad-token"),
                Arguments.of("""{$hello,"pairingToken":"$DEV_PAIRING_TOKEN","extra":true}""", "invalid"),
                Arguments.of("""{$hello,"pairingToken":"wrong","extra":true}""", "invalid"),
                Arguments.of("""{$hello,"pairingToken":"","extra":true}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"control","pairingToken":""}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"capability","version":1,"app":"home"}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"capability","version":2,"app":"home"}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"control","pairingToken":"$DEV_PAIRING_TOKEN"}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"control","version":"1","pairingToken":"$DEV_PAIRING_TOKEN"}""", "invalid"),
                Arguments.of("""{"kind":"hello","protocol":"control","version":2,"pairingToken":"$DEV_PAIRING_TOKEN"}""", "version"),
            )
        }
    }
}
