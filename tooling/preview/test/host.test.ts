import { describe, expect, it } from 'vitest'
import { describeHost, hostAddresses } from '../src/host.ts'

const server = 'localhost:5174'
const mock = { ui: 'ws://localhost:5174/ui', remote: 'ws://localhost:5174/remote' }
const kotlin = { ui: 'ws://127.0.0.1:5176/ui', remote: 'ws://127.0.0.1:5177/remote' }

describe('the host the harness points its glass and dev remote at', () => {
  it('is its own mock host when its query names none', () => {
    expect(hostAddresses('', server)).toEqual(mock)
    expect(hostAddresses('?open=closet', server)).toEqual(mock)
  })

  it('is the host its query names, written plainly or percent-encoded', () => {
    expect(hostAddresses(`?ui=${kotlin.ui}&remote=${kotlin.remote}`, server)).toEqual(kotlin)
    expect(hostAddresses(`?${new URLSearchParams(kotlin)}`, server)).toEqual(kotlin)
  })

  it("reads each address on its own: one left out or empty is the mock host's", () => {
    expect(hostAddresses(`?ui=${kotlin.ui}`, server)).toEqual({
      ui: kotlin.ui,
      remote: mock.remote,
    })
    expect(hostAddresses(`?ui=&remote=${kotlin.remote}`, server)).toEqual({
      ui: mock.ui,
      remote: kotlin.remote,
    })
  })

  it('is described on the panel as before for the mock host, and by its addresses otherwise', () => {
    expect(describeHost(mock, server)).toBe('Mock host: /ui and /remote.')
    expect(describeHost(kotlin, server)).toBe(
      'Host: ws://127.0.0.1:5176/ui and ws://127.0.0.1:5177/remote.',
    )
    expect(describeHost({ ui: kotlin.ui, remote: mock.remote }, server)).toBe(
      'Host: ws://127.0.0.1:5176/ui and ws://localhost:5174/remote.',
    )
  })
})
