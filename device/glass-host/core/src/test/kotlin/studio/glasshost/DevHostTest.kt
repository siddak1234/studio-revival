package studio.glasshost

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertInstanceOf
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import studio.glasshost.dev.DEV_PAIRING_TOKEN
import studio.glasshost.dev.DevHostOptions
import studio.glasshost.dev.REMOTE_DEV_PAGE
import studio.glasshost.dev.readManifests
import studio.glasshost.dev.startDevHost
import java.io.File
import java.io.IOException
import java.net.ConnectException
import java.nio.file.Files
import java.nio.file.Path
import java.util.Collections
import java.util.concurrent.ExecutionException

/**
 * The dev host (src/devHost): the core served on this Mac with the fake device ports, the app
 * manifests of a folder, read as the mock host reads them, and the mock's pairing token, with both
 * contracts on 127.0.0.1. Each test starts it on free ports, with its own apps folder.
 */
class DevHostTest {
    @TempDir
    lateinit var apps: Path

    private val logged: MutableList<String> = Collections.synchronizedList(ArrayList())
    private val stopped: MutableList<IOException> = Collections.synchronizedList(ArrayList())
    private val sockets = ArrayList<TestSocket>()
    private var server: GlassServer? = null

    private fun options(folder: Path = apps) = DevHostOptions(folder.toFile(), uiPort = 0, remotePort = 0)

    private fun start(): GlassServer =
        startDevHost(options(), { logged.add(it) }, { stopped.add(it) }).also { server = it }

    @AfterEach
    fun stop() {
        try {
            sockets.forEach { it.checkContract() }
        } finally {
            for (socket in sockets) {
                try {
                    socket.close()
                } catch (e: Exception) {
                    // Already closed by the server.
                }
            }
            server?.stop()
        }
        assertEquals(emptyList<IOException>(), stopped.toList(), "a listener stopped while the test ran")
    }

    /** Writes [app]'s manifest: one that lists [capabilities], or [text] as it is. */
    private fun manifest(app: String, capabilities: List<String> = emptyList(), text: String? = null) {
        val folder = Files.createDirectories(apps.resolve(app))
        val listed = capabilities.joinToString(",") { "\"$it\"" }
        Files.writeString(
            folder.resolve("app.manifest.json"),
            text ?: """{"id":"$app","label":"$app","capabilities":[$listed]}""",
        )
    }

    private fun connect(side: Side, address: String = "127.0.0.1"): TestSocket {
        val port = if (side == Side.UI) server!!.uiPort else server!!.remotePort
        return TestSocket.connect(side, port, address).also { sockets.add(it) }
    }

