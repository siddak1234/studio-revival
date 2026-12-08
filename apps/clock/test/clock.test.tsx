import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Clock } from '../src/Clock.tsx'
import { sample } from '../src/sample.ts'

describe('Clock', () => {
  it('shows the time, the date and the world clock on its Time tab', () => {
    const html = renderToStaticMarkup(<Clock tab="Time" sample={sample} />)
    for (const text of ['Clock', '9:41', 'Tuesday, December 8', 'World Clock', 'London']) {
      expect(html).toContain(text)
    }
    expect(html).toContain('aria-label="Time" aria-current="page"')
  })

  it('shows the wheel, the presets and the recents on its Timer tab', () => {
    const html = renderToStaticMarkup(<Clock tab="Timer" sample={sample} />)
    for (const text of ['Timer', 'hours', 'min', 'sec', 'Presets', 'Recents', '4:00', 'Tea']) {
      expect(html).toContain(text)
    }
    expect(html).toContain('aria-label="Timer" aria-current="page"')
  })
})
