import type { CalendarMonth, DayEvent } from '@studio/data'
import { AppWindow, color, Icon, Ornament, Pill, pt, type } from '@studio/ui'
import { columns, hoursShown, SHORTEST, type Timed } from './day.ts'

export const calendarTabs = ['Month', 'Day'] as const
export type CalendarTab = (typeof calendarTabs)[number]

const tabs = [
  { label: 'Month', icon: 'month' },
  { label: 'Day', icon: 'day' },
] as const

const padding = pt(20)

/**
 * Every event's colours: a feed is one calendar, and Apple's Calendar colours an event by its
 * calendar. The text in full, and the fill over dark grey, opaque so that the day view's hour
 * lines do not show through an event.
 */
const tint = {
  text: color.blue,
  fill: `color-mix(in srgb, ${color.blue} 28%, #1c1c1e)`,
}

/** The weeks' height together, as the board's five weeks of December 2026 take it. */
const WEEKS_HEIGHT = pt(89) * 5

/** The hour lines' span in the day view, as the board's twelve hours take it. */
const HOURS_HEIGHT = pt(44) * 12

/**
 * The height the status takes, room for two lines and the space under them, and the all-day row's:
 * each taken from the weeks or the hours, so that the window holds them.
 */
const STATUS_HEIGHT = pt(44)
const ALL_DAY_HEIGHT = pt(38)

/** How many of a day's all-day events its row shows; a "+" says how many more there are. */
const ALL_DAY_SHOWN = 3

/**
 * The Calendar app's window: the iPhone app's month or day, in dark mode. `status` says why no
 * events show: no calendar link yet, or a calendar that could not be loaded.
 */
export function Calendar({
  tab,
  month,
  status = null,
}: {
  tab: CalendarTab
  month: CalendarMonth
  status?: string | null
}) {
  return (
    <AppWindow label="Calendar" ornament={<Ornament items={tabs} active={tab} />}>
      <div style={{ padding: `${pt(16)}px ${padding}px`, height: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Pill label={`Back to ${month.year}`}>
            <Icon name="chevronLeft" size={pt(20)} />
            {month.year}
          </Pill>
          <Pill>
            <Icon name="search" size={pt(22)} />
            <Icon name="plus" size={pt(22)} />
          </Pill>
        </div>
        {tab === 'Month' ? (
          <Month month={month} status={status} />
        ) : (
          <Day month={month} status={status} />
        )}
      </div>
    </AppWindow>
  )
}

/** Why no events show, in up to two lines. */
function Status({ text }: { text: string | null }) {
  if (text === null) return null
  return (
    <p
      style={{
        ...type.footnote,
        color: color.secondaryLabel,
        margin: 0,
        height: STATUS_HEIGHT,
        overflow: 'hidden',
      }}
    >
      {text}
    </p>
  )
}

/**
 * A month's cells, whole weeks of them, Sunday first: each is a day of the month, or empty before
 * the 1st (which falls on `firstWeekday`, 0 for Sunday) and after the last day. A cell's place in
 * the month is its key.
 */
export function monthCells(firstWeekday: number, days: number) {
  return Array.from({ length: Math.ceil((firstWeekday + days) / 7) * 7 }, (_, place) => {
    const day = place - firstWeekday + 1
    return { place, day: day >= 1 && day <= days ? day : null }
  })
}

/** The week's days, Sunday first; the header shows each one's first letter. */
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

function Month({ month, status }: { month: CalendarMonth; status: string | null }) {
  // Each cell is a day of the month, or an empty cell before the 1st or after the last day,
  // keyed by its place in the month so that it keeps its identity.
  const cells = monthCells(month.firstWeekday, month.days)
  const weeks = Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  )
  // A month that reaches into a sixth week shares the five weeks' height, with room for one
  // event a day; a status takes its height from the weeks.
  const weekHeight = (WEEKS_HEIGHT - (status === null ? 0 : STATUS_HEIGHT)) / weeks.length
  const shown = weeks.length > 5 ? 1 : 2
  const todayColumn = (month.firstWeekday + month.today - 1) % 7
  return (
    <>
      <h1 style={{ ...type.largeTitle, margin: `${pt(12)}px 0 ${pt(8)}px` }}>{month.month}</h1>
      <Status text={status} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center' }}>
        {weekdays.map((name, column) => (
          <span
            key={name}
            style={{
              ...type.footnote,
              fontWeight: 600,
              color:
                column === todayColumn
                  ? color.red
                  : column === 0 || column === 6
                    ? color.secondaryLabel
                    : color.label,
            }}
          >
            {name[0]}
          </span>
        ))}
      </div>
      {weeks.map((week) => (
        <div
          key={week[0]?.place}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            height: weekHeight,
            borderTop: `1.5px solid ${color.separator}`,
          }}
        >
          {week.map((cell) => (
            <DayCell
              key={cell.place}
              day={cell.day}
              weekend={cell.place % 7 === 0 || cell.place % 7 === 6}
              today={cell.day === month.today}
              events={cell.day === null ? [] : (month.events[cell.day] ?? [])}
              shown={shown}
            />
          ))}
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: pt(14) }}>
        <Pill label="Today">Today</Pill>
        <Pill>
          <Icon name="month" size={pt(22)} />
          <Icon name="day" size={pt(22)} />
        </Pill>
      </div>
    </>
  )
}

