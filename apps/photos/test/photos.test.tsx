import type { Photo } from '@studio/bridge'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Photos, type PhotosView } from '../src/Photos.tsx'

const photo = (id: string): Photo => ({
  id,
  taken: '2026-12-08T17:41:00Z',
  source: 'phone',
  width: 1080,
  height: 1440,
})
const photos = ['3', '2', '1'].map(photo)
const library: Extract<PhotosView, { kind: 'library' }> = {
  kind: 'library',
  photos,
  thumbnails: new Map([
    ['3', 'data:image/jpeg;base64,/9j/3'],
    ['1', 'data:image/jpeg;base64,/9j/1'],
  ]),
  focus: null,
  first: 0,
  date: 'Dec 8, 2026',
  loaded: true,
}

describe('Photos', () => {
  it('shows each photo in the grid, its thumbnail once loaded, under the newest date', () => {
    const html = renderToStaticMarkup(<Photos view={library} />)
    expect(html.match(/data-photo="/g)).toHaveLength(3)
    expect(html).toContain('src="data:image/jpeg;base64,/9j/3"')
    expect(html).toContain('src="data:image/jpeg;base64,/9j/1"')
    expect(html.match(/<img /g)).toHaveLength(2)
    expect(html).toContain('>Library</h1>')
    expect(html).toContain('Dec 8, 2026')
    expect(html).not.toContain('outline:4px')
  })

  it('rings the focused photo inside its tile', () => {
    const html = renderToStaticMarkup(<Photos view={{ ...library, focus: 1 }} />)
    expect(html).toMatch(/data-photo="2" style="[^"]*outline:4px solid[^"]*outline-offset:-4px/)
  })

  it('says No Photos only once the list has come, empty', () => {
    const empty = { ...library, photos: [], date: null }
    expect(renderToStaticMarkup(<Photos view={{ ...empty, loaded: false }} />)).not.toContain(
      'No Photos',
    )
    const html = renderToStaticMarkup(<Photos view={empty} />)
    expect(html).toContain('No Photos')
    expect(html).toContain('Send photos from the phone remote, or take one with Camera.')
  })

  it('shows one photo with its day and time, Share focused, and what Share did', () => {
    const viewer: PhotosView = {
      kind: 'viewer',
      photo: photo('1'),
      url: 'data:image/jpeg;base64,/9j/1',
      day: 'Today',
      time: '9:41 AM',
      shareFocused: true,
      toast: 'Sent to your phone',
    }
    const html = renderToStaticMarkup(<Photos view={viewer} />)
    expect(html).toContain('>Today</div>')
    expect(html).toContain('>9:41 AM</div>')
    expect(html).toContain('src="data:image/jpeg;base64,/9j/1"')
    expect(html).toContain('role="status"')
    expect(html).toContain('Sent to your phone')
    expect(html).toMatch(/outline:4px solid[^"]*"><button[^>]*aria-label="Share"/)
    const plain = renderToStaticMarkup(
      <Photos view={{ ...viewer, url: null, shareFocused: false, toast: null }} />,
    )
    expect(plain).not.toContain('<img')
    expect(plain).not.toContain('role="status"')
  })
})
