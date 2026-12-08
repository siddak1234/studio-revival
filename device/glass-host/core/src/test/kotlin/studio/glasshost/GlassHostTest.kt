package studio.glasshost

import kotlinx.serialization.json.JsonObject
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Test
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage

/**
 * GlassHost with no transport: what it does with the messages and closes a transport hands it, in
 * orders a real socket only produces by chance. Every message it sends is checked against
 * glass.schema.json, and every message handed to it is checked to be accepted exactly when the
 * schema allows it.
 */
class GlassHostTest {
    private val host = GlassHost(AppManifests { TEST_MANIFESTS }, PairingCheck { it == DEV_PAIRING_TOKEN }, fakePorts())

    /** A connection that keeps what the host sends it. */
    private class Recorder<M>(private val side: Side, private val encode: (M) -> JsonObject) : Connection<M> {
        val sent = ArrayList<JsonObject>()

        override fun send(message: M) {
            val json = encode(message)
            assertEquals(emptyList<String>(), side.errors(json.toString()), "glass-host sent $json")
            sent.add(json)
        }

        override fun close() = Unit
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
    fun `answers invalid to an integer past 32 bits, which the schema allows (README, choice 6)`() {
        val ui = ui()
        val session = host.connectUi(ui)
        session.deliver(Side.UI, hello("clock"))
        val result = """{"width":2147483648,"height":1920,"density":null,"orientation":"portrait"}"""
        val text = """{"kind":"response","id":"r1","ok":true,"capability":"display","op":"info","result":$result}"""
        assertEquals(emptyList<String>(), Side.UI.errors(text))
        assertFalse(Side.UI.accepts(text))
        session.receive(JsonText.parse(text)!!)
        assertEquals(2, ui.sent.size)
        assertEquals("invalid", failureCode("r1", ui.sent.last()))
    }

    private companion object {
        val WELCOME = json("""{"kind":"welcome","version":1}""")
        const val REMOTE_HELLO = """{"kind":"hello","protocol":"control","version":1,"pairingToken":"$DEV_PAIRING_TOKEN"}"""

        fun hello(app: String) = """{"kind":"hello","protocol":"capability","version":1,"app":"$app"}"""
    }
}
