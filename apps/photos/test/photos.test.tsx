import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Photos } from '../src/Photos.tsx'
import { sample } from '../src/sample.ts'

describe('Photos', () => {
  it('shows the library: its title, every photo and the view switch', () => {
    const html = renderToStaticMarkup(<Photos viewing={false} sample={sample} />)
    for (const text of ['Library', sample.date, 'Years', 'Months', 'All'])
      expect(html).toContain(text)
    expect(html.match(/radial-gradient/g)).toHaveLength(sample.photos.length)
  })

  it('shows one photo when viewing', () => {
    const html = renderToStaticMarkup(<Photos viewing sample={sample} />)
    expect(html).toContain('Today')
    expect(html.match(/radial-gradient/g)).toHaveLength(1)
  })
})
