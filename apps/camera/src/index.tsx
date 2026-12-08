import type { AppProps } from '@studio/bridge'
import { useEffect, useState } from 'react'
import { Camera, type CameraMode, nextMode } from './Camera.tsx'

/**
 * Camera (owner, 2026-12-08): a plain photo and video camera on the mirror's one front camera, in
 * a visionOS window. Left and right move between Video and Photo; it opens in Photo.
 */
export default function CameraApp({ onInput }: AppProps) {
  const [mode, setMode] = useState<CameraMode>('PHOTO')
  useEffect(() => onInput((input) => setMode((mode) => nextMode(mode, input))), [onInput])
  return <Camera mode={mode} />
}
