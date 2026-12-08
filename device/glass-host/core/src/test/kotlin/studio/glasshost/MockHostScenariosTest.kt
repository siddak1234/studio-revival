package studio.glasshost

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test

/**
 * The scenarios of tooling/preview/test/mock-host.test.ts, the reference behaviour of glass-host,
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

    @Nested
    inner class `mock Capability API` {
        @Test
        fun `serves what an app manifest lists and denies the rest`() {
            val h = start()
            val clock = h.ui("clock")
            clock.send(request("1", "clock", "display", "info"))
            assertEquals(
                success("1", "display", "info", """{"width":1080,"height":1920,"density":null,"orientation":"portrait"}"""),
                clock.next(),
            )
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
            val socket = h.connect(Side.REMOTE)
            socket.send("""{"kind":"input","input":{"action":"select"}}""")
            socket.send("""{"kind":"hello","protocol":"control","version":2,"pairingToken":"$DEV_PAIRING_TOKEN"}""")
            assertEquals(json("""{"kind":"denied","reason":"not-paired"}"""), socket.next())
            assertEquals(json("""{"kind":"denied","reason":"version"}"""), socket.next())
            assertEquals(emptyList<Any>(), socket.drain())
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
}
