import type { AppProps, CapabilityClient } from '@studio/bridge'
import {
  CalendarError,
  calendarMonth,
  type Calendar as Feed,
  locate,
  readCalendar,
  wallMinutes,
} from '@studio/data'
import { useTabs } from '@studio/ui'
import { useEffect, useMemo, useState } from 'react'
import { Calendar, calendarTabs } from './Calendar.tsx'

/** How often the calendar is fetched again while Calendar is open. */
const REFRESH_MS = 15 * 60 * 1000

type Loaded =
  | { state: 'loading' }
  | { state: 'unset' }
  | { state: 'invalid' }
  | { state: 'failed' }
  | { state: 'ready'; calendar: Feed }

/** What the window says while it shows no calendar. */
const status: Record<Exclude<Loaded['state'], 'ready'>, string | null> = {
  loading: null,
  unset: "Add your calendar's link on the phone remote: Studio Mirror, then Calendar Link.",
  invalid: 'Your calendar link gives no calendar. Check it on the phone remote.',
  failed: 'Your calendar could not be loaded. The mirror tries again every 15 minutes.',
}

/**
 * Calendar (owner, 2026-12-08): the owner's calendar, from the private link the phone remote sets,
 * as a month and a day in a visionOS window; up and down change tab. The host fetches the feed
 * (glass.schema.json, CalendarFeed); the month is today's on the clock of the mirror's place.
 */
export default function CalendarApp({ onInput, client }: AppProps) {
  const tab = useTabs(calendarTabs, onInput)
  const zone = usePlaceZone()
  const now = useMinute()
  const loaded = useCalendar(client)
  // The month changes only with the day: laid out again then, or when the calendar changes.
  const day = Math.floor(wallMinutes(new Date(now), zone) / 1440)
  const calendar = loaded.state === 'ready' ? loaded.calendar : null
  // biome-ignore lint/correctness/useExhaustiveDependencies: `day` stands for `now` here.
  const month = useMemo(() => calendarMonth(calendar, new Date(now), zone), [calendar, day, zone])
  return (
    <Calendar
      tab={tab}
      month={month}
      status={loaded.state === 'ready' ? null : status[loaded.state]}
    />
  )
}

/** The time, to the minute: it changes once a minute. */
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** The time zone of the mirror's place; without a place, the engine's own, as Clock keeps. */
function usePlaceZone(): string {
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  useEffect(() => {
    let open = true
    locate().then(
      (place) => {
        if (open) setZone(place.timeZone)
      },
      () => undefined,
    )
    return () => {
      open = false
    }
  }, [])
  return zone
}

/**
 * The calendar at the link the phone remote set, through the app's own connection: loaded when
 * the connection is up, every 15 minutes, and at once when the remote sets a new link. Only the
 * latest load is shown. A refresh that fails keeps the calendar shown; a new link's does not.
 */
function useCalendar(client: CapabilityClient | null): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' })
  useEffect(() => {
    if (client === null) return
    let live = true
    let latest = 0
    const load = async () => {
      const mine = ++latest
      const show = (next: Loaded | ((shown: Loaded) => Loaded)) => {
        if (live && mine === latest) setLoaded(next)
      }
      try {
        if ((await client.settings.get('calendarLink')) === null) {
          show({ state: 'unset' })
          return
        }
        show({ state: 'ready', calendar: readCalendar(await client.calendar.feed()) })
      } catch (error) {
        console.error('The calendar could not be loaded:', error)
        const failed: Loaded = { state: error instanceof CalendarError ? 'invalid' : 'failed' }
        show((shown) => (shown.state === 'ready' ? shown : failed))
      }
    }
    void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    const off = client.on('settings', (setting) => {
      if (setting.key !== 'calendarLink') return
      setLoaded({ state: 'loading' })
      void load()
    })
    return () => {
      live = false
      clearInterval(timer)
      off()
    }
  }, [client])
  return loaded
}
