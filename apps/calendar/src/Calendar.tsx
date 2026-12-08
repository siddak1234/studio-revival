import { AppWindow, color, Icon, Ornament, Pill, pt, type } from '@studio/ui'
import type { CalendarSample, Tint } from './sample.ts'

export const calendarTabs = ['Month', 'Day'] as const
export type CalendarTab = (typeof calendarTabs)[number]

const tabs = [
  { label: 'Month', icon: 'month' },
  { label: 'Day', icon: 'day' },
] as const

const padding = pt(20)

/**
 * An event's colours: in full for the text, and over dark grey for the fill, which is opaque so
 * that the day view's hour lines do not show through an event.
 */
const tinted = (tint: Tint) => ({
  text: color[tint],
  fill: `color-mix(in srgb, ${color[tint]} 28%, #1c1c1e)`,
})

/** The Calendar app's window: the iPhone app's month or day, in dark mode. */
export function Calendar({ tab, sample }: { tab: CalendarTab; sample: CalendarSample }) {
  return (
    <AppWindow label="Calendar" ornament={<Ornament items={tabs} active={tab} />}>
      <div style={{ padding: `${pt(16)}px ${padding}px`, height: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Pill label={`Back to ${sample.year}`}>
            <Icon name="chevronLeft" size={pt(20)} />
            {sample.year}
          </Pill>
          <Pill>
            <Icon name="search" size={pt(22)} />
            <Icon name="plus" size={pt(22)} />
          </Pill>
        </div>
        {tab === 'Month' ? <Month sample={sample} /> : <Day sample={sample} />}
      </div>
    </AppWindow>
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

function Month({ sample }: { sample: CalendarSample }) {
  // Each cell is a day of the month, or an empty cell before the 1st or after the last day,
  // keyed by its place in the month so that it keeps its identity.
  const cells = monthCells(sample.firstWeekday, sample.days)
  const weeks = Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  )
  const todayColumn = (sample.firstWeekday + sample.today - 1) % 7
  return (
    <>
      <h1 style={{ ...type.largeTitle, margin: `${pt(12)}px 0 ${pt(8)}px` }}>{sample.month}</h1>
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
            height: pt(89),
            borderTop: `1.5px solid ${color.separator}`,
          }}
        >
          {week.map((cell) => (
            <DayCell
              key={cell.place}
              day={cell.day}
              weekend={cell.place % 7 === 0 || cell.place % 7 === 6}
              sample={sample}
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
  sample,
}: {
  day: number | null
  weekend: boolean
  sample: CalendarSample
}) {
  if (day === null) return <div />
  const events = sample.events[day] ?? []
  const today = day === sample.today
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
      {events.slice(0, 2).map((event) => {
        const { text, fill } = tinted(event.tint)
        return (
          <span
            key={event.title}
            style={{
              ...type.caption2,
              fontWeight: 600,
              alignSelf: 'stretch',
              margin: `0 ${pt(1.5)}px`,
              padding: `${pt(1.5)}px ${pt(4)}px`,
              borderRadius: pt(5),
              background: fill,
              color: text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'clip',
            }}
          >
            {event.title}
          </span>
        )
      })}
      {events.length > 2 ? (
        <span style={{ ...type.caption2, color: color.secondaryLabel }}>+{events.length - 2}</span>
      ) : null}
    </div>
  )
}

/** The hours the day view shows, and each hour's height. */
const FIRST_HOUR = 8
const LAST_HOUR = 20
const hourHeight = pt(44)

const clock = (minutes: number) => {
  const hour = Math.floor(minutes / 60)
  const shown = hour % 12 === 0 ? 12 : hour % 12
  const rest = minutes % 60
  return `${shown}${rest ? `:${String(rest).padStart(2, '0')}` : ''} ${hour < 12 ? 'AM' : 'PM'}`
}

function Day({ sample }: { sample: CalendarSample }) {
  const top = (minutes: number) => ((minutes - FIRST_HOUR * 60) / 60) * hourHeight
  return (
    <>
      <h1 style={{ ...type.largeTitle, margin: `${pt(12)}px 0 0` }}>{sample.weekday}</h1>
      <div style={{ ...type.title3, color: color.secondaryLabel, marginBottom: pt(14) }}>
        {sample.date}
      </div>
      <div style={{ position: 'relative', height: (LAST_HOUR - FIRST_HOUR) * hourHeight + pt(10) }}>
        {Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, index) => {
          const hour = FIRST_HOUR + index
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
        {sample.agenda.map((event) => {
          const { text, fill } = tinted(event.tint)
          return (
            <div
              key={event.title}
              style={{
                position: 'absolute',
                left: pt(54),
                right: 0,
                top: top(event.start) + 1,
                height: top(event.end) - top(event.start) - 2,
                borderRadius: pt(6),
                background: fill,
                borderLeft: `${pt(4)}px solid ${text}`,
                padding: `${pt(3)}px ${pt(8)}px`,
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              {/* An event under an hour has room for one line, as iOS sets it. */}
              {event.end - event.start < 60 ? (
                <div style={{ ...type.footnote, fontWeight: 600, color: text }}>
                  {event.title} · {clock(event.start)}
                </div>
              ) : (
                <>
                  <div style={{ ...type.subhead, fontWeight: 600, color: text }}>{event.title}</div>
                  <div style={{ ...type.footnote, color: text }}>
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
