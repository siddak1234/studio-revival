package studio.glasshost

import kotlinx.serialization.json.JsonObject
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import studio.glasshost.dev.DEV_PAIRING_TOKEN
import studio.glasshost.dev.fakePorts

/**
 * GlassHost with no transport: what it does with the messages and closes a transport hands it, in
 * orders a real socket only produces by chance. Every message it sends is checked against
 * glass.schema.json, and every message handed to it is checked to be accepted exactly when the
 * schema allows it.
 */
class GlassHostTest {
    private val host = GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { it == DEV_PAIRING_TOKEN }, fakePorts())

    /** A connection that keeps what the host sends it, and counts the closes it asks for. */
    private class Recorder<M>(private val side: Side, private val encode: (M) -> JsonObject) : Connection<M> {
        val sent = ArrayList<JsonObject>()

        var closes = 0
            private set

        override fun send(message: M) {
            val json = encode(message)
            assertEquals(emptyList<String>(), side.errors(json.toString()), "glass-host sent $json")
            sent.add(json)
        }

        override fun close() {
            closes++
        }
    }

    private fun ui() = Recorder<CapabilityMessage>(Side.UI) { it.toJson() }

    private fun remote() = Recorder<ControlMessage>(Side.REMOTE) { it.toJson() }

    private fun Session.deliver(side: Side, text: String) {
        assertEquals(side.errors(text).isEmpty(), side.accepts(text), "glass-host and the schema disagree on $text")
        receive(JsonText.parse(text)!!)
    }

    @Test
    fun `ignores a hello handed over after its UI socket closed, and sends that socket no event`() {
        // Java-WebSocket can report a close while a message that came before it is still being read.
        val late = ui()
        val lateSession = host.connectUi(late)
        lateSession.close()
        lateSession.deliver(Side.UI, hello("clock"))
        val open = ui()
        host.connectUi(open).deliver(Side.UI, hello("calendar"))
        val remote = host.connectRemote(remote())
        remote.deliver(Side.REMOTE, REMOTE_HELLO)
        remote.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"home"}}""")
        assertEquals(emptyList<JsonObject>(), late.sent)
        assertEquals(listOf(WELCOME, event("control", """{"action":"home"}""")), open.sent)
    }

    @Test
    fun `ignores a remote's messages handed over after its socket closed`() {
        val ui = ui()
        host.connectUi(ui).deliver(Side.UI, hello("calendar"))
        val remote = remote()
        val session = host.connectRemote(remote)
        session.deliver(Side.REMOTE, REMOTE_HELLO)
        session.close()
        session.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"up"}}""")
        session.deliver(Side.REMOTE, REMOTE_HELLO)
        assertEquals(listOf(WELCOME), remote.sent)
        assertEquals(listOf(WELCOME), ui.sent)
    }

    @Test
    fun `stops sending events to a UI socket once it closes`() {
        val sent = ui()
        val session = host.connectUi(sent)
        session.deliver(Side.UI, hello("calendar"))
        assertEquals(listOf(WELCOME), sent.sent)
        session.close()
        val remote = host.connectRemote(remote())
        remote.deliver(Side.REMOTE, REMOTE_HELLO)
        remote.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"select"}}""")
        assertEquals(listOf(WELCOME), sent.sent)
    }

    @Test
    fun `stops sending a UI socket events as soon as its second hello closes it`() {
        // The transport reports the close later (Session.close); events in between must not reach the socket.
        val closing = ui()
        val session = host.connectUi(closing)
        session.deliver(Side.UI, hello("calendar"))
        // A malformed second hello: no refusal, as for any second hello.
        session.deliver(Side.UI, """{"kind":"hello","protocol":"capability","version":2,"app":"calendar"}""")
        val remote = host.connectRemote(remote())
        remote.deliver(Side.REMOTE, REMOTE_HELLO)
        remote.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"home"}}""")
        assertEquals(listOf(WELCOME), closing.sent)
        assertEquals(1, closing.closes)
    }

    @Test
    fun `leaves a UI socket without an app when the manifests fail at its hello, as the mock does`() {
        var failing = true
        val midEdit = GlassHost(
            AppManifests { if (failing) error("a manifest saved mid-edit") else TEST_MANIFESTS },
            PairingCheck { it == DEV_PAIRING_TOKEN },
            fakePorts(),
        )
        val ui = ui()
        val session = midEdit.connectUi(ui)
        assertThrows(IllegalStateException::class.java) { session.deliver(Side.UI, hello("clock")) }
        failing = false
        // GlassServer closes the socket with 1011; a hello read behind the failed one is still its first.
        session.deliver(Side.UI, hello("clock"))
        assertEquals(listOf(WELCOME), ui.sent)
        assertEquals(0, ui.closes)
    }

    @Test
    fun `acts on nothing read behind a paired remote's second hello, as the mock does (README, choice 15)`() {
        val ui = ui()
        host.connectUi(ui).deliver(Side.UI, hello("calendar"))
        val remote = remote()
        val session = host.connectRemote(remote)
        session.deliver(Side.REMOTE, REMOTE_HELLO)
        session.deliver(Side.REMOTE, """{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
        session.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"up"}}""")
        assertEquals(listOf(WELCOME), remote.sent)
        assertEquals(1, remote.closes)
        assertEquals(listOf(WELCOME), ui.sent)
    }

    @Test
    fun `acts on nothing read behind a refused hello, on either path (README, choice 15)`() {
        val ui = ui()
        host.connectUi(ui).deliver(Side.UI, hello("calendar"))
        val refused = remote()
        val session = host.connectRemote(refused)
        session.deliver(Side.REMOTE, """{"kind":"hello","protocol":"control","version":1,"pairingToken":"wrong"}""")
        session.deliver(Side.REMOTE, REMOTE_HELLO)
        session.deliver(Side.REMOTE, """{"kind":"input","input":{"action":"up"}}""")
        assertEquals(listOf(json("""{"kind":"denied","reason":"bad-token"}""")), refused.sent)
        assertEquals(1, refused.closes)
        assertEquals(listOf(WELCOME), ui.sent)
        val page = ui()
        val pageSession = host.connectUi(page)
        pageSession.deliver(Side.UI, """{"kind":"hello","protocol":"capability","version":2,"app":"calendar"}""")
        pageSession.deliver(Side.UI, hello("calendar"))
        assertEquals(1, page.sent.size)
        assertEquals(1, page.closes)
    }

    @Test
    fun `refuses an integer past 32 bits, which the schema allows, yet ignores its message as the mock does (README, choice 6)`() {
        val ui = ui()
        val session = host.connectUi(ui)
        session.deliver(Side.UI, hello("clock"))
        val result = """{"width":2147483648,"height":1920,"density":null,"orientation":"portrait"}"""
        val text = """{"kind":"response","id":"r1","ok":true,"capability":"display","op":"info","result":$result}"""
        assertEquals(emptyList<String>(), Side.UI.errors(text))
        assertFalse(Side.UI.accepts(text))
        // Only a response carries an integer, and the host answers only requests: the mock ignores it too.
        session.receive(JsonText.parse(text)!!)
        assertEquals(listOf(WELCOME), ui.sent)
    }

    @Test
    fun `sends a photo to every paired phone but one whose socket has closed`() {
        val phone = remote()
        host.connectRemote(phone).deliver(Side.REMOTE, REMOTE_HELLO)
        val gone = remote()
        val goneSession = host.connectRemote(gone)
        goneSession.deliver(Side.REMOTE, REMOTE_HELLO)
        goneSession.close()
        val album = ui()
        val session = host.connectUi(album)
        session.deliver(Side.UI, hello("album"))
        val ask = { id: String, op: String, args: String ->
            session.deliver(Side.UI, """{"kind":"request","id":"$id","app":"album","capability":"photos","op":"$op","args":$args}""")
        }
        // A photo of the smallest JPEG start, FF D8 FF, in both its parts.
        ask("1", "begin", """{"upload":"u1","bytes":3,"thumbnailBytes":3,"width":1,"height":1,"taken":"$TAKEN"}""")
        ask("2", "put", """{"upload":"u1","part":"full","offset":0,"data":"/9j/"}""")
        ask("3", "put", """{"upload":"u1","part":"thumbnail","offset":0,"data":"/9j/"}""")
        ask("4", "finish", """{"upload":"u1"}""")
        ask("5", "send", """{"id":"1"}""")
        val photo = """{"id":"1","taken":"$TAKEN","source":"mirror","width":1,"height":1}"""
        assertEquals(
            json("""{"kind":"response","id":"5","ok":true,"capability":"photos","op":"send","result":{"phones":1}}"""),
            album.sent.last(),
        )
        assertEquals(json("""{"kind":"photo","photo":$photo,"data":"/9j/"}"""), phone.sent.last())
        assertEquals(listOf(WELCOME), gone.sent)
    }

    @Test
    fun `answers nothing for a feed that arrives after its socket closed`() {
        var answer: ((Result<String>) -> Unit)? = null
        val later = GlassHost(
            AppManifests { TEST_MANIFESTS },
            PairingCheck { it == DEV_PAIRING_TOKEN },
            fakePorts(feed = FeedPort { _, _, done -> answer = done }),
        )
        val remote = later.connectRemote(remote())
        remote.deliver(Side.REMOTE, REMOTE_HELLO)
        remote.deliver(Side.REMOTE, """{"kind":"setting","key":"calendarLink","value":"https://example.com/a.ics"}""")
        val agenda = ui()
        val session = later.connectUi(agenda)
        session.deliver(Side.UI, hello("agenda"))
        session.deliver(Side.UI, """{"kind":"request","id":"1","app":"agenda","capability":"calendar","op":"feed"}""")
        session.close()
        answer!!(Result.success("BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n"))
        assertEquals(listOf(WELCOME), agenda.sent)
    }

    @Test
    fun `tells the apps that list pairing when the link changes, with the link the port gives then`() {
        var link: String? = null
        val host = GlassHost(
            AppManifests { listOf(AppManifest("hall", setOf("pairing")), AppManifest("clock", emptySet())) },
            PairingCheck { it == DEV_PAIRING_TOKEN },
            fakePorts(pairing = PairingPort { link }),
        )
        val hall = ui()
        host.connectUi(hall).deliver(Side.UI, hello("hall"))
        val clock = ui()
        host.connectUi(clock).deliver(Side.UI, hello("clock"))
        val address = "http://10.0.0.7:7070/?mirror=ws%3A%2F%2F10.0.0.7%3A7071%2Fremote&token=t"
        link = address
        host.linkChanged()
        link = null
        host.linkChanged()
        assertEquals(
            listOf(
                WELCOME,
                event("pairing", """{"link":"$address","phones":0}"""),
                event("pairing", """{"link":null,"phones":0}"""),
            ),
            hall.sent,
        )
        assertEquals(listOf(WELCOME), clock.sent)
    }

    private companion object {
        val WELCOME = json("""{"kind":"welcome","version":1}""")
        const val REMOTE_HELLO = """{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}"""

        fun hello(app: String) = """{"kind":"hello","protocol":"capability","version":1,"app":"$app"}"""
    }
}
