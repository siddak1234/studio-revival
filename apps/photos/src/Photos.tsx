import type { Photo } from '@studio/bridge'
import {
  AppWindow,
  appWindow,
  color,
  focusRing,
  Icon,
  Pill,
  pt,
  RoundButton,
  Segmented,
  type,
} from '@studio/ui'
import { COLUMNS } from './library.ts'

const GAP = 3
const tile = (appWindow.width - GAP * (COLUMNS - 1)) / COLUMNS

/** How many of the grid's rows fit the window whole. */
export const ROWS_SHOWN = Math.floor(appWindow.height / (tile + GAP))

/** What the window shows: the library's grid, or one photo. */
export type PhotosView =
  | {
      kind: 'library'
      photos: readonly Photo[]
      /** Each photo's thumbnail, by id, once it has loaded. */
      thumbnails: ReadonlyMap<string, string>
      focus: number | null
      /** The first row shown (library.ts, firstRow). */
      first: number
      /** The newest photo's date, such as Dec 8, 2026; null with no photos. */
      date: string | null
      /** Whether the list has come from the host: until then, no "No Photos". */
      loaded: boolean
    }
  | {
      kind: 'viewer'
      photo: Photo
      /** The full picture, once it has loaded. */
      url: string | null
      day: string
      time: string
      /** Whether the remote's focus is on Share, which Select then presses. */
      shareFocused: boolean
      /** What Share did, for a moment. */
      toast: string | null
    }

/** The Photos app's window: the iPhone app's library grid, or one photo. */
export function Photos({ view }: { view: PhotosView }) {
  return (
    <AppWindow label="Photos">
      {view.kind === 'viewer' ? <Viewer {...view} /> : <Library {...view} />}
    </AppWindow>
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

/** The ring of the focused photo, drawn inside its tile, as the grid fills the window's width. */
const tileRing = { outline: '4px solid rgba(255,255,255,.92)', outlineOffset: -4 } as const

function Library({
  photos,
  thumbnails,
  focus,
  first,
  date,
  loaded,
}: Extract<PhotosView, { kind: 'library' }>) {
  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLUMNS}, ${tile}px)`,
          gap: GAP,
          transform: `translateY(${-first * (tile + GAP)}px)`,
        }}
      >
        {photos.map((photo, index) => {
          const url = thumbnails.get(photo.id)
          return (
            <div
              key={photo.id}
              data-photo={photo.id}
              style={{
                height: tile,
                background: '#1c1c1e',
                ...(index === focus ? tileRing : {}),
              }}
            >
              {url === undefined ? null : (
                <img
                  src={url}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              )}
            </div>
          )
        })}
      </div>
      {loaded && photos.length === 0 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
            padding: pt(40),
          }}
        >
          <div style={{ ...type.title2, fontWeight: 600 }}>No Photos</div>
          <div style={{ ...type.subhead, color: color.secondaryLabel, marginTop: pt(6) }}>
            Send photos from the phone remote, or take one with Camera.
          </div>
        </div>
      ) : null}
      <Wash edge="top" />
      <Wash edge="bottom" />
      <div style={{ position: 'absolute', left: pt(20), top: pt(30) }}>
        <h1 style={{ ...type.largeTitle, margin: 0 }}>Library</h1>
        {date === null ? null : <div style={{ ...type.subhead, fontWeight: 600 }}>{date}</div>}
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

function Viewer({ url, day, time, shareFocused, toast }: Extract<PhotosView, { kind: 'viewer' }>) {
  return (
    <div style={{ position: 'relative', height: '100%', display: 'grid', placeItems: 'center' }}>
      <div style={{ width: appWindow.width, height: (appWindow.width * 4) / 3 }}>
        {url === null ? null : (
          <img
            src={url}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        )}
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
          <div style={type.headline}>{day}</div>
          <div style={{ ...type.footnote, color: color.secondaryLabel }}>{time}</div>
        </div>
      </div>
      {toast === null ? null : (
        <div
          role="status"
          style={{
            ...type.subhead,
            fontWeight: 600,
            position: 'absolute',
            bottom: pt(96),
            padding: `${pt(8)}px ${pt(16)}px`,
            borderRadius: pt(18),
            background: 'rgba(44,44,46,.92)',
          }}
        >
          {toast}
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          bottom: pt(26),
          borderRadius: 999,
          ...focusRing(shareFocused),
        }}
      >
        <Pill label="Share">
          <Icon name="upload" size={pt(22)} />
          <Icon name="photo" size={pt(22)} />
        </Pill>
      </div>
    </div>
  )
}
