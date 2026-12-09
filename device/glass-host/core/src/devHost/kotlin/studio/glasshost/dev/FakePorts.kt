package studio.glasshost.dev

import studio.glasshost.DisplayPort
import studio.glasshost.FeedPort
import studio.glasshost.PairingPort
import studio.glasshost.PermissionPort
import studio.glasshost.PhotoStorePort
import studio.glasshost.Ports
import studio.glasshost.SpeakerPort
import studio.glasshost.StoragePort
import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.DisplayInfoOrientation
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.PermissionStatusPermission
import studio.glasshost.contract.Photo
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.PhotoSource
import studio.glasshost.contract.UploadStart
import studio.glasshost.contract.Volume
import java.util.Collections

// The device as tooling/preview/mock/host.ts keeps it, in memory: the ports the dev host serves on the
// Mac, and the ones the conformance tests run the core against, so the tests that hold the core to
// the mock host's scenarios hold these ports to them too.

/** Camera or mic as the mock host keeps them: available, at "prompt" until requested, then "granted". */
class FakePermission : PermissionPort {
    var permission = PermissionStatusPermission.PROMPT

    override fun status() = PermissionStatus(available = true, permission = permission)

    override fun request(): PermissionStatus {
        permission = PermissionStatusPermission.GRANTED
        return status()
    }
}

/** The display the mock host reports: 1080x1920 portrait, density unknown until Phase 1 reads it. */
class FakeDisplay : DisplayPort {
    var keepAwake = false

    override fun info() = DisplayInfo(1080, 1920, null, DisplayInfoOrientation.PORTRAIT)

    override fun keepAwake(args: KeepAwake): KeepAwake {
        keepAwake = args.on
        return KeepAwake(keepAwake)
    }
}

/** One map of keys per app, as in the mock host. */
class FakeStorage : StoragePort {
    val apps = HashMap<String, HashMap<String, String>>()

    override fun get(app: String, key: String): String? = apps[app]?.get(key)

    override fun set(app: String, key: String, value: String) {
        apps.getOrPut(app) { HashMap() }[key] = value
    }

    override fun remove(app: String, key: String) {
        apps[app]?.remove(key)
    }
}

/** The mock host's speaker: volume 0.5 until set. */
class FakeSpeaker : SpeakerPort {
    var level = 0.5

    override fun getVolume() = Volume(level)

    override fun setVolume(args: Volume): Volume {
        level = args.level
        return Volume(level)
    }
}

/**
 * A calendar feed in memory: answers each fetch at once, with [feeds]'s text for the address, or
 * with a failure. Records each address it was asked for.
 */
class FakeFeed(private val feeds: Map<String, String> = emptyMap()) : FeedPort {
    /** Read by a test's thread while the host's thread adds to it. */
    val fetched: MutableList<String> = Collections.synchronizedList(ArrayList())

    override fun fetch(url: String, limit: Int, done: (Result<String>) -> Unit) {
        fetched.add(url)
        val text = feeds[url]
        done(
            when {
                text == null -> Result.failure(java.io.IOException("no feed at $url"))
                text.length > limit -> Result.failure(java.io.IOException("the calendar is longer than the host takes"))
                else -> Result.success(text)
            },
        )
    }
}

/** Photos in memory: ids 1, 2, 3 and on, as the mock host gives them, listed as it lists them. */
class FakePhotoStore : PhotoStorePort {
    private class Kept(val photo: Photo, val full: ByteArray, val thumbnail: ByteArray, val order: Int)

    private val kept = LinkedHashMap<String, Kept>()
    private var count = 0

    override fun count(): Int = kept.size

    override fun keep(start: UploadStart, source: PhotoSource, full: ByteArray, thumbnail: ByteArray): Photo {
        count += 1
        val photo = Photo(count.toString(), start.taken, source, start.width, start.height)
        kept[photo.id] = Kept(photo, full, thumbnail, count)
        return photo
    }

    // Timestamps compare as plain text, as the mock's do: the same format orders by time.
    override fun list(): List<Photo> = kept.values
        .sortedWith(compareByDescending<Kept> { it.photo.taken }.thenByDescending { it.order })
        .map { it.photo }

    override fun read(id: String, part: PhotoPart): Pair<Photo, ByteArray>? =
        kept[id]?.let { it.photo to if (part == PhotoPart.FULL) it.full else it.thumbnail }
}

/** Fake device ports; with no pairing link unless [pairing] gives one, as the mock host without one. */
fun fakePorts(
    feed: FeedPort = FakeFeed(),
    photos: PhotoStorePort = FakePhotoStore(),
    pairing: PairingPort = PairingPort { null },
) = Ports(FakePermission(), FakePermission(), FakeDisplay(), FakeStorage(), FakeSpeaker(), feed, photos, pairing)
