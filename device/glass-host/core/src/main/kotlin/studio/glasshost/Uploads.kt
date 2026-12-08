package studio.glasshost

import studio.glasshost.contract.ControlPhotoRefusedReason
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.UploadPart
import studio.glasshost.contract.UploadStart
import kotlin.io.encoding.Base64

// The upload rules both paths share: an app's on /ui (photos.begin, put, finish) and the phone's on
// /remote (ControlPhotoBegin, Put, Finish). The mock host applies the same rules, with the same
// words (tooling/preview/mock/photos.ts), so both answer alike.

/** The most photos the mirror keeps (glass.schema.json, PhotoList). */
const val PHOTO_COUNT_LIMIT = 10_000

/** Why an upload step is refused: the reason ControlPhotoRefused names, and what it says. */
class UploadRefusal(val reason: ControlPhotoRefusedReason, message: String) : Exception(message)

/** An upload open on one socket: what it opened with, and its two JPEGs as far as they came. */
class OpenUpload(val start: UploadStart) {
    val full = ByteArray(start.bytes)
    val thumbnail = ByteArray(start.thumbnailBytes)
    private var fullReceived = 0
    private var thumbnailReceived = 0

    fun bytes(part: PhotoPart): ByteArray = if (part == PhotoPart.FULL) full else thumbnail

    fun received(part: PhotoPart): Int = if (part == PhotoPart.FULL) fullReceived else thumbnailReceived

    fun receive(part: PhotoPart, end: Int) {
        if (part == PhotoPart.FULL) fullReceived = end else thumbnailReceived = end
    }
}

/** Opens an upload on a socket that has [open] open already, or none. */
fun beginUpload(open: OpenUpload?, start: UploadStart): OpenUpload {
    if (open != null) {
        throw UploadRefusal(ControlPhotoRefusedReason.BUSY, "another upload is open on this socket: finish it first")
    }
    return OpenUpload(start)
}

/** The refusal for a piece or an end whose upload is not the one open. */
fun notOpen(upload: String) = UploadRefusal(ControlPhotoRefusedReason.INVALID, "no upload $upload is open on this socket")

private const val NOT_BASE64 = "a piece is not whole, canonical base64"

/** Adds a piece to the open upload, which must be the piece's own. */
fun putPiece(open: OpenUpload, piece: UploadPart) {
    // Only whole, canonical base64, as the contract's writers send it: then both hosts read a piece
    // alike, whatever padding or spare bits their decoders forgive.
    val bytes = try {
        Base64.decode(piece.data)
    } catch (e: IllegalArgumentException) {
        throw UploadRefusal(ControlPhotoRefusedReason.INVALID, NOT_BASE64)
    }
    if (Base64.encode(bytes) != piece.data) throw UploadRefusal(ControlPhotoRefusedReason.INVALID, NOT_BASE64)
    val part = piece.part.json
    val received = open.received(piece.part)
    if (piece.offset != received) {
        throw UploadRefusal(
            ControlPhotoRefusedReason.INVALID,
            "the $part piece at ${piece.offset} does not start where the last ended, at $received",
        )
    }
    val target = open.bytes(piece.part)
    if (piece.offset.toLong() + bytes.size > target.size) {
        throw UploadRefusal(
            ControlPhotoRefusedReason.INVALID,
            "the $part piece at ${piece.offset} runs past the ${target.size} bytes the upload opened with",
        )
    }
    bytes.copyInto(target, piece.offset)
    open.receive(piece.part, piece.offset + bytes.size)
}

/** Checks the open upload is whole, both its parts JPEGs, before its photo is kept. */
fun finishUpload(open: OpenUpload) {
    for (part in listOf(PhotoPart.FULL, PhotoPart.THUMBNAIL)) {
        val size = open.bytes(part).size
        val received = open.received(part)
        if (received != size) {
            throw UploadRefusal(
                ControlPhotoRefusedReason.INVALID,
                "the upload is not whole: the ${part.json} has $received of $size bytes",
            )
        }
        if (!isJpeg(open.bytes(part))) throw UploadRefusal(ControlPhotoRefusedReason.INVALID, "the ${part.json} is not a JPEG")
    }
}

/** A JPEG starts with its SOI marker and the next marker's first byte: FF D8 FF. */
private fun isJpeg(bytes: ByteArray) =
    bytes.size >= 3 && bytes[0] == 0xFF.toByte() && bytes[1] == 0xD8.toByte() && bytes[2] == 0xFF.toByte()
