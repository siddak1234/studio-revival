import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { sample } from '../src/sample.ts'
import { Weather } from '../src/Weather.tsx'

describe('Weather', () => {
  it('shows the place, now, each hour and each day', () => {
    const html = renderToStaticMarkup(<Weather sample={sample} />)
    for (const text of ['MY LOCATION', 'Cupertino', 'Partly Cloudy', 'Conditions']) {
      expect(html).toContain(text)
    }
    for (const day of sample.daily) expect(html).toContain(`>${day.day}<`)
    expect(html.match(/°/g)?.length).toBeGreaterThanOrEqual(
      1 + 2 + sample.hourly.length + sample.daily.length * 2,
    )
  })
})
