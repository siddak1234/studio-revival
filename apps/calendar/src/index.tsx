import type { AppProps } from '@studio/bridge'
import { useTabs } from '@studio/ui'
import { Calendar, calendarTabs } from './Calendar.tsx'
import { sample } from './sample.ts'

/** Calendar (owner, 2026-12-08): a month and a day, in a visionOS window; up and down change tab. */
export default function CalendarApp({ onInput }: AppProps) {
  const tab = useTabs(calendarTabs, onInput)
  return <Calendar tab={tab} sample={sample} />
}
