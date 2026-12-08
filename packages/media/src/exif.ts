import { timestamp } from '@studio/bridge'

/** The EXIF tags read: where the Exif IFD is, and when the photo was taken, with its offset. */
const EXIF_IFD = 0x8769
const DATE_TIME_ORIGINAL = 0x9003
const DATE_TIME_DIGITIZED = 0x9004
const OFFSET_TIME_ORIGINAL = 0x9011
const OFFSET_TIME_DIGITIZED = 0x9012
const ASCII = 2

/**
 * When a JPEG's photo was taken, from its EXIF data (DateTimeOriginal, else DateTimeDigitized), as
 * the contract's Timestamp. Read in the offset the camera wrote beside it (OffsetTimeOriginal, as
 * an iPhone writes it); with none, in this device's own time zone, where the phone that sends it
 * most likely took it. null when there is no date, or the data does not hold together.
 */
export function takenAt(jpeg: Uint8Array): string | null {
  const view = new DataView(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength)
  if (jpeg.length < 4 || view.getUint16(0) !== 0xffd8) return null
  let at = 2
  while (at + 4 <= jpeg.length) {
    if (jpeg[at] !== 0xff) return null
    const marker = jpeg[at + 1]
    // A marker may be preceded by fill bytes, FF.
    if (marker === 0xff) {
      at += 1
      continue
    }
    // The picture data, or its end: no EXIF comes after the segments before it.
    if (marker === 0xda || marker === 0xd9) return null
    const length = view.getUint16(at + 2)
    if (length < 2 || at + 2 + length > jpeg.length) return null
    if (marker === 0xe1 && isExifHeader(jpeg, at + 4) && length >= 8) {
      return readTiff(view, at + 10, length - 8)
    }
    at += 2 + length
  }
  return null
}

/** An APP1 segment's header is "Exif" and two NULs. */
const isExifHeader = (jpeg: Uint8Array, at: number) =>
  [0x45, 0x78, 0x69, 0x66, 0, 0].every((byte, i) => jpeg[at + i] === byte)

/** The date in a TIFF block of `size` bytes at `tiff`: EXIF's container. */
function readTiff(view: DataView, tiff: number, size: number): string | null {
  if (size < 8) return null
  const order = view.getUint16(tiff)
  if (order !== 0x4949 && order !== 0x4d4d) return null
  const little = order === 0x4949
  const inside = (offset: number, bytes: number) => offset >= 0 && offset + bytes <= size
  const u16 = (offset: number) => (inside(offset, 2) ? view.getUint16(tiff + offset, little) : null)
  const u32 = (offset: number) => (inside(offset, 4) ? view.getUint32(tiff + offset, little) : null)
  if (u16(2) !== 42) return null
  /** The entry for `tag` in the IFD at `ifd`: its type, count and value or offset field. */
  const entry = (ifd: number, tag: number) => {
    const count = u16(ifd)
    if (count === null) return null
    for (let i = 0; i < count; i++) {
      const at = ifd + 2 + i * 12
      const type = u16(at + 2)
      const values = u32(at + 4)
      if (type === null || values === null) return null
      if (u16(at) === tag) return { type, values, field: at + 8 }
    }
    return null
  }
  /** An ASCII value, without its NUL. */
  const ascii = (ifd: number, tag: number) => {
    const found = entry(ifd, tag)
    if (found === null || found.type !== ASCII || found.values === 0) return null
    const start = found.values <= 4 ? found.field : u32(found.field)
    if (start === null || !inside(start, found.values)) return null
    let text = ''
    for (let i = 0; i < found.values; i++) {
      const code = view.getUint8(tiff + start + i)
      if (code === 0) break
      text += String.fromCharCode(code)
    }
    return text
  }
  const ifd0 = u32(4)
  const pointer = ifd0 === null ? null : entry(ifd0, EXIF_IFD)
  const exif = pointer === null ? null : u32(pointer.field)
  if (exif === null) return null
  const original = ascii(exif, DATE_TIME_ORIGINAL)
  const date = original ?? ascii(exif, DATE_TIME_DIGITIZED)
  const offset = ascii(exif, original === null ? OFFSET_TIME_DIGITIZED : OFFSET_TIME_ORIGINAL)
  return date === null ? null : toTimestamp(date, offset)
}

/** EXIF's "2026:12:08 09:41:00" and "-08:00" as a Timestamp; null for a date that is no date. */
function toTimestamp(date: string, offset: string | null): string | null {
  const parts = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(date)
  if (parts === null) return null
  const [year, month, day, hour, minute, second] = parts.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  // A camera that does not know the date writes zeros.
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null
  if (hour > 23 || minute > 59 || second > 59) return null
  const zone = offset === null ? null : /^([+-])(\d{2}):(\d{2})$/.exec(offset)
  const at =
    zone === null
      ? new Date(year, month - 1, day, hour, minute, second).getTime()
      : Date.UTC(year, month - 1, day, hour, minute, second) -
        (zone[1] === '-' ? -1 : 1) * (Number(zone[2]) * 60 + Number(zone[3])) * 60_000
  return Number.isFinite(at) ? timestamp(new Date(at)) : null
}
