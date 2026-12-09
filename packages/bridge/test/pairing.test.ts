import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pairingLink } from '../src/pairing.ts'

/** The links both hosts write, from one table: glass-host's PairingTest reads it too. */
const table = JSON.parse(
  readFileSync(new URL('./pairing-links.json', import.meta.url), 'utf8'),
) as Array<{ page: string; mirror: string; token: string; link: string }>

describe('pairingLink', () => {
  it.each(table)('writes $link', ({ page, mirror, token, link }) => {
    expect(pairingLink(page, mirror, token)).toBe(link)
  })

  it.each(table)(
    'gives the remote back the mirror and the token: $token',
    ({ mirror, token, link }) => {
      // As remote/src/link.ts reads them.
      const query = new URL(link).searchParams
      expect([query.get('mirror'), query.get('token')]).toEqual([mirror, token])
    },
  )
})