    private fun ui(app: String): TestSocket {
        val socket = connect(Side.UI)
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"$app"}""")
        assertEquals(json("""{"kind":"welcome","version":1}"""), socket.next())
        return socket
    }

    private fun remoteHello(token: String) =
        """{"kind":"hello","protocol":"control","version":1,"pairingToken":"$token"}"""

    @Test
    fun `answers all 20 operations as the mock host does, with the fake device ports`() {
        manifest(
            "kitchen-sink",
            listOf("camera", "mic", "display", "storage", "speaker", "settings", "calendar", "photos", "pairing"),
        )
        val server = start()
        // Its pairing link opens the remote's dev server, paired with the port /remote is bound to.
        val link = pairingLink(REMOTE_DEV_PAGE, "ws://127.0.0.1:${server.remotePort}/remote", DEV_PAIRING_TOKEN)
        ui("kitchen-sink").checkAllOperations("kitchen-sink", link)
    }

    @Test
    fun `reads the manifests again at each hello, and keeps the list last read when one does not parse`() {
        manifest("clock", listOf("speaker"))
        start()
        val volume = request("1", "clock", "speaker", "getVolume")
        val first = ui("clock")
        first.send(volume)
        assertEquals(success("1", "speaker", "getVolume", """{"level":0.5}"""), first.next())
        manifest("clock")
        val second = ui("clock")
        second.send(volume)
        assertEquals("denied", failureCode("1", second.next()))
        // Saved mid-edit: the list last read, in which clock lists nothing, still holds.
        manifest("clock", text = """{"id":"clock","label":"Clock","capabilities":["speaker"""")
        val third = ui("clock")
        third.send(volume)
        assertEquals("denied", failureCode("1", third.next()))
        assertEquals(1, logged.size, logged.toString())
        assertTrue(logged.single().startsWith("app manifests: "), logged.single())
        manifest("clock", listOf("speaker"))
        val fourth = ui("clock")
        fourth.send(volume)
        assertEquals(success("1", "speaker", "getVolume", """{"level":0.5}"""), fourth.next())
    }

    @Test
    fun `stops at start when the apps folder cannot be read or holds no manifest`() {
        assertThrows(IOException::class.java) { start() }
        assertThrows(IOException::class.java) { startDevHost(options(apps.resolve("missing")), {}, {}) }
        manifest("clock", text = "{")
        assertThrows(IOException::class.java) { start() }
        assertNull(server)
    }

    @Test
    fun `finds manifests as the shell's registry does, in folders and not in links to them`() {
        manifest("clock", listOf("speaker"))
        manifest("weather", text = """{"id":"weather","label":"Weather"}""")
        Files.createDirectories(apps.resolve("empty"))
        Files.writeString(apps.resolve("notes.json"), """{"id":"notes","capabilities":[]}""")
        Files.createSymbolicLink(apps.resolve("linked"), apps.resolve("clock"))
        assertEquals(
            listOf(AppManifest("clock", setOf("speaker")), AppManifest("weather", emptySet())),
            readManifests(apps.toFile()).sortedBy { it.id },
        )
    }

    @Test
    fun `fails a read when a manifest is not JSON or has no string id or no list of capabilities`() {
        manifest("clock", listOf("speaker"))
        val unreadable = listOf(
            // JSON.parse rejects an unquoted word, which kotlinx.serialization alone reads.
            """{"id":"x","label":"X","capabilities":[camera]}""",
            """{"label":"X","capabilities":[]}""",
            """{"id":5,"label":"X","capabilities":[]}""",
            """{"id":"x","label":"X","capabilities":"camera"}""",
            """["x"]""",
        )
        for (text in unreadable) {
            manifest("x", text = text)
            assertThrows(IOException::class.java, { readManifests(apps.toFile()) }, text)
        }
        manifest("x", text = """{"id":"x","label":"X","capabilities":null}""")
        assertEquals(AppManifest("x", emptySet()), readManifests(apps.toFile()).single { it.id == "x" })
    }

    @Test
    fun `pairs a remote with the mock's token, relays its input to the glass, and refuses another token`() {
        manifest("home")
        start()
        val home = ui("home")
        val remote = connect(Side.REMOTE)
        remote.send(remoteHello(DEV_PAIRING_TOKEN))
        assertEquals(json("""{"kind":"welcome","version":1}"""), remote.next())
        remote.send("""{"kind":"input","input":{"action":"right"}}""")
        assertEquals(event("control", """{"action":"right"}"""), home.next())
        val other = connect(Side.REMOTE)
        other.send(remoteHello("wrong"))
        assertEquals(json("""{"kind":"denied","reason":"bad-token"}"""), other.next())
        other.awaitClose()
    }

    @Test
    fun `listens for both contracts on 127_0_0_1 only`() {
        manifest("home")
        start()
        val other = GlassServerTest.uriHost(GlassServerTest.otherLoopback())
        for (side in Side.entries) {
            val refusal = assertThrows(ExecutionException::class.java) { connect(side, address = other) }
            assertInstanceOf(ConnectException::class.java, refusal.cause, side.path)
        }
        ui("home")
        val remote = connect(Side.REMOTE)
        remote.send(remoteHello(DEV_PAIRING_TOKEN))
        assertEquals(json("""{"kind":"welcome","version":1}"""), remote.next())
    }

    @Test
    fun `takes the apps folder and both ports, each once, in any order`() {
        assertEquals(
            DevHostOptions(File("apps"), 5176, 5177),
            DevHostOptions.parse(listOf("--ui-port", "5176", "--remote-port", "5177", "--apps", "apps")),
        )
        assertEquals(
            DevHostOptions(File("a"), 0, 65_535),
            DevHostOptions.parse(listOf("--apps", "a", "--ui-port", "0", "--remote-port", "65535")),
        )
        val refused = listOf(
            emptyList(),
            listOf("--ui-port", "5176", "--remote-port", "5177"),
            listOf("--apps", "a", "--apps", "b", "--remote-port", "5177"),
            listOf("--apps", "a", "--ui-port", "5176", "--remote-port", "5177", "--apps", "b"),
            listOf("--apps", "a", "--ui-port", "65536", "--remote-port", "5177"),
            listOf("--apps", "a", "--ui-port", "-1", "--remote-port", "5177"),
            listOf("--apps", "a", "--ui-port", "x", "--remote-port", "5177"),
            listOf("--apps", "a", "--ui-port", "5176", "--port", "5177"),
        )
        for (args in refused) assertNull(DevHostOptions.parse(args), args.toString())
    }
}
