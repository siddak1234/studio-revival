import type { Forecast } from '@studio/data'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Weather } from '../src/Weather.tsx'

const forecast: Forecast = {
  place: 'Cupertino',
  temperature: 58,
  condition: 'Sunny',
  icon: 'sun',
  high: 62,
  low: 43,
  hourly: [
    { label: 'Now', icon: 'sun', temperature: 58 },
    { label: '12PM', icon: 'sun', temperature: 60 },
  ],
  daily: [
    { label: 'Today', icon: 'sun', low: 43, high: 62 },
    { label: 'Wed', icon: 'moon', low: 44, high: 66 },
  ],
}

describe('Weather', () => {
  it('shows the place, now, each hour and each day of the forecast', () => {
    const html = renderToStaticMarkup(<Weather loaded={{ state: 'ready', forecast }} />)
    for (const text of [
      'MY LOCATION',
      'Cupertino',
      'Sunny',
      'H:62° L:43°',
      'Conditions',
      '>Wed<',
    ]) {
      expect(html).toContain(text)
    }
    expect(html).toContain('12<span style="font-size:0.75em">PM</span>')
  })

  it('says it is finding the weather, then why there is none', () => {
    expect(renderToStaticMarkup(<Weather loaded={{ state: 'loading' }} />)).toContain(
      'Finding the weather…',
    )
    const failed = renderToStaticMarkup(
      <Weather loaded={{ state: 'failed', reason: 'the weather service answered HTTP 503' }} />,
    )
    expect(failed).toContain('Weather is unavailable')
    expect(failed).toContain('HTTP 503')
  })
})
