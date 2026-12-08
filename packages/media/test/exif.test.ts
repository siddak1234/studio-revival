import { describe, expect, it } from 'vitest'
import { takenAt } from '../src/exif.ts'

/** A TIFF block whose IFD0 points to an Exif IFD holding `tags`, ASCII each, in byte order `order`. */
function tiff(order: 'II' | 'MM', tags: Array<[number, string]>): Uint8Array {
  const little = order === 'II'
  const exifAt = 8 + 2 + 12 + 4
  const exifSize = 2 + tags.length * 12 + 4
  const values = tags.map(([, text]) => [...text].map((c) => c.charCodeAt(0)).concat(0))
  const size = exifAt + exifSize + values.reduce((n, v) => n + v.length, 0)
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  bytes.set([order.charCodeAt(0), order.charCodeAt(1)])
  view.setUint16(2, 42, little)
  view.setUint32(4, 8, little)
  // IFD0: one entry, the Exif IFD's offset.
  view.setUint16(8, 1, little)
  view.setUint16(10, 0x8769, little)
  view.setUint16(12, 4, little)
  view.setUint32(14, 1, little)
  view.setUint32(18, exifAt, little)
  view.setUint16(exifAt, tags.length, little)
  let data = exifAt + exifSize
  tags.forEach(([tag], i) => {
    const at = exifAt + 2 + i * 12
    const value = values[i] ?? []
    view.setUint16(at, tag, little)
    view.setUint16(at + 2, 2, little)
    view.setUint32(at + 4, value.length, little)
    view.setUint32(at + 8, data, little)
    bytes.set(value, data)
    data += value.length
  })
  return bytes
}

/** A JPEG's segments: SOI, a JFIF APP0, an APP1 with `exif`, then the start of the picture data. */
function jpeg(exif: Uint8Array | null): Uint8Array {
  const segment = (marker: number, body: number[]) => [
    0xff,
    marker,
    (body.length + 2) >> 8,
    (body.length + 2) & 0xff,
    ...body,
  ]
  const jfif = segment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0])
  const app1 = exif === null ? [] : segment(0xe1, [0x45, 0x78, 0x69, 0x66, 0, 0, ...exif])
  return Uint8Array.from([0xff, 0xd8, ...jfif, ...app1, 0xff, 0xda, 0, 2])
}

describe('takenAt', () => {
  it('reads when a photo was taken in the offset the camera wrote, either byte order', () => {
    for (const order of ['II', 'MM'] as const) {
      const exif = tiff(order, [
        [0x9003, '2026:12:08 09:41:00'],
        [0x9011, '-08:00'],
      ])
      expect(takenAt(jpeg(exif)), order).toBe('2026-12-08T17:41:00Z')
    }
    const east = tiff('II', [
      [0x9003, '2026:12:08 23:15:30'],
      [0x9011, '+05:30'],
    ])
    expect(takenAt(jpeg(east))).toBe('2026-12-08T17:45:30Z')
  })

  it('falls back to when it was digitized, with that offset', () => {
    const exif = tiff('MM', [
      [0x9004, '2026:07:04 12:00:00'],
      [0x9012, '+00:00'],
    ])
    expect(takenAt(jpeg(exif))).toBe('2026-07-04T12:00:00Z')
  })

  it("reads a date with no offset in this device's own time zone", () => {
    const exif = tiff('II', [[0x9003, '2026:12:08 09:41:00']])
    expect(takenAt(jpeg(exif))).toBe(
      `${new Date(2026, 11, 8, 9, 41, 0).toISOString().slice(0, 19)}Z`,
    )
  })

  it('gives no time for a JPEG without one, or with data that does not hold together', () => {
    expect(takenAt(jpeg(null))).toBeNull()
    expect(takenAt(jpeg(tiff('II', [[0x9003, '0000:00:00 00:00:00']])))).toBeNull()
    expect(takenAt(jpeg(tiff('II', [[0x9003, 'yesterday']])))).toBeNull()
    expect(takenAt(Uint8Array.from([0x89, 0x50, 0x4e, 0x47]))).toBeNull()
    const whole = jpeg(tiff('II', [[0x9003, '2026:12:08 09:41:00']]))
    for (let cut = 0; cut < whole.length - 4; cut++) {
      expect(() => takenAt(whole.subarray(0, cut))).not.toThrow()
    }
    // An Exif IFD pointer past the block's end.
    const broken = tiff('II', [[0x9003, '2026:12:08 09:41:00']])
    new DataView(broken.buffer).setUint32(18, 60_000, true)
    expect(takenAt(jpeg(broken))).toBeNull()
  })
})
