import type { Photo, PhotoPart, UploadPart, UploadStart } from '@studio/bridge'
import { fromBase64, PHOTO_LIMITS, toBase64 } from '@studio/bridge'

/**
 * The photos the mock keeps, in memory, and the upload rules both of its paths share: the Camera
 * app's on /ui (photos.begin, put, finish) and the phone's on /remote (ControlPhotoBegin, Put,
 * Finish). glass-host's core applies the same rules, with the same words (Uploads.kt).
 */

/** Why an upload step is refused: the reason ControlPhotoRefused names, and what it says. */
export class UploadRefusal extends Error {
  readonly reason: 'invalid' | 'busy' | 'storage'
  constructor(reason: 'invalid' | 'busy' | 'storage', message: string) {
    super(message)
    this.reason = reason
  }
}

/** An upload open on one socket: what it opened with, and its two JPEGs as far as they came. */
export interface OpenUpload {
  start: UploadStart
  bytes: Record<PhotoPart, Uint8Array>
  received: Record<PhotoPart, number>
}

/** Opens an upload on a socket that has `open` open already, or none. */
export function beginUpload(open: OpenUpload | null, start: UploadStart): OpenUpload {
  if (open !== null) {
    throw new UploadRefusal('busy', 'another upload is open on this socket: finish it first')
  }
  return {
    start,
    bytes: { full: new Uint8Array(start.bytes), thumbnail: new Uint8Array(start.thumbnailBytes) },
    received: { full: 0, thumbnail: 0 },
  }
}

const NOT_BASE64 = 'a piece is not whole, canonical base64'

/** The refusal for a piece or an end whose upload is not the one open. */
export const notOpen = (upload: string) =>
  new UploadRefusal('invalid', `no upload ${upload} is open on this socket`)

/** Adds a piece to the open upload, which must be the piece's own. */
export function putPiece(open: OpenUpload, piece: UploadPart): void {
  const { part, offset, data } = piece
  // Only whole, canonical base64, as the contract's writers send it: then both hosts read a piece
  // alike, whatever padding or spare bits their decoders forgive.
  let bytes: Uint8Array
  try {
    bytes = fromBase64(data)
  } catch {
    throw new UploadRefusal('invalid', NOT_BASE64)
  }
  if (toBase64(bytes) !== data) throw new UploadRefusal('invalid', NOT_BASE64)
  const received = open.received[part]
  if (offset !== received) {
    throw new UploadRefusal(
      'invalid',
      `the ${part} piece at ${offset} does not start where the last ended, at ${received}`,
    )
  }
  const target = open.bytes[part]
  if (offset + bytes.length > target.length) {
    throw new UploadRefusal(
      'invalid',
      `the ${part} piece at ${offset} runs past the ${target.length} bytes the upload opened with`,
    )
  }
  target.set(bytes, offset)
  open.received[part] = offset + bytes.length
}

/** A JPEG starts with its SOI marker and the next marker's first byte: FF D8 FF. */
const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

/** Checks the open upload is whole, both its parts JPEGs, before its photo is kept. */
export function finishUpload(open: OpenUpload): void {
  for (const part of ['full', 'thumbnail'] as const) {
    const size = open.bytes[part].length
    if (open.received[part] !== size) {
      throw new UploadRefusal(
        'invalid',
        `the upload is not whole: the ${part} has ${open.received[part]} of ${size} bytes`,
      )
    }
    if (!isJpeg(open.bytes[part])) throw new UploadRefusal('invalid', `the ${part} is not a JPEG`)
  }
}

interface Kept {
  photo: Photo
  bytes: Record<PhotoPart, Uint8Array>
  /** The order photos were kept in, for photos taken at the same second. */
  order: number
}

/** The photos the mock keeps, in memory: ids 1, 2, 3 and on, as glass-host's dev host gives them. */
export function createPhotoStore() {
  const kept = new Map<string, Kept>()
  let count = 0
  return {
    /** Keeps a whole upload's photo; refuses with storage once the mirror holds its most. */
    keep(open: OpenUpload, source: Photo['source']): Photo {
      if (kept.size >= PHOTO_LIMITS.photos) {
        throw new UploadRefusal(
          'storage',
          `the mirror keeps at most ${PHOTO_LIMITS.photos.toLocaleString('en-US')} photos`,
        )
      }
      count += 1
      const { start } = open
      const photo: Photo = {
        id: String(count),
        taken: start.taken,
        source,
        width: start.width,
        height: start.height,
      }
      kept.set(photo.id, { photo, bytes: open.bytes, order: count })
      return photo
    },
    /** Every photo, newest first: by when each was taken, then the one kept last. */
    list(): Photo[] {
      return (
        [...kept.values()]
          // Timestamps compare as plain text, as glass-host's do: the same format orders by time.
          .sort((a, b) =>
            a.photo.taken === b.photo.taken
              ? b.order - a.order
              : a.photo.taken < b.photo.taken
                ? 1
                : -1,
          )
          .map((k) => k.photo)
      )
    },
    /** One of a photo's JPEGs, and the photo; undefined for an id the mirror does not have. */
    read(id: string, part: PhotoPart) {
      const found = kept.get(id)
      return found && { photo: found.photo, bytes: found.bytes[part] }
    },
  }
}
