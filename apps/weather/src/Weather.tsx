import type { Forecast } from '@studio/data'
import { AppWindow, Card, color, Icon, numerals, pt, Segmented, type } from '@studio/ui'

const padding = pt(20)

/** What the Weather window shows: the forecast, or why there is none yet. */
export type Loaded =
  | { state: 'loading' }
  | { state: 'ready'; forecast: Forecast }
  | { state: 'failed'; reason: string }

/** The Weather app's window: the iPhone app's layout, its glass cards on black. */
export function Weather({ loaded }: { loaded: Loaded }) {
  return (
    <AppWindow label="Weather">
      {loaded.state === 'ready' ? (
        <div style={{ padding: `${pt(26)}px ${padding}px` }}>
          <Now forecast={loaded.forecast} />
          <Hourly forecast={loaded.forecast} />
          <Daily forecast={loaded.forecast} />
        </div>
      ) : (
        <div
          style={{
            height: '100%',
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
            padding,
          }}
        >
          <div style={type.title3}>
            {loaded.state === 'loading' ? 'Finding the weather…' : 'Weather is unavailable'}
          </div>
          {loaded.state === 'failed' ? (
            <div style={{ ...type.subhead, color: color.secondaryLabel, marginTop: pt(8) }}>
              {loaded.reason}
            </div>
          ) : null}
        </div>
      )}
    </AppWindow>
  )
}

function Now({ forecast }: { forecast: Forecast }) {
  return (
    <header style={{ textAlign: 'center' }}>
      <div style={{ ...type.footnote, fontWeight: 600, letterSpacing: '0.06em' }}>MY LOCATION</div>
      <h1 style={{ ...type.title1, margin: 0 }}>{forecast.place}</h1>
      <div style={{ ...numerals(84), marginLeft: pt(18) }}>{forecast.temperature}°</div>
      <div style={{ ...type.title3, fontWeight: 500, marginTop: pt(6) }}>{forecast.condition}</div>
      <div style={{ ...type.title3, fontWeight: 500 }}>
        H:{forecast.high}° L:{forecast.low}°
      </div>
    </header>
  )
}

/** "10AM" with its AM smaller, as iOS sets hours. */
function Hour({ hour }: { hour: string }) {
  const [, digits, half] = /^(\d+)(AM|PM)$/.exec(hour) ?? []
  if (digits === undefined || half === undefined) return <>{hour}</>
  return (
    <>
      {digits}
      <span style={{ fontSize: '0.75em' }}>{half}</span>
    </>
  )
}

function Hourly({ forecast }: { forecast: Forecast }) {
  return (
    <Card style={{ marginTop: pt(24), padding: `${pt(14)}px ${pt(16)}px ${pt(16)}px` }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <div style={type.headline}>Conditions</div>
          <div style={{ ...type.subhead, color: color.secondaryLabel }}>Temperature (°F)</div>
        </div>
        <Segmented
          selected="Temperature"
          segments={[
            { key: 'Temperature', icon: 'cloudSun' },
            { key: 'Precipitation', icon: 'drop' },
            { key: 'Wind', icon: 'wind' },
          ]}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: pt(14) }}>
        {forecast.hourly.map((hour) => (
          <div
            key={hour.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: pt(12),
              width: pt(52),
            }}
          >
            <span style={{ ...type.subhead, fontWeight: 600 }}>
              <Hour hour={hour.label} />
            </span>
            <Icon name={hour.icon} size={pt(28)} />
            <span style={{ ...type.title3, fontWeight: 500 }}>{hour.temperature}°</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** The range bar's colours, cool to warm, as iOS colours a day's span of temperatures. */
const warmth = 'linear-gradient(90deg,#64d2ff,#30d158 35%,#ffd60a 65%,#ff9f0a)'

function Daily({ forecast }: { forecast: Forecast }) {
  const lowest = Math.min(...forecast.daily.map((day) => day.low))
  const highest = Math.max(...forecast.daily.map((day) => day.high))
  const at = (temperature: number) => (temperature - lowest) / (highest - lowest)
  return (
    <Card style={{ marginTop: pt(14) }}>
      {forecast.daily.map((day, index) => (
        <div
          key={day.label}
          style={{
            ...type.title3,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            height: pt(46),
            margin: `0 ${pt(16)}px`,
            borderBottom:
              index === forecast.daily.length - 1 ? undefined : `1.5px solid ${color.separator}`,
          }}
        >
          <span style={{ width: pt(78) }}>{day.label}</span>
          <Icon name={day.icon} size={pt(26)} />
          <span style={{ width: pt(54), textAlign: 'right', color: color.secondaryLabel }}>
            {day.low}°
          </span>
          <span
            style={{
              position: 'relative',
              flex: 1,
              height: pt(5),
              margin: `0 ${pt(12)}px`,
              borderRadius: pt(3),
              background: color.tertiaryFill,
            }}
          >
            {/* The whole week's colours, clipped to this day's span. */}
            <span
              style={{
                position: 'absolute',
                inset: 0,
                background: warmth,
                clipPath: `inset(0 ${(1 - at(day.high)) * 100}% 0 ${at(day.low) * 100}% round ${pt(3)}px)`,
              }}
            />
            {index === 0 ? (
              <span
                style={{
                  position: 'absolute',
                  left: `calc(${at(forecast.temperature) * 100}% - ${pt(4)}px)`,
                  top: pt(-1.5),
                  width: pt(8),
                  height: pt(8),
                  borderRadius: '50%',
                  background: color.label,
                  boxShadow: '0 0 0 3px rgba(0,0,0,.6)',
                }}
              />
            ) : null}
          </span>
          <span style={{ width: pt(40), textAlign: 'right' }}>{day.high}°</span>
        </div>
      ))}
    </Card>
  )
}
