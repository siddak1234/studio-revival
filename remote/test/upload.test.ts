import { describe, expect, it } from 'vitest'
import { uploadStatus } from '../src/upload.ts'

describe('the line under Upload Photos', () => {
  it('says nothing before any upload, and which photo is going while they go', () => {
    expect(uploadStatus(null)).toBeNull()
    expect(uploadStatus({ total: 5, kept: 0, failed: 0 })).toBe('Sending 1 of 5…')
    expect(uploadStatus({ total: 5, kept: 2, failed: 1 })).toBe('Sending 4 of 5…')
  })

  it('says how the batch ended', () => {
    expect(uploadStatus({ total: 1, kept: 1, failed: 0 })).toBe('The photo is on the mirror.')
    expect(uploadStatus({ total: 5, kept: 5, failed: 0 })).toBe('All 5 photos are on the mirror.')
    expect(uploadStatus({ total: 5, kept: 3, failed: 2 })).toBe(
      '3 of 5 photos are on the mirror; 2 could not be sent.',
    )
    expect(uploadStatus({ total: 1, kept: 0, failed: 1 })).toBe('The photo could not be sent.')
    expect(uploadStatus({ total: 4, kept: 0, failed: 4 })).toBe(
      'None of the 4 photos could be sent.',
    )
  })
})
