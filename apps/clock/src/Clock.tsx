import type { ClockFace } from '@studio/data'
import {
  AppWindow,
  Card,
  color,
  focusRing,
  glass,
  numerals,
  Ornament,
  pt,
  RoundButton,
  Row,
  SectionTitle,
  type,
} from '@studio/ui'
import { type ClockState, type Control, formatDuration, PRESETS } from './state.ts'

const tabs = [
  { label: 'Time', icon: 'clock' },
  { label: 'Timer', icon: 'timer' },
] as const

const padding = pt(20)

/** A world clock row: the city, how far its clock is from here, and its time. */
export interface City {
  name: string
  offset: string
  face: ClockFace
}

export interface ClockProps {
  state: ClockState
  /** The time where the mirror is. */
  here: ClockFace
  cities: readonly City[]
  /** Seconds left on the timer. */
  left: number
}

/** The Clock app's window: an iPhone-style Time or Timer screen, the tabs in an ornament. */
export function Clock({ state, here, cities, left }: ClockProps) {
  return (
    <AppWindow
      label="Clock"
      ornament={<Ornament items={tabs} active={state.tab} focused={state.focus === 'tabs'} />}
    >
      {state.tab === 'Time' ? (
        <Time here={here} cities={cities} />
      ) : (
        <TimerTab state={state} left={left} />
      )}
    </AppWindow>
  )
}

