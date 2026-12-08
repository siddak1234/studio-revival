import type { AppProps } from '@studio/bridge'
import { useTabs } from '@studio/ui'
import { Clock, clockTabs } from './Clock.tsx'
import { sample } from './sample.ts'

/** Clock: the time and a timer (owner, 2026-12-08), in a visionOS window; up and down change tab. */
export default function ClockApp({ onInput }: AppProps) {
  const tab = useTabs(clockTabs, onInput)
  return <Clock tab={tab} sample={sample} />
}
