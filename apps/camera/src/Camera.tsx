import { AppWindow, color, glass, pt, RoundButton, type } from '@studio/ui'

export const cameraModes = ['VIDEO', 'PHOTO'] as const
export type CameraMode = (typeof cameraModes)[number]

/** The mode after `input`: left is Video and right is Photo, as they sit; anything else stays. */
export function nextMode(mode: CameraMode, input: { action: string }): CameraMode {
  if (input.action === 'left') return 'VIDEO'
  if (input.action === 'right') return 'PHOTO'
  return mode
}

const padding = pt(20)
/** The viewfinder: 3:4, as the front camera's photos are, framed so the rest stays mirror. */
const finderWidth = 760
const finderHeight = (finderWidth * 4) / 3

/** The Camera app's window: the iPhone app's photo and video modes, using the mirror's one camera. */
export function Camera({ mode }: { mode: CameraMode }) {
  return (
    <AppWindow label="Camera">
      <div
        style={{
          padding: `${pt(16)}px ${padding}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            alignSelf: 'stretch',
            display: 'flex',
            justifyContent: 'flex-end',
            height: pt(44),
          }}
        >
          <RoundButton icon="timer" label="Timer" />
        </div>
        <div
          role="img"
          aria-label="Camera view"
          style={{
            marginTop: pt(12),
            width: finderWidth,
            height: finderHeight,
            borderRadius: pt(14),
            background: 'radial-gradient(80% 60% at 50% 40%, #3a3a3e, #121214)',
          }}
        />
        <div style={{ display: 'flex', gap: pt(28), marginTop: pt(20) }}>
          {cameraModes.map((name) => (
            <span
              key={name}
              style={{
                ...type.footnote,
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: name === mode ? color.yellow : color.label,
              }}
            >
              {name}
            </span>
          ))}
        </div>
        <div
          style={{
            alignSelf: 'stretch',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: pt(18),
          }}
        >
          <div
            aria-label="Last photo"
            role="img"
            style={{
              ...glass.control,
              width: pt(48),
              height: pt(48),
              borderRadius: pt(10),
              background: 'radial-gradient(120% 90% at 25% 20%, #7fb6e8, #2f5d8c)',
            }}
          />
          <button
            type="button"
            aria-label={mode === 'PHOTO' ? 'Take a photo' : 'Record'}
            style={{
              border: 'none',
              padding: 0,
              width: pt(74),
              height: pt(74),
              borderRadius: '50%',
              background: 'transparent',
              boxShadow: `inset 0 0 0 ${pt(5)}px ${color.label}`,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <span
              style={{
                width: pt(60),
                height: pt(60),
                borderRadius: '50%',
                background: mode === 'PHOTO' ? color.label : color.red,
              }}
            />
          </button>
          <RoundButton icon="photo" label="Photos" size={pt(48)} />
        </div>
      </div>
    </AppWindow>
  )
}
