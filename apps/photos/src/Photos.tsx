import {
  AppWindow,
  appWindow,
  color,
  Icon,
  Pill,
  pt,
  RoundButton,
  Segmented,
  type,
} from '@studio/ui'
import type { PhotosSample } from './sample.ts'

const GAP = 3
const COLUMNS = 3
const tile = (appWindow.width - GAP * (COLUMNS - 1)) / COLUMNS

/** A photo of the sample: one of its colour studies, lit from the top left. */
function Study({ colors }: { colors: readonly [string, string] }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: `radial-gradient(120% 90% at 25% 20%, ${colors[0]}, ${colors[1]})`,
      }}
    />
  )
}

/** A dark wash at the top or bottom of the grid, under the controls, as iOS keeps them legible. */
function Wash({ edge }: { edge: 'top' | 'bottom' }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        [edge]: 0,
        height: pt(150),
        background: `linear-gradient(to ${edge === 'top' ? 'bottom' : 'top'}, rgba(0,0,0,.6), transparent)`,
      }}
    />
  )
}

/** The Photos app's window: the iPhone app's library grid, or one photo. */
export function Photos({ viewing, sample }: { viewing: boolean; sample: PhotosSample }) {
  return (
    <AppWindow label="Photos">
      {viewing ? <Viewer sample={sample} /> : <Library sample={sample} />}
    </AppWindow>
  )
}

function Library({ sample }: { sample: PhotosSample }) {
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div
        style={{ display: 'grid', gridTemplateColumns: `repeat(${COLUMNS}, ${tile}px)`, gap: GAP }}
      >
        {sample.photos.map((colors) => (
          <div key={colors.join()} style={{ height: tile }}>
            <Study colors={colors} />
          </div>
        ))}
      </div>
      <Wash edge="top" />
      <Wash edge="bottom" />
      <div style={{ position: 'absolute', left: pt(20), top: pt(30) }}>
        <h1 style={{ ...type.largeTitle, margin: 0 }}>Library</h1>
        <div style={{ ...type.subhead, fontWeight: 600 }}>{sample.date}</div>
      </div>
      <div
        style={{ position: 'absolute', right: pt(20), top: pt(34), display: 'flex', gap: pt(10) }}
      >
        <RoundButton icon="day" label="Sort and filter" />
        <Pill label="Select">Select</Pill>
      </div>
      <div
        style={{
          position: 'absolute',
          left: pt(20),
          right: pt(20),
          bottom: pt(26),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <RoundButton icon="photo" label="Library" iconColor={color.blue} />
        <Segmented
          height={pt(44)}
          selected="All"
          segments={[
            { key: 'Years', label: 'Years' },
            { key: 'Months', label: 'Months' },
            { key: 'All', label: 'All' },
          ]}
        />
        <RoundButton icon="search" label="Search" />
      </div>
    </div>
  )
}

function Viewer({ sample }: { sample: PhotosSample }) {
  const first = sample.photos[0]
  return (
    <div style={{ position: 'relative', height: '100%', display: 'grid', placeItems: 'center' }}>
      <div style={{ width: appWindow.width, height: (appWindow.width * 4) / 3 }}>
        <Study colors={first} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: pt(20),
          right: pt(20),
          top: pt(26),
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <RoundButton icon="chevronLeft" label="Back to the library" />
        <div style={{ flex: 1, textAlign: 'center', marginRight: pt(44) }}>
          <div style={type.headline}>{sample.viewing.day}</div>
          <div style={{ ...type.footnote, color: color.secondaryLabel }}>{sample.viewing.time}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', bottom: pt(26) }}>
        <Pill>
          <Icon name="upload" size={pt(22)} />
          <Icon name="photo" size={pt(22)} />
        </Pill>
      </div>
    </div>
  )
}
