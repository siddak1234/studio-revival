package studio.glasshost.dev

import studio.glasshost.GlassHost
import studio.glasshost.GlassServer
import studio.glasshost.HttpFeed
import studio.glasshost.PairingCheck
import studio.glasshost.PairingPort
import studio.glasshost.pairingLink
import java.io.File
import java.io.IOException
import java.net.InetAddress
import java.util.concurrent.atomic.AtomicReference
import kotlin.system.exitProcess

// glass-host's core run on the Mac as a dev host, in place of the preview's mock host: the UI's
// end-to-end test runs against it (decision 12, docs/plan/README.md; plan p. 6: "Swap GeckoView for
// an updated WebView, or the whole host, and the UI is unaffected"). This source set is not part of
// the core's main code, which the Android module will build on (README.md, choice 17).

/** The mock host's pairing token (tooling/preview/shared.ts, DEV_PAIRING_TOKEN), which the dev remote sends. */
const val DEV_PAIRING_TOKEN = "dev"

/**
 * The remote's dev server (packages/config/vite/dev-ports.ts, devPorts.remote), which the dev host's
 * pairing link opens, as the mock host's does.
 */
const val REMOTE_DEV_PAGE = "http://localhost:5175/"

/** Both of the dev host's listeners are on 127.0.0.1, so nothing off this Mac reaches them. */
private val LOOPBACK: InetAddress = InetAddress.getByAddress("localhost", byteArrayOf(127, 0, 0, 1))

/** What the dev host is started with: the apps folder and the ports of `/ui` and `/remote` (0 picks a free one). */
data class DevHostOptions(val apps: File, val uiPort: Int, val remotePort: Int) {
    companion object {
        const val USAGE = "usage: glass-host dev host --apps <apps folder> --ui-port <port> --remote-port <port>"

        private val NAMES = setOf("--apps", "--ui-port", "--remote-port")

        /** The options [args] give, or null unless they give each of the three once, with ports from 0 to 65535. */
        fun parse(args: List<String>): DevHostOptions? {
            if (args.size != NAMES.size * 2) return null
            val values = HashMap<String, String>()
            for (i in args.indices step 2) {
                if (args[i] !in NAMES || values.put(args[i], args[i + 1]) != null) return null
            }
            val uiPort = port(values.getValue("--ui-port")) ?: return null
            val remotePort = port(values.getValue("--remote-port")) ?: return null
            return DevHostOptions(File(values.getValue("--apps")), uiPort, remotePort)
        }

        private fun port(text: String): Int? =
            if (text.all { it in '0'..'9' }) text.toIntOrNull()?.takeIf { it <= 65_535 } else null
    }
}

/**
 * Starts the dev host: [GlassServer] serving [GlassHost] with the fake device ports, which answer
 * as the mock host does ([fakePorts]), the app manifests in [DevHostOptions.apps], read as the mock
 * reads them ([RepositoryManifests]), and the mock's pairing token, with `/ui` and `/remote` both on
 * 127.0.0.1 at the ports given; its pairing link opens the remote's dev server ([REMOTE_DEV_PAGE]). [log] gets each read of the manifests that fails, and [onFailure] a
 * listener that stops, as GlassServer's own. Throws [IOException] when the manifests cannot be read
 * or a port cannot be listened on.
 */
fun startDevHost(options: DevHostOptions, log: (String) -> Unit, onFailure: (IOException) -> Unit): GlassServer {
    // The link names the port /remote is bound to, which a request can ask for only once it is bound.
    val server = AtomicReference<GlassServer>()
    val link = PairingPort {
        pairingLink(REMOTE_DEV_PAGE, "ws://127.0.0.1:${server.get().remotePort}/remote", DEV_PAIRING_TOKEN)
    }
    val host = GlassHost(
        RepositoryManifests(options.apps, log),
        PairingCheck { it == DEV_PAIRING_TOKEN },
        fakePorts(HttpFeed(), pairing = link),
    )
    return GlassServer(host, options.uiPort, LOOPBACK, options.remotePort, onFailure).also {
        server.set(it)
        it.start()
    }
}

/** `./gradlew :core:runDevHost --args="--ui-port <port> --remote-port <port>"`; the task adds `--apps`. */
fun main(args: Array<String>) {
    val options = DevHostOptions.parse(args.asList()) ?: run {
        System.err.println(DevHostOptions.USAGE)
        exitProcess(2)
    }
    val log = { message: String -> System.err.println("glass-host dev host: $message") }
    val server = try {
        startDevHost(options, log) { failure -> log(failure.message ?: "a listener stopped") }
    } catch (e: IOException) {
        log(listOfNotNull(e.message, e.cause?.message).joinToString(": "))
        exitProcess(1)
    }
    Runtime.getRuntime().addShutdownHook(Thread { server.stop() })
    println(
        "glass-host dev host: the Capability API at ws://127.0.0.1:${server.uiPort}/ui and the Control protocol " +
            "at ws://127.0.0.1:${server.remotePort}/remote, pairing token \"$DEV_PAIRING_TOKEN\"",
    )
}
