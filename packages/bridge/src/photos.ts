import type { UploadPart } from './generated/glass.ts'

/** The contract's limits on photos (glass.schema.json: UploadStart, UploadPart, PhotoList). */
export const PHOTO_LIMITS = {
  /** The full picture's JPEG, in bytes. */
  bytes: 6_291_456,
  /** The thumbnail's JPEG, in bytes. */
  thumbnailBytes: 131_072,
  /** One piece of an upload, in base64 characters. */
  piece: 16_384,
  /** How many photos the mirror keeps. */
  photos: 10_000,
} as const

/**
 * A photo to send to the mirror: its two JPEGs, both made by the sender, so that no host decodes
 * images (glass.schema.json, PhotoPart).
 */
export interface NewPhoto {
  /** The full picture: a JPEG of up to PHOTO_LIMITS.bytes. */
  full: Uint8Array
  /** The square thumbnail for the library's grid: a JPEG of up to PHOTO_LIMITS.thumbnailBytes. */
  thumbnail: Uint8Array
  /** The full picture's size, in pixels. */
  width: number
  height: number
  /** When it was taken (timestamp()). */
  taken: string
}

/** `at` as the contract's Timestamp: UTC, to the second. */
export function timestamp(at: Date): string {
  return `${at.toISOString().slice(0, 19)}Z`
}

/** Bytes as base64, built in slices so that a large photo stays within an engine's argument limit. */
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

/** base64 as bytes; throws on text that is not base64. */
export function fromBase64(text: string): Uint8Array {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** The bytes in one piece: as many as PHOTO_LIMITS.piece base64 characters carry. */
const PIECE_BYTES = (PHOTO_LIMITS.piece / 4) * 3

/** An upload's pieces, less its upload id: the thumbnail's, then the full picture's, in order. */
export function uploadPieces(photo: Pick<NewPhoto, 'full' | 'thumbnail'>) {
  const pieces: Array<Omit<UploadPart, 'upload'>> = []
  const parts = [
    ['thumbnail', photo.thumbnail],
    ['full', photo.full],
  ] as const
  for (const [part, bytes] of parts) {
    for (let offset = 0; offset < bytes.length; offset += PIECE_BYTES) {
      pieces.push({ part, offset, data: toBase64(bytes.subarray(offset, offset + PIECE_BYTES)) })
    }
  }
  return pieces
}

/** Throws a RangeError for a photo the mirror would refuse for its sizes, before any of it is sent. */
export function checkPhoto(photo: NewPhoto): void {
  const within = (value: number, max: number) =>
    Number.isInteger(value) && value >= 1 && value <= max
  if (!within(photo.full.length, PHOTO_LIMITS.bytes)) {
    throw new RangeError(
      `a photo is 1 byte to ${PHOTO_LIMITS.bytes} bytes; this is ${photo.full.length}`,
    )
  }
  if (!within(photo.thumbnail.length, PHOTO_LIMITS.thumbnailBytes)) {
    throw new RangeError(
      `a thumbnail is 1 byte to ${PHOTO_LIMITS.thumbnailBytes} bytes; this is ${photo.thumbnail.length}`,
    )
  }
  if (!within(photo.width, 16_384) || !within(photo.height, 16_384)) {
    throw new RangeError(
      `a photo is 1 to 16384 pixels a side; this is ${photo.width}x${photo.height}`,
    )
  }
}
