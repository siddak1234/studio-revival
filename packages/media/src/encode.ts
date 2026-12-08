import { type NewPhoto, PHOTO_LIMITS, toBase64 } from '@studio/bridge'

/** A JPEG as a URL an img can show: a data URL, which needs no revoking. */
export const jpegUrl = (jpeg: Uint8Array) => `data:image/jpeg;base64,${toBase64(jpeg)}`

/** The longest side the mirror keeps a picture at, in pixels; a larger one is scaled down. */
export const FULL_SIDE = 2560

/** The side of a photo's square thumbnail, for the library's grid, in pixels. */
export const THUMBNAIL_SIDE = 320

/** The JPEG qualities tried, best first, until a picture fits the contract's size. */
const QUALITIES = [0.9, 0.8, 0.7, 0.6, 0.5] as const

/**
 * A picture as the mirror keeps it, encoded here in the browser so that no host decodes images
 * (glass.schema.json, PhotoPart): a JPEG at most FULL_SIDE pixels on its longest side, and a
 * square thumbnail of its middle. `width` and `height` are the source's own size.
 */
export async function encodePhoto(
  source: CanvasImageSource,
  width: number,
  height: number,
): Promise<Omit<NewPhoto, 'taken'>> {
  if (!(width >= 1 && height >= 1)) throw new RangeError('the picture has no size')
  const scale = Math.min(1, FULL_SIDE / Math.max(width, height))
  const fullWidth = Math.max(1, Math.round(width * scale))
  const fullHeight = Math.max(1, Math.round(height * scale))
  const full = drawn(fullWidth, fullHeight, (context) =>
    context.drawImage(source, 0, 0, width, height, 0, 0, fullWidth, fullHeight),
  )
  const side = Math.min(width, height)
  const thumbnail = drawn(THUMBNAIL_SIDE, THUMBNAIL_SIDE, (context) =>
    context.drawImage(
      source,
      (width - side) / 2,
      (height - side) / 2,
      side,
      side,
      0,
      0,
      THUMBNAIL_SIDE,
      THUMBNAIL_SIDE,
    ),
  )
  return {
    full: await jpegWithin(full, PHOTO_LIMITS.bytes),
    thumbnail: await jpegWithin(thumbnail, PHOTO_LIMITS.thumbnailBytes),
    width: fullWidth,
    height: fullHeight,
  }
}

function drawn(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('this browser cannot draw the picture')
  draw(context)
  return canvas
}

/** The canvas as a JPEG of at most `limit` bytes, at the best quality that fits. */
async function jpegWithin(canvas: HTMLCanvasElement, limit: number): Promise<Uint8Array> {
  for (const quality of QUALITIES) {
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, 'image/jpeg', quality),
    )
    if (blob === null) throw new Error('this browser cannot encode the picture as a JPEG')
    if (blob.size <= limit) return new Uint8Array(await blob.arrayBuffer())
  }
  throw new RangeError('the picture does not fit the mirror even as a coarse JPEG')
}

/**
 * Runs `use` with an image file decoded by the browser, which turns it upright by its EXIF
 * orientation, as both iOS's WebKit and GeckoView draw images.
 */
export async function withImage<T>(
  file: Blob,
  use: (image: HTMLImageElement) => Promise<T>,
): Promise<T> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return await use(image)
  } finally {
    URL.revokeObjectURL(url)
  }
}
