import { useCallback, useEffect, useState } from 'react'
import { color, pt, type } from './apple.ts'

/**
 * A short message over an app's window, as iOS shows one over a photo or the camera: a dark
 * capsule, centred `bottom` points above the bottom of the box it is drawn in, which the app
 * positions. useToast says what it shows and for how long.
 */
export function Toast({ text, bottom }: { text: string; bottom: number }) {
  return (
    <div
      role="status"
      style={{
        ...type.subhead,
        fontWeight: 600,
        color: color.label,
        position: 'absolute',
        left: '50%',
        bottom,
        transform: 'translateX(-50%)',
        whiteSpace: 'nowrap',
        padding: `${pt(8)}px ${pt(16)}px`,
        borderRadius: pt(18),
        background: 'rgba(44,44,46,.92)',
      }}
    >
      {text}
    </div>
  )
}

/**
 * The text a Toast shows, null when none is up, and `show`, which puts one up for `ms`
 * milliseconds. A newer message, the same text included, replaces it and starts its time again:
 * each is its own state, so React draws and times it afresh.
 */
export function useToast(ms: number): readonly [string | null, (text: string) => void] {
  const [shown, setShown] = useState<{ text: string } | null>(null)
  useEffect(() => {
    if (shown === null) return
    const timer = setTimeout(() => setShown(null), ms)
    return () => clearTimeout(timer)
  }, [shown, ms])
  const show = useCallback((text: string) => setShown({ text }), [])
  return [shown?.text ?? null, show] as const
}
