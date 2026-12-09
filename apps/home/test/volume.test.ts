import { describe, expect, it } from 'vitest'
import { stepVolume, VOLUME_STEPS } from '../src/volume.ts'

describe('stepVolume', () => {
  it('moves one of iOS’s sixteen steps', () => {
    expect(VOLUME_STEPS).toBe(16)
    expect(stepVolume(0.5, 'volumeUp')).toBe(9 / 16)
    expect(stepVolume(0.5, 'volumeDown')).toBe(7 / 16)
  })

  it('starts from the nearest step for a level between steps', () => {
    // 0.2 is 3.2 steps: the nearest is 3, so up is 4 and down is 2.
    expect(stepVolume(0.2, 'volumeUp')).toBe(4 / 16)
    expect(stepVolume(0.2, 'volumeDown')).toBe(2 / 16)
  })

  it('stays within silent and full', () => {
    expect(stepVolume(1, 'volumeUp')).toBe(1)
    expect(stepVolume(0, 'volumeDown')).toBe(0)
    expect(stepVolume(1 / 32, 'volumeDown')).toBe(0)
  })
})
