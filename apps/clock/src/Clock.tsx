import {
  AppWindow,
  Card,
  color,
  glass,
  numerals,
  Ornament,
  pt,
  RoundButton,
  Row,
  SectionTitle,
  type,
} from '@studio/ui'
import type { ClockSample } from './sample.ts'

export const clockTabs = ['Time', 'Timer'] as const
export type ClockTab = (typeof clockTabs)[number]

const tabs = [
  { label: 'Time', icon: 'clock' },
  { label: 'Timer', icon: 'timer' },
] as const

const padding = pt(20)

/** The Clock app's window: an iPhone-style Time or Timer screen, the tabs in an ornament. */
export function Clock({ tab, sample }: { tab: ClockTab; sample: ClockSample }) {
  return (
    <AppWindow label="Clock" ornament={<Ornament items={tabs} active={tab} />}>
      {tab === 'Time' ? <Time sample={sample} /> : <Timer sample={sample} />}
    </AppWindow>
  )
}

function Time({ sample }: { sample: ClockSample }) {
  const { local, cities } = sample
  return (
    <div style={{ padding: `${pt(30)}px ${padding}px` }}>
      <h1 style={{ ...type.largeTitle, margin: 0 }}>Clock</h1>
      <div style={{ textAlign: 'center', marginTop: pt(56) }}>
        <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: pt(10) }}>
          <span style={numerals(104)}>{local.time}</span>
          <span style={{ ...type.title2, fontWeight: 500 }}>{local.period}</span>
        </div>
        <div style={{ ...type.title3, color: color.secondaryLabel, marginTop: pt(14) }}>
          {local.date}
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
            <span style={numerals(44)}>{city.time}</span>
            <span style={{ ...type.title3, marginLeft: pt(4) }}>{city.period}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}

/** Rows of the wheel shown above and below the selected one. */
const WHEEL_REACH = 2
const wheelRow = pt(34)
const fade = [1, 0.5, 0.25]

function Wheel({
  columns,
}: {
  columns: ReadonlyArray<{ value: number; max: number; unit: string }>
}) {
  return (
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
  )
}

function Timer({ sample }: { sample: ClockSample }) {
  const { timer, presets, recent } = sample
  return (
    <div style={{ padding: `${pt(16)}px ${padding}px` }}>
      <div style={{ position: 'relative', height: pt(52), display: 'grid', placeItems: 'center' }}>
        <h1 style={{ ...type.headline, margin: 0 }}>Timer</h1>
        <RoundButton
          icon="play"
          label="Start"
          iconColor={color.green}
          style={{ position: 'absolute', right: 0, top: pt(4) }}
        />
      </div>
      <Wheel
        columns={[
          { value: timer.hours, max: 23, unit: 'hours' },
          { value: timer.minutes, max: 59, unit: 'min' },
          { value: timer.seconds, max: 59, unit: 'sec' },
        ]}
      />
      <Card style={{ marginTop: pt(20) }}>
        <Row label="Label" value="Timer" />
        <Row label="When Timer Ends" value="Radar" chevron last />
      </Card>
      <SectionTitle style={{ marginTop: pt(24), marginBottom: pt(12) }}>Presets</SectionTitle>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {presets.map((minutes) => (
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
            }}
          >
            <span style={{ ...type.title1, lineHeight: 1 }}>{minutes}</span>
            <span style={{ ...type.footnote, fontWeight: 600, color: color.orange }}>MIN</span>
          </button>
        ))}
      </div>
      <SectionTitle style={{ marginTop: pt(24), marginBottom: pt(8) }}>Recents</SectionTitle>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          borderTop: `1.5px solid ${color.separator}`,
          paddingTop: pt(12),
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={numerals(50)}>{recent.time}</div>
          <div style={{ ...type.subhead, color: color.secondaryLabel, marginTop: pt(6) }}>
            {recent.label}
          </div>
        </div>
        <RoundButton
          icon="play"
          label={`Start ${recent.label}`}
          size={pt(60)}
          tint="rgba(48,209,88,.22)"
          iconColor={color.green}
        />
      </div>
    </div>
  )
}
