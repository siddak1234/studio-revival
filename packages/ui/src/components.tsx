import type { CSSProperties, ReactNode } from 'react'
import type { BoardIcon, RailItem } from './glyphs.tsx'
import { appIcon, font, motion, pageDots, rail, screen } from './tokens.ts'

/** The 1080x1920 panel. Everything on the glass renders inside one Screen. */
export function Screen({ children, label }: { children?: ReactNode; label: string }) {
  return (
    <main
      aria-label={label}
      style={{
        position: 'relative',
        width: screen.width,
        height: screen.height,
        overflow: 'hidden',
        background: screen.background,
        color: screen.foreground,
        fontFamily: font.family,
        fontWeight: font.weights.medium,
      }}
    >
      {children}
    </main>
  )
}

/** One round icon and its label, centred on (x, y) as on the board. */
export function AppIcon({
  icon,
  x,
  y,
  focused,
}: {
  icon: BoardIcon
  x: number
  y: number
  focused: boolean
}) {
  const slot: CSSProperties = {
    position: 'absolute',
    left: x,
    top: y,
    width: appIcon.slotWidth,
    marginLeft: -appIcon.slotWidth / 2,
    marginTop: -appIcon.diameter / 2,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  }
  const circle: CSSProperties = {
    position: 'relative',
    width: appIcon.diameter,
    height: appIcon.diameter,
    borderRadius: '50%',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: icon.background,
    transform: focused ? `scale(${appIcon.focusScale})` : 'none',
    transition: `transform ${motion.focus.duration} ${motion.focus.easing}`,
  }
  return (
    <div style={slot} data-icon={icon.label} data-focused={focused}>
      <div style={circle}>
        {/* The board's `.ic svg` and `.ic.lt svg`: the shadow is on the glyph itself. */}
        {icon.glyph({
          position: 'relative',
          filter: icon.light ? 'none' : appIcon.glyphShadow,
        })}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: appIcon.highlight,
          }}
        />
      </div>
      <span
        style={{
          marginTop: appIcon.labelGap,
          fontSize: appIcon.labelSize,
          lineHeight: `${appIcon.labelLineHeight}px`,
          whiteSpace: 'nowrap',
        }}
      >
        {icon.label}
      </span>
    </div>
  )
}

/** The three-item rail on the left of the home view (plan pp. 12-13). */
export function Rail({ items, active }: { items: readonly RailItem[]; active: RailItem['label'] }) {
  return (
    <nav
      aria-label="Sections"
      style={{
        position: 'absolute',
        left: rail.left,
        top: rail.top,
        width: rail.width,
        height: rail.height,
        borderRadius: rail.radius,
        background: rail.background,
      }}
    >
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {items.map((item, index) => {
          const isActive = item.label === active
          return (
            <li
              key={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              style={{
                position: 'absolute',
                left: rail.item.left,
                top: rail.item.tops[index],
                width: rail.item.size,
                height: rail.item.size,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isActive ? rail.item.activeBackground : 'transparent',
              }}
            >
              {item.glyph(isActive ? rail.item.activeGlyph : rail.item.glyph)}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function PageDots({ pages, current }: { pages: number; current: number }) {
  if (pages < 2) return null
  return (
    <div
      role="img"
      aria-label={`Page ${current + 1} of ${pages}`}
      style={{
        position: 'absolute',
        left: pageDots.centerX,
        top: pageDots.top,
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: pageDots.gap,
      }}
    >
      {Array.from({ length: pages }, (_, index) => index + 1).map((page) => (
        <span
          key={page}
          style={{
            width: pageDots.size,
            height: pageDots.size,
            borderRadius: '50%',
            background: page === current + 1 ? pageDots.active : pageDots.inactive,
          }}
        />
      ))}
    </div>
  )
}

/**
 * Stands in for an app until the phase that builds it. No board draws this screen (Phase 0
 * choice): its title takes the Closet board's title style (48 px on 68 px, weight 700) and its
 * line of text the board's 28 px label style (weight 500, 75% white).
 */
export function AppPlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        textAlign: 'center',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 48, lineHeight: '68px', fontWeight: font.weights.bold }}>
        {title}
      </h1>
      <p style={{ margin: 0, fontSize: 28, color: 'rgba(255,255,255,.75)' }}>Built in {phase}</p>
    </div>
  )
}
