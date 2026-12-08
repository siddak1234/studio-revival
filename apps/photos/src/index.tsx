import type { AppProps } from '@studio/bridge'
import { useEffect, useState } from 'react'
import { Photos } from './Photos.tsx'
import { sample } from './sample.ts'

/**
 * Photos, opened from the home view's Gallery icon (owner, 2026-12-08): the library grid in a
 * visionOS window. Select opens the first photo and closes it again.
 */
export default function PhotosApp({ onInput }: AppProps) {
  const [viewing, setViewing] = useState(false)
  useEffect(
    () =>
      onInput((input) => {
        if (input.action === 'select') setViewing((open) => !open)
      }),
    [onInput],
  )
  return <Photos viewing={viewing} sample={sample} />
}
