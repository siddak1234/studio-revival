import { describe, expect, it } from 'vitest'
import { readLink } from '../src/link.ts'

describe('the remote reads the mirror and the pairing token from its own address', () => {
  it('reads a ws: address and a token', () => {
    expect(readLink('?mirror=ws://192.168.1.20:8765/remote&token=abc')).toEqual({
      mirror: 'ws://192.168.1.20:8765/remote',
      token: 'abc',
    })
  })

  it('decodes percent-encoded values and takes wss: too', () => {
    expect(readLink('?token=a%20b%2Bc&mirror=wss%3A%2F%2Fmirror.local%2Fremote')).toEqual({
      mirror: 'wss://mirror.local/remote',
      token: 'a b+c',
    })
  })

  it('takes a token of 256 characters, counted in code points as the schema counts them', () => {
    const ascii = 'a'.repeat(256)
    expect(readLink(`?mirror=ws://m/remote&token=${ascii}`)?.token).toBe(ascii)
    const astral = '\u{1F512}'.repeat(256)
    expect(astral.length).toBe(512)
    expect(readLink(`?mirror=ws://m/remote&token=${encodeURIComponent(astral)}`)?.token).toBe(
      astral,
    )
  })

  it.each([
    ['', 'nothing'],
    ['?token=abc', 'no mirror'],
    ['?mirror=ws://m/remote', 'no token'],
    ['?mirror=ws://m/remote&token=', 'an empty token'],
    [`?mirror=ws://m/remote&token=${'a'.repeat(257)}`, 'a token longer than 256 characters'],
    ['?mirror=http://m/remote&token=abc', 'an http: address'],
    ['?mirror=https://m/remote&token=abc', 'an https: address'],
    ['?mirror=m/remote&token=abc', 'an address with no scheme'],
    ['?mirror=ws://&token=abc', 'an address with no host'],
  ])('returns null for %j (%s)', (search) => {
    expect(readLink(search)).toBeNull()
  })
})
