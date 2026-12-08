import type { Input } from '@studio/bridge'
import { AppIcon, boardIcons, homeGrid, PageDots, Rail, railItems, Screen } from '@studio/ui'
import { type ComponentType, lazy, Suspense, useEffect, useMemo, useReducer } from 'react'
import { gridRows, type HomeState, iconAppIds, initialState, step } from './navigation.ts'

export interface ShellApp {
  manifest: { id: string; label: string }
  load: () => Promise<{ default: ComponentType }>
}

export interface ShellProps {
  apps: readonly ShellApp[]
  /** Subscribes to phone-remote input relayed by the host; returns an unsubscribe function. */
  onInput?: ((listener: (input: Input) => void) => () => void) | undefined
  initial?: HomeState
}

/** The board's page count (its "pages" default). Paging itself is Phase 3 work. */
const BOARD_PAGES = 2

/** The home view: the shell that mounts the other apps (plan p. 8), drawn to the Home view board. */
export default function Shell({ apps, onInput, initial = initialState }: ShellProps) {
  const iconApps = useMemo(() => iconAppIds(apps), [apps])
  const appIds = useMemo(() => new Set(apps.map((app) => app.manifest.id)), [apps])
  const views = useMemo(() => new Map(apps.map((app) => [app.manifest.id, lazy(app.load)])), [apps])
  const [state, dispatch] = useReducer(
    (current: HomeState, input: Input) => step(current, input, iconApps, appIds),
    initial,
  )
  useEffect(() => onInput?.(dispatch), [onInput])

  const open = apps.find((app) => app.manifest.id === state.open)
  const View = open ? views.get(open.manifest.id) : undefined
  if (open && View) {
    return (
      <Screen label={open.manifest.label}>
        <Suspense fallback={null}>
          <View />
        </Suspense>
      </Screen>
    )
  }

  return (
    <Screen label="Home view">
      <Rail items={railItems} active="Apps" />
      {gridRows.map((indices, row) =>
        indices.map((index, col) => {
          const icon = boardIcons[index]
          const y = homeGrid.rows[row]?.y
          const x = homeGrid.rows[row]?.xs[col]
          if (!icon || x === undefined || y === undefined) return null
          return (
            <AppIcon key={icon.label} icon={icon} x={x} y={y} focused={state.focus === index} />
          )
        }),
      )}
      <PageDots pages={BOARD_PAGES} current={0} />
    </Screen>
  )
}
