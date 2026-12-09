package studio.glasshost

import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.Photo
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.PhotoSource
import studio.glasshost.contract.UploadStart
import studio.glasshost.contract.Volume

// The parts of glass-host that touch the device. Each is an interface, so the core runs and is
// tested on the JVM with in-memory fakes; the Android implementations are the Android module's
// (Phase 2, with GeckoView: decision 1, docs/plan/README.md).

/** What the host needs from an app's `apps/<name>/app.manifest.json`: its id and the capabilities it lists. */
data class AppManifest(val id: String, val capabilities: Set<String>)

/**
 * Where the host reads app manifests. Called at each hello, so a manifest change applies to the next
 * socket without a restart, as in the mock host. Where the manifests come from on the device waits
 * for how the web bundle reaches the host (Phase 2).
 */
fun interface AppManifests {
    fun all(): List<AppManifest>
}

/** Checks a phone remote's pairing token. Its format is set in Phase 3 (glass.schema.json, ControlHello). */
fun interface PairingCheck {
    fun accepts(token: String): Boolean
}

/**
 * Camera or mic. Frames never cross the Capability API: the engine captures them itself, and this
 * port reports and requests permission only (decision 12).
 */
interface PermissionPort {
    fun status(): PermissionStatus

    /** Asks for permission and returns the state that follows. */
    fun request(): PermissionStatus
}

interface DisplayPort {
    fun info(): DisplayInfo

    /** Turns keep-awake on or off and returns the state that follows. */
    fun keepAwake(args: KeepAwake): KeepAwake
}

/** Key-value storage. Each app's keys are its own: [app] is the app the requesting socket said hello as. */
interface StoragePort {
    fun get(app: String, key: String): String?

    fun set(app: String, key: String, value: String)

    fun remove(app: String, key: String)
}

interface SpeakerPort {
    fun getVolume(): Volume

    /** Sets the volume and returns the level that follows. */
    fun setVolume(args: Volume): Volume
}

/**
 * Fetches a calendar feed (calendar.feed), from the host, since the feed's server lets no page read
 * it. It must not block its caller: it calls [done] once, on any thread, with the feed's text, or
 * with the failure, a feed longer than [limit] characters among them.
 */
fun interface FeedPort {
    fun fetch(url: String, limit: Int, done: (Result<String>) -> Unit)
}

/**
 * Where the mirror keeps photos (glass.schema.json, the photos operations and ControlPhoto*): on
 * the device, files (Phase 2); in the dev host and the tests, memory. The host checks each upload,
 * and the 10,000-photo limit, before a photo reaches it.
 */
interface PhotoStorePort {
    /** How many photos it holds. */
    fun count(): Int

    /** Keeps a whole upload's photo, its two JPEGs, and gives it its id. Throws if it cannot. */
    fun keep(start: UploadStart, source: PhotoSource, full: ByteArray, thumbnail: ByteArray): Photo

    /** Every photo, newest first: by when each was taken, then the one kept last. */
    fun list(): List<Photo>

    /** One of a photo's JPEGs, with the photo; null for an id it holds no photo for. */
    fun read(id: String, part: PhotoPart): Pair<Photo, ByteArray>?
}

/**
 * The link the mirror's QR code carries (pairing.status; decision 13): the remote's page on the home
 * network, with the mirror's /remote address and the pairing token in its query ([pairingLink]);
 * null while the mirror has no address on the home network. Read at each pairing.status and each
 * pairing event, on the host's thread.
 */
fun interface PairingPort {
    fun link(): String?
}

/**
 * One port per capability the Capability API names (plan p. 6: "camera frame, mic, display,
 * storage, speaker"), the feed the calendar reads, the photos the mirror keeps, and the link a
 * phone pairs with. The host's settings live in [storage].
 */
class Ports(
    val camera: PermissionPort,
    val mic: PermissionPort,
    val display: DisplayPort,
    val storage: StoragePort,
    val speaker: SpeakerPort,
    val feed: FeedPort,
    val photos: PhotoStorePort,
    val pairing: PairingPort,
)
