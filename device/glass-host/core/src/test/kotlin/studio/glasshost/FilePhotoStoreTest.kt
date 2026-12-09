package studio.glasshost

import org.junit.jupiter.api.Assertions.assertArrayEquals
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import studio.glasshost.contract.Photo
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.PhotoSource
import studio.glasshost.contract.UploadStart
import java.io.File

/** The device's photos: kept on disk, listed as the mock lists them, and whole after a restart. */
class FilePhotoStoreTest {
    @TempDir
    lateinit var folder: File

    private fun start(taken: String) = UploadStart("u1", 20_000, 100, 1080, 1440, taken)

    private fun keep(store: FilePhotoStore, taken: String, source: PhotoSource = PhotoSource.PHONE): Photo =
        store.keep(start(taken), source, jpeg(20_000, 1), jpeg(100, 2))

    @Test
    fun `keeps a photo's two JPEGs, and reads each back`() {
        val store = FilePhotoStore(folder)
        val photo = keep(store, TAKEN, PhotoSource.MIRROR)
        assertEquals(Photo("1", TAKEN, PhotoSource.MIRROR, 1080, 1440), photo)
        assertArrayEquals(jpeg(20_000, 1), store.read("1", PhotoPart.FULL)!!.second)
        assertArrayEquals(jpeg(100, 2), store.read("1", PhotoPart.THUMBNAIL)!!.second)
        assertEquals(photo, store.read("1", PhotoPart.FULL)!!.first)
        assertNull(store.read("2", PhotoPart.FULL))
        assertEquals(1, store.count())
    }

    @Test
    fun `lists newest first, then the one kept last, as the mock does, and the same after a restart`() {
        val store = FilePhotoStore(folder)
        keep(store, "2026-12-07T09:00:00Z")
        keep(store, TAKEN)
        keep(store, "2026-12-07T09:00:00Z")
        val listed = listOf("2", "3", "1")
        assertEquals(listed, store.list().map { it.id })
        val again = FilePhotoStore(folder)
        assertEquals(listed, again.list().map { it.id })
        assertEquals("4", keep(again, TAKEN).id)
        assertEquals(listOf("4", "2", "3", "1"), again.list().map { it.id })
    }

    @Test
    fun `leaves out a photo whose record cannot be read, and lists no JPEG without a record`() {
        val store = FilePhotoStore(folder)
        keep(store, TAKEN)
        keep(store, TAKEN)
        File(folder, "1.json").writeText("{")
        // A power cut after the JPEGs and before the record: the photo was never kept.
        File(folder, "9.jpg").writeBytes(jpeg(10, 3))
        val again = FilePhotoStore(folder)
        assertEquals(listOf("2"), again.list().map { it.id })
        assertNull(again.read("9", PhotoPart.FULL))
        assertEquals("3", keep(again, TAKEN).id)
    }

    @Test
    fun `opens no file for an id it does not hold`() {
        val store = FilePhotoStore(folder)
        File(folder, "secret.jpg").writeBytes(jpeg(10, 3))
        for (id in listOf("secret", "../1", "0", "")) assertNull(store.read(id, PhotoPart.FULL), id)
    }
}
