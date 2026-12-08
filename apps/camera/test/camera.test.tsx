import { color } from '@studio/ui'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Camera, nextMode } from '../src/Camera.tsx'

describe('nextMode', () => {
  it('moves left to Video and right to Photo, and stays on anything else', () => {
    expect(nextMode('PHOTO', { action: 'left' })).toBe('VIDEO')
    expect(nextMode('VIDEO', { action: 'right' })).toBe('PHOTO')
    expect(nextMode('VIDEO', { action: 'select' })).toBe('VIDEO')
  })
})

describe('Camera', () => {
  it('marks the mode it is in, and its shutter takes a photo or records', () => {
    const photo = renderToStaticMarkup(<Camera mode="PHOTO" />)
    expect(photo).toContain(`color:${color.yellow}">PHOTO`)
    expect(photo).toContain('aria-label="Take a photo"')
    const video = renderToStaticMarkup(<Camera mode="VIDEO" />)
    expect(video).toContain(`color:${color.yellow}">VIDEO`)
    expect(video).toContain('aria-label="Record"')
  })
})
