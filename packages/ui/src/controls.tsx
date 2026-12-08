import type { CSSProperties, ReactNode } from 'react'
import { color, focusRing, glass, pt, type } from './apple.ts'
import { Icon, type IconName } from './icons.tsx'

/**
 * The iPhone-style controls the apps share, drawn in glass on black (apple.ts). Each is a plain
 * view: the app that draws it says what is selected and where it sits.
 */

/** A browser button with its own look removed: the controls below draw theirs. */
const unstyled: CSSProperties = {
  border: 'none',
  padding: 0,
  margin: 0,
  font: 'inherit',
  color: 'inherit',
  background: 'none',
}

/** A grouped card of glass, as iOS groups rows, forecasts and settings. */
export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ ...glass.card, overflow: 'hidden', ...style }}>{children}</div>
}

/** A row of a card: a label, a value and a chevron if it leads somewhere, and a hairline below. */
export function Row({
  label,
  value,
  chevron = false,
  last = false,
}: {
  label: string
  value?: ReactNode
  chevron?: boolean
  last?: boolean
}) {
  return (
    <div
      style={{
        ...type.body,
        display: 'flex',
        alignItems: 'center',
        minHeight: pt(52),
        margin: `0 ${pt(16)}px`,
        borderBottom: last ? undefined : `1.5px solid ${color.separator}`,
      }}
    >
      <span style={{ flex: 1 }}>{label}</span>
      {value === undefined ? null : <span style={{ color: color.secondaryLabel }}>{value}</span>}
      {chevron ? (
        <Icon
          name="chevronRight"
          size={pt(17)}
          style={{ color: color.tertiaryLabel, marginLeft: pt(6) }}
        />
      ) : null}
    </div>
  )
}

/** A section's title above a card, as iOS's grouped lists title theirs. */
export function SectionTitle({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <h2 style={{ ...type.title3, fontWeight: 700, margin: 0, padding: `0 ${pt(4)}px`, ...style }}>
      {children}
    </h2>
  )
}

export interface Segment {
  key: string
  label?: string
  icon?: IconName
}

/** A segmented control: a glass track, the selected segment a lighter capsule. */
export function Segmented({
  segments,
  selected,
  height = pt(36),
  style,
}: {
  segments: readonly Segment[]
  selected: string
  height?: number
  style?: CSSProperties
}) {
  return (
    <div
      style={{
        ...glass.control,
        display: 'flex',
        gap: pt(2),
        padding: pt(3),
        height,
        borderRadius: height / 2,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {segments.map((segment) => {
        const on = segment.key === selected
        return (
          <button
            key={segment.key}
            type="button"
            aria-pressed={on}
            aria-label={segment.label ?? segment.key}
            style={{
              ...unstyled,
              ...type.subhead,
              fontWeight: on ? 600 : 500,
              display: 'grid',
              placeItems: 'center',
              padding: `0 ${pt(14)}px`,
              borderRadius: (height - pt(6)) / 2,
              background: on ? 'rgba(255,255,255,.22)' : 'transparent',
              color: color.label,
            }}
          >
            {segment.icon ? <Icon name={segment.icon} size={pt(18)} /> : segment.label}
          </button>
        )
      })}
    </div>
  )
}

/** A round glass button with an icon, as iOS 26 draws its toolbar buttons; `tint` fills it. */
export function RoundButton({
  icon,
  label,
  size = pt(44),
  tint,
  iconColor = color.label,
  focused = false,
  style,
}: {
  icon: IconName
  label: string
  size?: number
  tint?: string
  iconColor?: string
  focused?: boolean
  style?: CSSProperties
}) {
  return (
    <button
      type="button"
      aria-label={label}
      style={{
        ...unstyled,
        ...glass.control,
        ...(tint ? { background: tint } : {}),
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        color: iconColor,
        ...focusRing(focused),
        ...style,
      }}
    >
      <Icon name={icon} size={size * 0.46} />
    </button>
  )
}

/** A capsule of glass holding text or icons, as iOS 26 draws "Today" and "Select". */
export function Pill({
  children,
  label,
  height = pt(44),
  style,
}: {
  children: ReactNode
  label?: string
  height?: number
  style?: CSSProperties
}) {
  return (
    <button
      type="button"
      aria-label={label}
      style={{
        ...unstyled,
        ...glass.control,
        ...type.body,
        fontWeight: 500,
        height,
        borderRadius: height / 2,
        padding: `0 ${pt(18)}px`,
        display: 'flex',
        alignItems: 'center',
        gap: pt(16),
        color: color.label,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </button>
  )
}