function DayCell({
  day,
  weekend,
  today,
  events,
  shown,
}: {
  day: number | null
  weekend: boolean
  today: boolean
  events: readonly DayEvent[]
  /** How many events the cell has room for; a "+" says how many more there are. */
  shown: number
}) {
  if (day === null) return <div />
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: pt(3),
        paddingTop: pt(6),
        minWidth: 0,
      }}
    >
      <span
        style={{
          ...type.title3,
          fontWeight: 600,
          width: pt(34),
          height: pt(34),
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: today ? color.red : 'transparent',
          color: today || !weekend ? color.label : color.secondaryLabel,
        }}
      >
        {day}
      </span>
      {events.slice(0, shown).map((event, index) => (
        <span
          // A day's events keep their order, and two may share a title.
          // biome-ignore lint/suspicious/noArrayIndexKey: the place in the day is the identity.
          key={index}
          style={{
            ...type.caption2,
            fontWeight: 600,
            alignSelf: 'stretch',
            margin: `0 ${pt(1.5)}px`,
            padding: `${pt(1.5)}px ${pt(4)}px`,
            borderRadius: pt(5),
            background: tint.fill,
            color: tint.text,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'clip',
          }}
        >
          {event.title}
        </span>
      ))}
      {events.length > shown ? (
        <span style={{ ...type.caption2, color: color.secondaryLabel }}>
          +{events.length - shown}
        </span>
      ) : null}
    </div>
  )
}

const clock = (minutes: number) => {
  const hour = Math.floor(minutes / 60) % 24
  const shown = hour % 12 === 0 ? 12 : hour % 12
  const rest = minutes % 60
  return `${shown}${rest ? `:${String(rest).padStart(2, '0')}` : ''} ${hour < 12 ? 'AM' : 'PM'}`
}

const timed = (event: DayEvent): event is DayEvent & Timed =>
  event.start !== null && event.end !== null

/** The width the hour labels take, left of the events. */
const LABELS = pt(54)

function Day({ month, status }: { month: CalendarMonth; status: string | null }) {
  const events = month.events[month.today] ?? []
  const allDay = events.filter((event) => !timed(event))
  const inHours = events.filter(timed)
  const { first, last } = hoursShown(inHours)
  const span =
    HOURS_HEIGHT - (status === null ? 0 : STATUS_HEIGHT) - (allDay.length ? ALL_DAY_HEIGHT : 0)
  const hourHeight = span / (last - first)
  const top = (minutes: number) => ((minutes - first * 60) / 60) * hourHeight
  const placed = columns(inHours)
  return (
    <>
      <h1 style={{ ...type.largeTitle, margin: `${pt(12)}px 0 0` }}>{month.weekday}</h1>
      <div style={{ ...type.title3, color: color.secondaryLabel, marginBottom: pt(14) }}>
        {month.date}
      </div>
      <Status text={status} />
      {allDay.length ? <AllDay events={allDay} /> : null}
      <div style={{ position: 'relative', height: span + pt(10) }}>
        {Array.from({ length: last - first + 1 }, (_, index) => {
          const hour = first + index
          return (
            <div
              key={hour}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: index * hourHeight,
                display: 'flex',
                alignItems: 'center',
                gap: pt(8),
              }}
            >
              <span
                style={{
                  ...type.caption1,
                  width: pt(46),
                  color: color.secondaryLabel,
                  transform: `translateY(-${pt(1)}px)`,
                }}
              >
                {clock(hour * 60)}
              </span>
              <span style={{ flex: 1, borderTop: `1.5px solid ${color.separator}` }} />
            </div>
          )
        })}
        {inHours.map((event, index) => {
          const { column, of } = placed[index] ?? { column: 0, of: 1 }
          const end = Math.max(event.end, event.start + SHORTEST)
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: the place in the day is the identity.
              key={index}
              style={{
                position: 'absolute',
                // One event alone spans the hours; events that overlap share their width.
                ...(of === 1
                  ? { left: LABELS, right: 0 }
                  : {
                      left: `calc(${LABELS}px + (100% - ${LABELS}px) * ${column} / ${of})`,
                      width: `calc((100% - ${LABELS}px) / ${of} - ${pt(2)}px)`,
                    }),
                top: top(event.start) + 1,
                height: top(end) - top(event.start) - 2,
                borderRadius: pt(6),
                background: tint.fill,
                borderLeft: `${pt(4)}px solid ${tint.text}`,
                padding: `${pt(3)}px ${pt(8)}px`,
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              {/* An event under an hour has room for one line, as iOS sets it. */}
              {event.end - event.start < 60 ? (
                <div style={{ ...type.footnote, fontWeight: 600, color: tint.text }}>
                  {event.title} · {clock(event.start)}
                </div>
              ) : (
                <>
                  <div style={{ ...type.subhead, fontWeight: 600, color: tint.text }}>
                    {event.title}
                  </div>
                  <div style={{ ...type.footnote, color: tint.text }}>
                    {clock(event.start)} – {clock(event.end)}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

/** The day's all-day events, in a row above its hours, as iOS sets them. */
function AllDay({ events }: { events: readonly DayEvent[] }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: pt(6),
        height: ALL_DAY_HEIGHT - pt(8),
        marginBottom: pt(8),
        overflow: 'hidden',
      }}
    >
      <span style={{ ...type.caption1, width: LABELS - pt(6), color: color.secondaryLabel }}>
        all-day
      </span>
      {events.slice(0, ALL_DAY_SHOWN).map((event, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: the place in the day is the identity.
          key={index}
          style={{
            ...type.footnote,
            fontWeight: 600,
            padding: `${pt(3)}px ${pt(8)}px`,
            borderRadius: pt(6),
            background: tint.fill,
            color: tint.text,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'clip',
            minWidth: 0,
          }}
        >
          {event.title}
        </span>
      ))}
      {events.length > ALL_DAY_SHOWN ? (
        <span style={{ ...type.caption1, color: color.secondaryLabel, whiteSpace: 'nowrap' }}>
          +{events.length - ALL_DAY_SHOWN}
        </span>
      ) : null}
    </div>
  )
}