function Time({ here, cities }: { here: ClockFace; cities: readonly City[] }) {
  return (
    <div style={{ padding: `${pt(30)}px ${padding}px` }}>
      <h1 style={{ ...type.largeTitle, margin: 0 }}>Clock</h1>
      <div style={{ textAlign: 'center', marginTop: pt(56) }}>
        <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: pt(10) }}>
          <span style={numerals(104)}>{here.time}</span>
          <span style={{ ...type.title2, fontWeight: 500 }}>{here.period}</span>
        </div>
        <div style={{ ...type.title3, color: color.secondaryLabel, marginTop: pt(14) }}>
          {here.date}
        </div>
      </div>
      <SectionTitle style={{ marginTop: pt(70), marginBottom: pt(10) }}>World Clock</SectionTitle>
      <Card>
        {cities.map((city, index) => (
          <div
            key={city.name}
            style={{
              display: 'flex',
              alignItems: 'center',
              margin: `0 ${pt(16)}px`,
              minHeight: pt(78),
              borderBottom:
                index === cities.length - 1 ? undefined : `1.5px solid ${color.separator}`,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ ...type.footnote, color: color.secondaryLabel }}>{city.offset}</div>
              <div style={type.title2}>{city.name}</div>
            </div>
            <span style={numerals(44)}>{city.face.time}</span>
            <span style={{ ...type.title3, marginLeft: pt(4) }}>{city.face.period}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}

function TimerTab({ state, left }: { state: ClockState; left: number }) {
  return (
    <div style={{ padding: `${pt(16)}px ${padding}px` }}>
      <div style={{ position: 'relative', height: pt(52), display: 'grid', placeItems: 'center' }}>
        <h1 style={{ ...type.headline, margin: 0 }}>Timer</h1>
        {state.timer.phase === 'set' ? (
          <RoundButton
            icon="play"
            label="Start"
            iconColor={color.green}
            focused={state.focus === 'start'}
            style={{ position: 'absolute', right: 0, top: pt(4) }}
          />
        ) : null}
      </div>
      {state.timer.phase === 'set' ? (
        <SetTimer state={state} />
      ) : (
        <Countdown state={state} left={left} />
      )}
    </div>
  )
}

/** Rows of the wheel shown above and below the selected one. */
const WHEEL_REACH = 2
const wheelRow = pt(34)
const fade = [1, 0.5, 0.25]

function SetTimer({ state }: { state: ClockState }) {
  const { timer } = state
  if (timer.phase !== 'set') return null
  const columns = [
    { control: 'hours', value: timer.hours, max: 23, unit: 'hours' },
    { control: 'minutes', value: timer.minutes, max: 59, unit: 'min' },
    { control: 'seconds', value: timer.seconds, max: 59, unit: 'sec' },
  ] as const
  return (
    <>
      <div
        style={{ position: 'relative', height: wheelRow * (WHEEL_REACH * 2 + 1), marginTop: pt(4) }}
      >
        <div
          style={{
            ...glass.control,
            position: 'absolute',
            left: 0,
            right: 0,
            top: wheelRow * WHEEL_REACH,
            height: wheelRow,
            borderRadius: wheelRow / 2,
          }}
        />
        <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
          {columns.map((column) => (
            <div key={column.unit} style={{ flex: 1 }}>
              {Array.from({ length: WHEEL_REACH * 2 + 1 }, (_, row) => {
                const offset = row - WHEEL_REACH
                const value = column.value + offset
                const distance = Math.abs(offset)
                return (
                  <div
                    key={offset}
                    style={{
                      ...type.title2,
                      height: wheelRow,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: pt(6),
                      opacity: fade[distance],
                      fontVariantNumeric: 'tabular-nums',
                      borderRadius: wheelRow / 2,
                      ...focusRing(distance === 0 && state.focus === column.control),
                    }}
                  >
                    {value >= 0 && value <= column.max ? value : null}
                    {distance === 0 ? <span style={type.headline}>{column.unit}</span> : null}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <Card style={{ marginTop: pt(20) }}>
        <Row label="Label" value="Timer" />
        <Row label="When Timer Ends" value="Chime" last />
      </Card>
      <SectionTitle style={{ marginTop: pt(24), marginBottom: pt(12) }}>Presets</SectionTitle>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {PRESETS.map((minutes, index) => (
          <button
            key={minutes}
            type="button"
            aria-label={`${minutes} minute timer`}
            style={{
              border: 'none',
              padding: 0,
              font: 'inherit',
              color: 'inherit',
              ...glass.control,
              width: pt(78),
              height: pt(78),
              borderRadius: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              ...focusRing(state.focus === `preset-${index}`),
            }}
          >
            <span style={{ ...type.title1, lineHeight: 1 }}>{minutes}</span>
            <span style={{ ...type.footnote, fontWeight: 600, color: color.orange }}>MIN</span>
          </button>
        ))}
      </div>
      <SectionTitle style={{ marginTop: pt(24), marginBottom: pt(8) }}>Recents</SectionTitle>
      {state.recents.length === 0 ? (
        <div
          style={{
            ...type.subhead,
            color: color.secondaryLabel,
            borderTop: `1.5px solid ${color.separator}`,
            paddingTop: pt(12),
          }}
        >
          The timers you start appear here.
        </div>
      ) : (
        state.recents.map((seconds, index) => (
          <div
            key={seconds}
            style={{
              display: 'flex',
              alignItems: 'center',
              borderTop: `1.5px solid ${color.separator}`,
              padding: `${pt(8)}px 0`,
            }}
          >
            <div style={{ ...numerals(40), flex: 1 }}>{formatDuration(seconds)}</div>
            <RoundButton
              icon="play"
              label={`Start ${formatDuration(seconds)}`}
              size={pt(48)}
              tint="rgba(48,209,88,.22)"
              iconColor={color.green}
              focused={state.focus === `recent-${index}`}
            />
          </div>
        ))
      )}
    </>
  )
}

/** An iOS timer button: a large disc with its word, tinted. */
function TimerButton({ label, tint, focused }: { label: string; tint: string; focused: boolean }) {
  return (
    <button
      type="button"
      style={{
        border: 'none',
        padding: 0,
        font: 'inherit',
        ...type.headline,
        width: pt(92),
        height: pt(92),
        borderRadius: '50%',
        background: `color-mix(in srgb, ${tint} 30%, #1c1c1e)`,
        color: tint,
        ...focusRing(focused),
      }}
    >
      {label}
    </button>
  )
}

function Countdown({ state, left }: { state: ClockState; left: number }) {
  const { timer } = state
  if (timer.phase === 'set') return null
  const focused = (control: Control) => state.focus === control
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: pt(90) }}
    >
      <div style={numerals(96)}>{formatDuration(left)}</div>
      <div style={{ ...type.title3, color: color.secondaryLabel, marginTop: pt(14) }}>
        {timer.phase === 'done' ? 'Time’s up' : `of ${formatDuration(timer.total)}`}
      </div>
      <div style={{ display: 'flex', gap: pt(64), marginTop: pt(90) }}>
        {timer.phase === 'done' ? (
          <TimerButton label="Stop" tint={color.orange} focused={focused('stop')} />
        ) : (
          <>
            <TimerButton label="Cancel" tint={color.gray} focused={focused('cancel')} />
            {timer.phase === 'running' ? (
              <TimerButton label="Pause" tint={color.orange} focused={focused('pause')} />
            ) : (
              <TimerButton label="Resume" tint={color.green} focused={focused('resume')} />
            )}
          </>
        )}
      </div>
    </div>
  )
}
