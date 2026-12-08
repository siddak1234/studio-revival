import { AppWindow, color, glass, pt, RoundButton, type } from '@studio/ui'
import { type Ref, useEffect, useRef } from 'react'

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

export interface CameraProps {
  mode: CameraMode
  /** The live picture once the camera is on, shown mirrored, as an iPhone's front camera is. */
  stream: MediaStream | null
  /** Why there is no picture, while there is none; null while the camera starts. */
  problem: string | null
  /** The video element the picture plays in, which a photo is taken from. */
  videoRef?: Ref<HTMLVideoElement>
  /** The newest photo's thumbnail, as a URL; null with none yet. */
  lastPhoto: string | null
  /** A white flash over the picture, as a photo is taken. */
  flash: boolean
  /** What the shutter did, for a moment. */
  toast: string | null
}

/** The Camera app's window: the iPhone app's photo and video modes, using the mirror's one camera. */
export function Camera({ mode, stream, problem, videoRef, lastPhoto, flash, toast }: CameraProps) {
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
            position: 'relative',
            marginTop: pt(12),
            width: finderWidth,
            height: finderHeight,
            borderRadius: pt(14),
            overflow: 'hidden',
            background: 'radial-gradient(80% 60% at 50% 40%, #3a3a3e, #121214)',
          }}
        >
          {stream === null ? null : <Live stream={stream} videoRef={videoRef} />}
          {stream === null && problem !== null ? (
            <div
              style={{
                ...type.subhead,
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                padding: pt(24),
                textAlign: 'center',
                color: color.secondaryLabel,
              }}
            >
              {problem}
            </div>
          ) : null}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#fff',
              opacity: flash ? 0.85 : 0,
              transition: flash ? 'none' : 'opacity 200ms ease-out',
              pointerEvents: 'none',
            }}
          />
          {toast === null ? null : (
            <div
              role="status"
              style={{
                ...type.subhead,
                fontWeight: 600,
                position: 'absolute',
                left: '50%',
                bottom: pt(16),
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                padding: `${pt(8)}px ${pt(16)}px`,
                borderRadius: pt(18),
                background: 'rgba(44,44,46,.92)',
              }}
            >
              {toast}
            </div>
          )}
        </div>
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
              overflow: 'hidden',
            }}
          >
            {lastPhoto === null ? null : (
              <img
                src={lastPhoto}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
          </div>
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

/** The camera's picture, filling the viewfinder, mirrored. */
function Live({
  stream,
  videoRef,
}: {
  stream: MediaStream
  videoRef: Ref<HTMLVideoElement> | undefined
}) {
  const own = useRef<HTMLVideoElement | null>(null)
  // A stream is no attribute: it is set on the element, once it exists.
  useEffect(() => {
    if (own.current !== null) own.current.srcObject = stream
  }, [stream])
  return (
    <video
      ref={(element) => {
        own.current = element
        if (typeof videoRef === 'function') videoRef(element)
        else if (videoRef) videoRef.current = element
      }}
      autoPlay
      muted
      playsInline
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: 'scaleX(-1)',
        display: 'block',
      }}
    />
  )
}
