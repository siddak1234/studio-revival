/**
 * What the Photos board shows until the app reads the photos stored on the mirror (owner's
 * decisions, 2026-12-08): eighteen colour studies standing in for photos, none of them Apple's.
 */
export const sample = {
  date: 'Dec 8, 2026',
  viewing: { day: 'Today', time: '9:41 AM' },
  photos: [
    ['#7fb6e8', '#2f5d8c'],
    ['#f2c57c', '#c9733f'],
    ['#9cc59a', '#3f6b4a'],
    ['#e8a0a8', '#8a3d5c'],
    ['#b8c4d9', '#4f5d7a'],
    ['#f5dcae', '#b7884f'],
    ['#6fa8a2', '#24504f'],
    ['#d9b3e6', '#6a4b8c'],
    ['#f0b38a', '#a34e3a'],
    ['#a9d4f0', '#3e7fae'],
    ['#c8d8a4', '#66804a'],
    ['#f2d3c4', '#b06b56'],
    ['#8fb4c9', '#30566e'],
    ['#e6c98f', '#8e6b2f'],
    ['#b5a8d9', '#4e4385'],
    ['#9fd1bd', '#2f6e5a'],
    ['#f4b9c3', '#a14866'],
    ['#c4ccd6', '#59616e'],
  ] as const,
} as const

export type PhotosSample = typeof sample
