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
import studio.glasshost.dev.DEV_PAIRING_TOKEN
import studio.glasshost.dev.FakeFeed
import studio.glasshost.dev.fakePorts
import java.io.IOException
import java.util.Collections
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.io.encoding.Base64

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
        fun `answers all 20 operations by the schema for an app that lists every capability`() {
            val all = AppManifest(
                "kitchen-sink",
                setOf("camera", "mic", "display", "storage", "speaker", "settings", "calendar", "photos", "pairing"),
            )
            start(AppManifests { listOf(all) }).ui("kitchen-sink").checkAllOperations("kitchen-sink")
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
    inner class `mock settings and calendar feed` {
        private fun setting(value: String?) =
            """{"kind":"setting","key":"calendarLink","value":${if (value == null) "null" else "\"$value\""}}"""

        private fun link(value: String?) =
            """{"key":"calendarLink","value":${if (value == null) "null" else "\"$value\""}}"""

        @Test
        fun `keeps a paired remote's calendar link, webcal read as https, and tells the UIs that list settings`() {
            val h = start()
            val agenda = h.ui("agenda")
            val clock = h.ui("clock")
            h.remote().send(setting("webcal://p01-caldav.example.com/published/2/abc"))
            val https = link("https://p01-caldav.example.com/published/2/abc")
            assertEquals(event("settings", https), agenda.next())
            assertEquals(emptyList<Any>(), clock.drain())
            val reader = h.ui("agenda")
            reader.send(request("1", "agenda", "settings", "get", """{"key":"calendarLink"}"""))
            assertEquals(success("1", "settings", "get", https), reader.next())
        }

        @Test
        fun `refuses a setting before pairing, ignores a link it would not fetch, and clears on null`() {
            val h = start()
            val agenda = h.ui("agenda")
            val early = h.connect(Side.REMOTE)
            early.send(setting("https://example.com/a.ics"))
            assertEquals(json("""{"kind":"denied","reason":"not-paired"}"""), early.next())
            val paired = h.remote()
            paired.send(setting("ftp://example.com/a.ics"))
            paired.send(setting("https://example.com/a.ics"))
            paired.send(setting(null))
            assertEquals(event("settings", link("https://example.com/a.ics")), agenda.next())
            assertEquals(event("settings", link(null)), agenda.next())
            assertEquals(emptyList<Any>(), agenda.drain())
        }

        @Test
        fun `answers calendar feed with the feed at the link, and unavailable without one or when it fails`() {
            val feed = FakeFeed(mapOf("https://example.com/a.ics" to "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n"))
            val h = Harness(ports = fakePorts(feed)).also { harness = it }
            val agenda = h.ui("agenda")
            agenda.send(request("1", "agenda", "calendar", "feed"))
            assertEquals(unavailable("1", "no calendar link is set: add it on the phone remote"), agenda.next())
            val remote = h.remote()
            remote.send(setting("https://example.com/a.ics"))
            // The event says the link is kept, so the next request reads it: the two sockets are not ordered.
            assertEquals(event("settings", link("https://example.com/a.ics")), agenda.next())
            agenda.send(request("2", "agenda", "calendar", "feed"))
            assertEquals(
                success("2", "calendar", "feed", """{"text":"BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n"}"""),
                agenda.next(),
            )
            remote.send(setting("https://example.com/gone.ics"))
            assertEquals(event("settings", link("https://example.com/gone.ics")), agenda.next())
            agenda.send(request("3", "agenda", "calendar", "feed"))
            assertEquals(
                unavailable("3", "the calendar could not be fetched: no feed at https://example.com/gone.ics"),
                agenda.next(),
            )
            assertEquals(listOf("https://example.com/a.ics", "https://example.com/gone.ics"), feed.fetched)
        }
    }

    @Nested
    inner class `mock photos` {
        private val full = jpeg(20_000, 1)
        private val thumbnail = jpeg(100, 2)

        private fun uploadStart(upload: String, taken: String = TAKEN) =
            """{"upload":"$upload","bytes":20000,"thumbnailBytes":100,"width":1080,"height":1440,"taken":"$taken"}"""

        /** An upload's pieces, as CapabilityClient.photos.add and ControlClient.sendPhoto send them. */
        private fun pieces(upload: String) = listOf(
            """{"upload":"$upload","part":"thumbnail","offset":0,"data":"${Base64.encode(thumbnail)}"}""",
            """{"upload":"$upload","part":"full","offset":0,"data":"${Base64.encode(full.copyOfRange(0, 12_288))}"}""",
            """{"upload":"$upload","part":"full","offset":12288,"data":"${Base64.encode(full.copyOfRange(12_288, 20_000))}"}""",
        )

        private fun photo(id: String, source: String, taken: String = TAKEN) =
            """{"id":"$id","taken":"$taken","source":"$source","width":1080,"height":1440}"""

        /** Sends a whole upload from a paired phone. */
        private fun TestSocket.sendPhoto(upload: String, taken: String = TAKEN) {
            send("""{"kind":"photoBegin","start":${uploadStart(upload, taken)}}""")
            for (piece in pieces(upload)) send("""{"kind":"photoPut","put":$piece}""")
            send("""{"kind":"photoFinish","upload":"$upload"}""")
        }

        /** An upload of 8 and 4 bytes, small enough to fault by hand. */
        private val small = """{"upload":"u1","bytes":8,"thumbnailBytes":4,"width":2,"height":2,"taken":"$TAKEN"}"""

        @Test
        fun `keeps a photo an app uploads in pieces, and tells the apps that list photos`() {
            val h = start()
            val album = h.ui("album")
            val clock = h.ui("clock")
            val camera = h.ui("album")
            var id = 0
            fun ask(op: String, args: String?) = "${++id}".also { camera.send(request(it, "album", "photos", op, args)) }
            assertEquals(success(ask("begin", uploadStart("u1")), "photos", "begin", "{}"), camera.next())
            for (piece in pieces("u1")) assertEquals(success(ask("put", piece), "photos", "put", "{}"), camera.next())
            val kept = photo("1", "mirror")
            val finish = ask("finish", """{"upload":"u1"}""")
            // The uploading socket's app lists photos too, so the event reaches it first, as the mock sends it.
            assertEquals(event("photos", kept), camera.next())
            assertEquals(success(finish, "photos", "finish", kept), camera.next())
            assertEquals(event("photos", kept), album.next())
            assertEquals(emptyList<Any>(), clock.drain())
            assertEquals(success(ask("list", null), "photos", "list", """{"photos":[$kept]}"""), camera.next())
            val data = Base64.encode(full)
            assertEquals(
                success(ask("get", """{"id":"1","part":"full"}"""), "photos", "get", """{"id":"1","part":"full","data":"$data"}"""),
                camera.next(),
            )
            assertEquals(unavailable(ask("get", """{"id":"2","part":"full"}"""), "no photo 2 is on the mirror"), camera.next())
        }

        @Test
        fun `keeps the photos the phone sends, answers that each is kept, and lists the newest first`() {
            val h = start()
            val phone = h.remote()
            val older = "2026-12-01T09:00:00Z"
            for ((i, taken) in listOf(older, TAKEN, TAKEN).withIndex()) {
                val upload = "u${i + 1}"
                phone.sendPhoto(upload, taken)
                assertEquals(
                    json("""{"kind":"photoSaved","upload":"$upload","photo":${photo("${i + 1}", "phone", taken)}}"""),
                    phone.next(),
                )
            }
            val album = h.ui("album")
            album.send(request("1", "album", "photos", "list"))
            // Taken at the same second, the one kept last comes first.
            val list = listOf(photo("3", "phone"), photo("2", "phone"), photo("1", "phone", older))
            assertEquals(success("1", "photos", "list", """{"photos":[${list.joinToString(",")}]}"""), album.next())
        }

        @Test
        fun `refuses an app's upload at its first fault, with what is wrong, and drops it`() {
            val album = start().ui("album")
            val full = { offset: Int, data: String -> """{"upload":"u1","part":"full","offset":$offset,"data":"$data"}""" }
            val thumbnail = { data: String -> """{"upload":"u1","part":"thumbnail","offset":0,"data":"$data"}""" }
            val steps = listOf(
                "begin" to small,
                "begin" to small.replace("\"u1\"", "\"u2\""),
                "put" to full(4, "AAAA"),
                "put" to full(0, "AAAA"),
                "begin" to small,
                "put" to thumbnail("AAAAAAAA"),
                "begin" to small,
                "put" to thumbnail("AAAAA"),
                "begin" to small,
                "finish" to """{"upload":"u1"}""",
                "begin" to small,
                "put" to full(0, "AAAAAAAAAAA="),
                "put" to thumbnail("/9j/2w=="),
                "finish" to """{"upload":"u1"}""",
            )
            for ((i, step) in steps.withIndex()) album.send(request("${i + 1}", "album", "photos", step.first, step.second))
            val said = steps.map {
                val answer = album.next()
                if (answer["ok"] == JsonPrimitive(true)) {
                    "ok"
                } else {
                    val error = answer.getValue("error") as JsonObject
                    "${error.getValue("code").toString().trim('"')}: ${error.getValue("message").toString().trim('"')}"
                }
            }
            assertEquals(
                listOf(
                    "ok",
                    "invalid: another upload is open on this socket: finish it first",
                    "invalid: the full piece at 4 does not start where the last ended, at 0",
                    "invalid: no upload u1 is open on this socket",
                    "ok",
                    "invalid: the thumbnail piece at 0 runs past the 4 bytes the upload opened with",
                    "ok",
                    "invalid: a piece is not whole, canonical base64",
                    "ok",
                    "invalid: the upload is not whole: the full has 0 of 8 bytes",
                    "ok",
                    "ok",
                    "ok",
                    "invalid: the full is not a JPEG",
                ),
                said,
            )
        }

        @Test
        fun `refuses a phone's upload once, at its first fault, and ignores the rest of it`() {
            val remote = start().remote()
            val put = { upload: String, offset: Int -> """{"kind":"photoPut","put":{"upload":"$upload","part":"full","offset":$offset,"data":"AAAA"}}""" }
            remote.send("""{"kind":"photoBegin","start":$small}""")
            remote.send("""{"kind":"photoBegin","start":${small.replace("\"u1\"", "\"u2\"")}}""")
            remote.send(put("u2", 0))
            remote.send(put("u1", 4))
            remote.send(put("u1", 0))
            remote.send("""{"kind":"photoFinish","upload":"u1"}""")
            remote.send("""{"kind":"photoFinish","upload":"u3"}""")
            val refused = { upload: String, reason: String, message: String ->
                json("""{"kind":"photoRefused","upload":"$upload","reason":"$reason","message":"$message"}""")
            }
            assertEquals(
                listOf(
                    refused("u2", "busy", "another upload is open on this socket: finish it first"),
                    refused("u1", "invalid", "the full piece at 4 does not start where the last ended, at 0"),
                    refused("u3", "invalid", "no upload u3 is open on this socket"),
                ),
                remote.drain(),
            )
        }

        @Test
        fun `refuses photo messages before pairing, and keeps the socket open`() {
            val remote = start().connect(Side.REMOTE)
            remote.send("""{"kind":"photoBegin","start":$small}""")
            remote.send("""{"kind":"photoPut","put":{"upload":"u1","part":"full","offset":0,"data":"AAAA"}}""")
            remote.send("""{"kind":"photoFinish","upload":"u1"}""")
            assertEquals(List(3) { json("""{"kind":"denied","reason":"not-paired"}""") }, remote.drain())
        }

        @Test
        fun `sends a photo, whole, to every paired phone, and says how many it went to`() {
            // The mock's scenario also closes a third phone first; that close reaches this server on
            // another thread than the send, so GlassHostTest holds it instead.
            val h = start()
            val a = h.remote()
            val b = h.remote()
            a.sendPhoto("u1")
            assertEquals(json("""{"kind":"photoSaved","upload":"u1","photo":${photo("1", "phone")}}"""), a.next())
            val album = h.ui("album")
            album.send(request("1", "album", "photos", "send", """{"id":"1"}"""))
            assertEquals(success("1", "photos", "send", """{"phones":2}"""), album.next())
            val sent = json("""{"kind":"photo","photo":${photo("1", "phone")},"data":"${Base64.encode(full)}"}""")
            assertEquals(sent, a.next())
            assertEquals(sent, b.next())
            album.send(request("2", "album", "photos", "send", """{"id":"9"}"""))
            assertEquals(unavailable("2", "no photo 9 is on the mirror"), album.next())
        }
    }

    @Nested
    inner class `mock pairing` {
        private val link = "http://localhost:5175/?mirror=ws%3A%2F%2Flocalhost%3A5174%2Fremote&token=dev"

        private fun pairingHarness() = Harness(
            AppManifests { listOf(AppManifest("hall", setOf("pairing")), AppManifest("clock", emptySet())) },
            ports = fakePorts(pairing = PairingPort { link }),
        ).also { harness = it }

        private fun status(phones: Int) = """{"link":"$link","phones":$phones}"""

        @Test
        fun `answers with its link and the phones paired, and tells of each that pairs or leaves`() {
            val h = pairingHarness()
            val hall = h.ui("hall")
            hall.send(request("1", "hall", "pairing", "status"))
            assertEquals(success("1", "pairing", "status", status(0)), hall.next())
            val first = h.remote()
            assertEquals(event("pairing", status(1)), hall.next())
            val second = h.remote()
            assertEquals(event("pairing", status(2)), hall.next())
            hall.send(request("2", "hall", "pairing", "status"))
            assertEquals(success("2", "pairing", "status", status(2)), hall.next())
            first.close()
            assertEquals(event("pairing", status(1)), hall.next())
            val refused = h.connect(Side.REMOTE)
            refused.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
            assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), refused.next())
            refused.awaitClose()
            second.close()
            assertEquals(event("pairing", status(0)), hall.next())
            assertEquals(emptyList<Any>(), hall.drain())
        }

        @Test
        fun `tells only the apps that list pairing, and refuses it to the others`() {
            val h = pairingHarness()
            val clock = h.ui("clock")
            h.remote()
            clock.send(request("1", "clock", "pairing", "status"))
            assertEquals("denied", failureCode("1", clock.next()))
            assertEquals(emptyList<Any>(), clock.drain())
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
