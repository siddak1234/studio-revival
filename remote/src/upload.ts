import { type NewPhoto, timestamp } from '@studio/bridge'
import { encodePhoto, takenAt, withImage } from '@studio/media'

/** How much of a file is read for its EXIF date: EXIF sits in the JPEG's first segments. */
const EXIF_BYTES = 131_072

/**
 * A photo from the phone's library, as the mirror keeps it: turned upright and re-encoded here, at
 * most 2,560 pixels a side, which also leaves behind the original's metadata, its place among it;
 * dated when it was taken (its EXIF data), else when the file was last changed.
 */
export async function preparePhoto(file: File): Promise<NewPhoto> {
  const head = new Uint8Array(await file.slice(0, EXIF_BYTES).arrayBuffer())
  const taken = takenAt(head) ?? timestamp(new Date(file.lastModified || Date.now()))
  const encoded = await withImage(file, (image) =>
    encodePhoto(image, image.naturalWidth, image.naturalHeight),
  )
  return { ...encoded, taken }
}

/** How a batch of uploads stands: how many there are, and how many are kept or failed so far. */
export interface Progress {
  total: number
  kept: number
  failed: number
}

/** What the line under Upload Photos says of `progress`; null before any upload. */
export function uploadStatus(progress: Progress | null): string | null {
  if (progress === null) return null
  const { total, kept, failed } = progress
  if (kept + failed < total) return `Sending ${kept + failed + 1} of ${total}…`
  if (failed === 0)
    return total === 1 ? 'The photo is on the mirror.' : `All ${total} photos are on the mirror.`
  if (kept === 0)
    return total === 1
      ? 'The photo could not be sent.'
      : `None of the ${total} photos could be sent.`
  return `${kept} of ${total} photos are on the mirror; ${failed} could not be sent.`
}
