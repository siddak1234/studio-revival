package studio.glasshost

import java.io.File
import java.io.FileOutputStream
import java.io.IOException

/**
 * Writes [bytes] to [file] whole or not at all: into a file beside it, synced to the disk, then
 * renamed over it, so a power cut leaves the old file or the new one, never half of one.
 */
internal fun writeWhole(file: File, bytes: ByteArray) {
    val next = File(file.parentFile, "${file.name}.next")
    FileOutputStream(next).use { out ->
        out.write(bytes)
        out.fd.sync()
    }
    if (!next.renameTo(file)) {
        next.delete()
        throw IOException("cannot write $file")
    }
}

/** Makes [folder], with the folders above it, unless it is there; throws when it cannot. */
internal fun folder(folder: File): File {
    if (!folder.isDirectory && !folder.mkdirs()) throw IOException("cannot make $folder")
    return folder
}
