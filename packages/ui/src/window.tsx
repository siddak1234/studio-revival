import type { ReactNode } from 'react'
import { appWindow, color, focusRing } from './apple.ts'
import { Icon, type IconName } from './icons.tsx'
import { rail } from './tokens.ts'

/**
 * The window an app opens in, drawn as visionOS draws one: a pane of glass, the window bar below
 * it and the close button beside the bar. The apps that follow Apple's design draw their content
 * inside it; Closet keeps its own full-screen board. The phone remote's Back and Home close the
 * app (the shell), so the close button is drawn, never focused.
 */
export function AppWindow({
  label,
  ornament,
  children,
}: {
  label: string
  /** A tab bar (Ornament) at the window's leading edge, if the app has tabs. */
  ornament?: ReactNode
  children: ReactNode
}) {
  const { left, top, width, height, bar, close } = appWindow
  const barLeft = left + width / 2 - bar.width / 2
  const barTop = top + height + bar.gap
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <section
        aria-label={label}
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          borderRadius: appWindow.radius,
          background: appWindow.fill,
          boxShadow: `inset 0 0 0 2px ${appWindow.edge}`,
          overflow: 'hidden',
          color: color.label,
        }}
      >
        {children}
      </section>
      {ornament}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: barLeft - close.gap - close.size,
          top: barTop + bar.height / 2 - close.size / 2,
          width: close.size,
          height: close.size,
          borderRadius: '50%',
          background: close.fill,
          color: color.label,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Icon name="close" size={26} />
      </div>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: barLeft,
          top: barTop,
          width: bar.width,
          height: bar.height,
          borderRadius: bar.height / 2,
          background: bar.fill,
        }}
      />
    </div>
  )
}

export interface OrnamentItem {
  label: string
  icon: IconName
}

/**
 * A visionOS tab bar: a pill of glass at the window's leading edge, drawn as the home view's rail
 * (tokens.ts, rail), the selected tab white.
 */
export function Ornament({
  items,
  active,
  focused = false,
}: {
  items: readonly OrnamentItem[]
  active: string
  /** Whether the remote's focus is on the tab bar: the selected tab then wears the focus ring. */
  focused?: boolean
}) {
  const { item } = rail
  const pitch = item.size + 4
  const height = item.left * 2 + item.size * items.length + 4 * (items.length - 1)
  return (
    <nav
      aria-label="Tabs"
      style={{
        position: 'absolute',
        left: rail.left,
        top: appWindow.top + appWindow.height / 2 - height / 2,
        width: rail.width,
        height,
        borderRadius: rail.radius,
        background: rail.background,
      }}
    >
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {items.map((tab, index) => {
          const selected = tab.label === active
          return (
            <li
              key={tab.label}
              aria-label={tab.label}
              aria-current={selected ? 'page' : undefined}
              style={{
                position: 'absolute',
                left: item.left,
                top: item.left + index * pitch,
                width: item.size,
                height: item.size,
                borderRadius: '50%',
                background: selected ? item.activeBackground : 'transparent',
                color: selected ? item.activeGlyph : item.glyph,
                display: 'grid',
                placeItems: 'center',
                ...focusRing(focused && selected),
              }}
            >
              <Icon name={tab.icon} size={28} />
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
