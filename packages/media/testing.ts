import { readFileSync } from 'node:fs'
import { type Photo, timestamp } from '@studio/bridge'

const file = (name: string) =>
  new Uint8Array(readFileSync(new URL(`./test/fixtures/photos/${name}`, import.meta.url)))

/** A sample photo: what the mirror says of it, its thumbnail, and its full JPEG if the sample has one. */
export interface SamplePhoto {
  photo: Photo
  thumbnail: Uint8Array
  full: Uint8Array | null
}

/**
 * Eighteen sample photos, for tests that must show no one's photos: the Photos board's colour
 * studies, as JPEGs Firefox encoded (tooling/visual-regression/scripts/sample-photos.ts), newest
 * first, taken a minute apart back from 9:41 AM in Cupertino on Tuesday, December 8, 2026. Only
 * the first has its full picture, 1080 by 1440 pixels.
 */
export const SAMPLE_PHOTOS: readonly SamplePhoto[] = Array.from({ length: 18 }, (_, i) => ({
  photo: {
    id: String(i + 1),
    taken: timestamp(new Date(Date.UTC(2026, 11, 8, 17, 41 - i))),
    source: 'phone',
    width: 1080,
    height: 1440,
  },
  thumbnail: file(`study-${String(i + 1).padStart(2, '0')}.jpg`),
  full: i === 0 ? file('study-01-full.jpg') : null,
}))
