import { renderToStaticMarkup } from 'react-dom/server'
import { encode } from 'uqr'
import { describe, expect, it } from 'vitest'
import { PairingCard, qrPath } from '../src/PairingCard.tsx'
import { VolumeHud } from '../src/VolumeHud.tsx'

const LINK = 'http://192.168.1.20:7070/?mirror=ws%3A%2F%2F192.168.1.20%3A7071%2Fremote&token=x'

describe('PairingCard', () => {
  it('draws the link as a QR code inside the quiet zone the standard asks for', () => {
    const { size, path } = qrPath(LINK)
    const { data } = encode(LINK, { ecc: 'M', border: 4 })
    expect(size).toBe(data.length)
    // Every dark module is drawn, and none in the four-module border.
    const dark = data.flatMap((row, y) =>
      row.flatMap((on, x): Array<[number, number]> => (on ? [[x, y]] : [])),
    )
    expect(path.match(/M/g)?.length).toBe(dark.length)
    for (const [x, y] of dark) {
      expect(Math.min(x, y, size - 1 - x, size - 1 - y)).toBeGreaterThanOrEqual(4)
    }
    // A finder pattern's dark corner at each of the three corners the standard puts them in.
    expect([data[4]?.[4], data[4]?.[size - 5], data[size - 5]?.[4]]).toEqual([true, true, true])
  })

  it('says what to do with it, as a dialog over the board', () => {
    const html = renderToStaticMarkup(<PairingCard link={LINK} />)
    expect(html).toContain('role="dialog" aria-label="Connect your phone"')
    expect(html).toContain('Connect Your Phone')
    expect(html).toContain('Scan this code with your phone’s camera to open the remote.')
    expect(html).toContain('same Wi-Fi network')
    expect(html).toContain(`viewBox="0 0 ${qrPath(LINK).size} ${qrPath(LINK).size}"`)
  })
})

describe('VolumeHud', () => {
  it('shows how full the level is, and says it', () => {
    const html = renderToStaticMarkup(<VolumeHud level={0.5625} />)
    expect(html).toContain('aria-label="Volume 56%"')
    expect(html).toContain('width:56.25%')
  })
})
