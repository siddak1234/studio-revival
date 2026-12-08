package studio.glasshost

import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.Volume

// The parts of glass-host that touch the device. Each is an interface, so the core runs and is
// tested on the JVM with in-memory fakes; the Android implementations come with the Android module
// in Phase 2, once the engine is chosen (decision 1, docs/plan/README.md).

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
 * One port per capability the Capability API names (plan p. 6: "camera frame, mic, display,
 * storage, speaker"), and the feed the calendar reads. The host's settings live in [storage].
 */
class Ports(
    val camera: PermissionPort,
    val mic: PermissionPort,
    val display: DisplayPort,
    val storage: StoragePort,
    val speaker: SpeakerPort,
    val feed: FeedPort,
)
