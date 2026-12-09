package studio.glasshost

import studio.glasshost.contract.Photo
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.PhotoSource
import studio.glasshost.contract.UploadStart
import java.io.File

/**
 * The photos the mirror keeps, in [folder] (PhotoStorePort): each photo's two JPEGs, `<id>.jpg` and
 * `<id>.thumbnail.jpg`, and its record, `<id>.json`, written last ([writeWhole]), so a photo is kept
 * once its record is there, and a power cut while it is written leaves only JPEGs nothing lists,
 * which the next photo's write replaces. Ids count up from 1, past the highest kept, as the mock's
 * do. Listed newest first, by when each was taken, then the one kept last, as the mock lists them.
 * A record that cannot be read is left out, so one bad file costs one photo, not the library. Not
 * thread-safe: the host calls it on its one thread.
 */
class FilePhotoStore(folder: File) : PhotoStorePort {
    private class Kept(val photo: Photo, val order: Int)

    private val folder = folder(folder)
    private val kept = HashMap<String, Kept>()
    private var last = 0

    init {
        for (file in this.folder.listFiles() ?: emptyArray()) {
            val number = RECORD.matchEntire(file.name)?.groupValues?.get(1)?.toIntOrNull() ?: continue
            val photo = try {
                Photo.fromJson(JsonText.parse(file.readText()) ?: continue)
            } catch (e: Exception) {
                continue
            }
            if (photo.id != number.toString()) continue
            kept[photo.id] = Kept(photo, number)
            last = maxOf(last, number)
        }
    }

    override fun count(): Int = kept.size

    override fun keep(start: UploadStart, source: PhotoSource, full: ByteArray, thumbnail: ByteArray): Photo {
        val number = last + 1
        val photo = Photo(number.toString(), start.taken, source, start.width, start.height)
        writeWhole(jpeg(photo.id, PhotoPart.FULL), full)
        writeWhole(jpeg(photo.id, PhotoPart.THUMBNAIL), thumbnail)
        writeWhole(File(folder, "${photo.id}.json"), JsonText.write(photo.toJson()).toByteArray(Charsets.UTF_8))
        last = number
        kept[photo.id] = Kept(photo, number)
        return photo
    }

    // Timestamps compare as plain text, as the mock's do: the same format orders by time.
    override fun list(): List<Photo> = kept.values
        .sortedWith(compareByDescending<Kept> { it.photo.taken }.thenByDescending { it.order })
        .map { it.photo }

    override fun read(id: String, part: PhotoPart): Pair<Photo, ByteArray>? {
        // Only an id the store holds names a file.
        val photo = kept[id]?.photo ?: return null
        return photo to jpeg(photo.id, part).readBytes()
    }

    private fun jpeg(id: String, part: PhotoPart) =
        File(folder, if (part == PhotoPart.FULL) "$id.jpg" else "$id.thumbnail.jpg")

    private companion object {
        val RECORD = Regex("^([1-9][0-9]{0,8})\\.json$")
    }
}
