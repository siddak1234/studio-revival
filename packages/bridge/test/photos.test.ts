import { describe, expect, it } from 'vitest'
import {
  checkPhoto,
  fromBase64,
  type NewPhoto,
  PHOTO_LIMITS,
  timestamp,
  toBase64,
  uploadPieces,
} from '../src/photos.ts'

/** `n` bytes that differ from one another, so a misplaced piece shows. */
const bytes = (n: number, seed = 7) =>
  Uint8Array.from({ length: n }, (_, i) => (i * seed + 3) % 256)

const photo = (full: number, thumbnail: number): NewPhoto => ({
  full: bytes(full),
  thumbnail: bytes(thumbnail, 11),
  width: 4032,
  height: 3024,
  taken: '2026-12-08T17:41:00Z',
})

describe('base64', () => {
  it('round-trips bytes of every value, a photo-sized run included', () => {
    for (const data of [
      new Uint8Array(0),
      bytes(1),
      bytes(2),
      bytes(3),
      bytes(256),
      bytes(300_001),
    ]) {
      expect(fromBase64(toBase64(data))).toEqual(data)
    }
    expect(toBase64(Uint8Array.from([0xff, 0xd8, 0xff]))).toBe('/9j/')
  })
})

describe('uploadPieces', () => {
  it('sends the thumbnail, then the full picture, each in pieces that end where the next starts', () => {
    const sent = photo(30_000, 12_289)
    const pieces = uploadPieces(sent)
    expect(pieces.map(({ part, offset }) => `${part}@${offset}`)).toEqual([
      'thumbnail@0',
      'thumbnail@12288',
      'full@0',
      'full@12288',
      'full@24576',
    ])
    for (const { data } of pieces) {
      expect(data.length).toBeLessThanOrEqual(PHOTO_LIMITS.piece)
      expect(data.length % 4).toBe(0)
    }
    const whole = (part: 'full' | 'thumbnail') => {
      const chunks = pieces.filter((p) => p.part === part).map((p) => fromBase64(p.data))
      const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0))
      let at = 0
      for (const c of chunks) {
        out.set(c, at)
        at += c.length
      }
      return out
    }
    expect(whole('full')).toEqual(sent.full)
    expect(whole('thumbnail')).toEqual(sent.thumbnail)
    // A full piece is PHOTO_LIMITS.piece characters exactly.
    expect(pieces[2]?.data.length).toBe(PHOTO_LIMITS.piece)
  })
})

describe('timestamp', () => {
  it('writes an instant in UTC to the second, as the contract does', () => {
    expect(timestamp(new Date('2026-12-08T17:41:05.987Z'))).toBe('2026-12-08T17:41:05Z')
  })
})

describe('checkPhoto', () => {
  it('passes a photo within the limits, and refuses one past them before any is sent', () => {
    expect(() => checkPhoto(photo(PHOTO_LIMITS.bytes, PHOTO_LIMITS.thumbnailBytes))).not.toThrow()
    expect(() => checkPhoto(photo(PHOTO_LIMITS.bytes + 1, 10))).toThrow(RangeError)
    expect(() => checkPhoto(photo(10, PHOTO_LIMITS.thumbnailBytes + 1))).toThrow(RangeError)
    expect(() => checkPhoto(photo(0, 10))).toThrow(RangeError)
    expect(() => checkPhoto({ ...photo(10, 10), width: 0 })).toThrow(RangeError)
    expect(() => checkPhoto({ ...photo(10, 10), height: 16_385 })).toThrow(RangeError)
  })
})
