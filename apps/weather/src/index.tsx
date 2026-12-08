import type { AppProps } from '@studio/bridge'
import { sample } from './sample.ts'
import { Weather } from './Weather.tsx'

/** Weather (owner, 2026-12-08): the iPhone app's layout in a visionOS window, on black. */
export default function WeatherApp(_props: AppProps) {
  return <Weather sample={sample} />
}
