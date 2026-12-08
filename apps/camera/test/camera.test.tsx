import { color } from '@studio/ui'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Camera, type CameraProps, nextMode } from '../src/Camera.tsx'

/** The camera at rest, before its picture comes. */
const starting: CameraProps = {
  mode: 'PHOTO',
  stream: null,
  problem: null,
  lastPhoto: null,
  flash: false,
  toast: null,
}

describe('nextMode', () => {
  it('moves left to Video and right to Photo, and stays on anything else', () => {
    expect(nextMode('PHOTO', { action: 'left' })).toBe('VIDEO')
    expect(nextMode('VIDEO', { action: 'right' })).toBe('PHOTO')
    expect(nextMode('VIDEO', { action: 'select' })).toBe('VIDEO')
  })
})

describe('Camera', () => {
  it('marks the mode it is in, and its shutter takes a photo or records', () => {
    const photo = renderToStaticMarkup(<Camera {...starting} />)
    expect(photo).toContain(`color:${color.yellow}">PHOTO`)
    expect(photo).toContain('aria-label="Take a photo"')
    const video = renderToStaticMarkup(<Camera {...starting} mode="VIDEO" />)
    expect(video).toContain(`color:${color.yellow}">VIDEO`)
    expect(video).toContain('aria-label="Record"')
  })

  it('shows the picture, mirrored, once the camera is on, and why there is none before', () => {
    expect(renderToStaticMarkup(<Camera {...starting} />)).not.toContain('<video')
    const off = renderToStaticMarkup(
      <Camera {...starting} problem="The camera is not available." />,
    )
    expect(off).toContain('The camera is not available.')
    const on = renderToStaticMarkup(<Camera {...starting} stream={{} as MediaStream} />)
    expect(on).toMatch(/<video[^>]*style="[^"]*transform:scaleX\(-1\)/)
  })

  it('shows the newest photo in the corner, a flash, and what the shutter did', () => {
    const html = renderToStaticMarkup(
      <Camera
        {...starting}
        lastPhoto="data:image/jpeg;base64,/9j/"
        flash
        toast="Saved to Photos"
      />,
    )
    expect(html).toMatch(/aria-label="Last photo"[^>]*><img src="data:image\/jpeg;base64,\/9j\/"/)
    expect(html).toContain('opacity:0.85')
    expect(html).toContain('role="status"')
    expect(html).toContain('Saved to Photos')
  })
})
