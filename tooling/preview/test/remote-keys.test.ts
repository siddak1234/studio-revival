import { describe, expect, it } from 'vitest'
import { inputForKey, remoteButtons } from '../src/remote-keys.ts'

describe('dev remote keys', () => {
  it("give each of the remote board's 12 controls one key", () => {
    expect(remoteButtons).toHaveLength(12)
    expect(new Set(remoteButtons.map((button) => button.key)).size).toBe(12)
    for (const button of remoteButtons) expect(inputForKey(button.key)).toEqual(button.input)
  })

  it("send the remote board's 12 inputs: the surface's arrows and Select, Back, Home, Play or pause, Voice, Open Closet and volume", () => {
    expect(remoteButtons.map((button) => button.input)).toEqual([
      { action: 'up' },
      { action: 'down' },
      { action: 'left' },
      { action: 'right' },
      { action: 'select' },
      { action: 'back' },
      { action: 'home' },
      { action: 'playPause' },
      { action: 'voice' },
      { action: 'openApp', app: 'closet' },
      { action: 'volumeDown' },
      { action: 'volumeUp' },
    ])
  })

  it('take letters in either case', () => {
    expect(inputForKey('H')).toEqual({ action: 'home' })
    expect(inputForKey('C')).toEqual({ action: 'openApp', app: 'closet' })
    expect(inputForKey('x')).toBeUndefined()
  })
})
