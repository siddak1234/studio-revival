package studio.glasshost.android

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkRequest
import android.util.Log
import studio.glasshost.FilePhotoStore
import studio.glasshost.FileStorage
import studio.glasshost.GlassHost
import studio.glasshost.GlassServer
import studio.glasshost.HttpFeed
import studio.glasshost.PairingPort
import studio.glasshost.PairingToken
import studio.glasshost.Ports
import studio.glasshost.StaticPages
import studio.glasshost.homeAddress
import studio.glasshost.networkLinks
import studio.glasshost.pairingLink
import java.io.File
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.URLEncoder

/**
 * The ports glass-host listens on. Fixed, so the link in a phone's saved remote keeps working after
 * a restart; whether another program on the Mirror holds one is checked on the unit (README.md).
 */
object HostPorts {
    /** The phone remote's pages, on the home network: the QR code's link opens them. */
    const val REMOTE_PAGES = 7070

    /** The Control protocol, `/remote`, on the home network. */
    const val REMOTE = 7071

    /** The Capability API, `/ui`, on 127.0.0.1. */
    const val UI = 7072

    /** The home view's pages, on 127.0.0.1, which the engine opens. */
    const val UI_PAGES = 7073
}

/** Where the engine opens the home view: its pages, given the Capability API's address in `?bridge=` (apps/home/src/main.tsx). */
fun homeViewUrl(pagesPort: Int, uiPort: Int): String =
    "http://127.0.0.1:$pagesPort/?bridge=" + URLEncoder.encode("ws://127.0.0.1:$uiPort/ui", "UTF-8")

/** The link the QR code carries when the mirror is at [address] on the home network: its remote, paired with [token]. */
fun mirrorLink(address: String, token: String): String =
    pairingLink("http://$address:${HostPorts.REMOTE_PAGES}/", "ws://$address:${HostPorts.REMOTE}/remote", token)

/**
 * glass-host on the device: the core (GlassHost) with this device's ports, at `/ui` on 127.0.0.1 and
 * `/remote` on every address the device has, the home network's among them (decision 12), and the
 * pages of the two web bundles beside them: the home view's on 127.0.0.1, for the engine only, and
 * the phone remote's on the home network (decision 13). `/ui` takes only the home view's own pages
 * (GlassServer's uiOrigin). Made once, in the app's own process.
 */
class MirrorHost(private val context: Context) {
    val display = AndroidDisplay(context)
    private val storage = FileStorage(File(context.filesDir, "storage"))
    private val pairing = PairingToken(storage)

    private val host = GlassHost(
        assetManifests(context.assets),
        pairing,
        Ports(
            AndroidPermission(context, Manifest.permission.CAMERA, PackageManager.FEATURE_CAMERA_ANY),
            AndroidPermission(context, Manifest.permission.RECORD_AUDIO, PackageManager.FEATURE_MICROPHONE),
            display,
            storage,
            AndroidSpeaker(context),
            HttpFeed(),
            FilePhotoStore(File(context.filesDir, "photos")),
            PairingPort { link() },
        ),
    )

    private val pagesOrigin = "http://127.0.0.1:${HostPorts.UI_PAGES}"

    private val server = GlassServer(
        host,
        HostPorts.UI,
        ANY,
        HostPorts.REMOTE,
        { failure -> Log.e(TAG, "a listener stopped", failure) },
        uiOrigin = pagesOrigin,
    )

    private lateinit var uiPages: StaticPages
    private lateinit var remotePages: StaticPages

    /** Where the engine opens the home view. */
    val homeView: String = homeViewUrl(HostPorts.UI_PAGES, HostPorts.UI)

    /** The link the QR code carries now, or null while the mirror has no address on the home network. */
    fun link(): String? = homeAddress(networkLinks())?.hostAddress?.let { mirrorLink(it, pairing.token) }

    /** Listens: the pages, then the two contracts; and tells the UIs when the home network changes. */
    fun start() {
        uiPages = StaticPages(InetSocketAddress(LOOPBACK, HostPorts.UI_PAGES), AssetPages(context.assets, "www/home"))
        remotePages = StaticPages(InetSocketAddress(ANY, HostPorts.REMOTE_PAGES), AssetPages(context.assets, "www/remote"))
        server.start()
        val connectivity = context.getSystemService(ConnectivityManager::class.java)
        connectivity.registerNetworkCallback(
            NetworkRequest.Builder().build(),
            object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) = changed()

                override fun onLost(network: Network) = changed()

                override fun onLinkPropertiesChanged(network: Network, properties: LinkProperties) = changed()
            },
        )
        Log.i(TAG, "listening: the home view at $homeView, the remote at ${link() ?: "(no address on the home network)"}")
    }

    private fun changed() = server.onHostThread { host.linkChanged() }

    private companion object {
        val LOOPBACK: InetAddress = InetAddress.getByAddress("localhost", byteArrayOf(127, 0, 0, 1))

        /** Every IPv4 address the device has: the home network's, whichever it is now. */
        val ANY: InetAddress = InetAddress.getByAddress(byteArrayOf(0, 0, 0, 0))
    }
}

/** The tag of glass-host's log lines (adb logcat -s glass-host). */
const val TAG = "glass-host"
