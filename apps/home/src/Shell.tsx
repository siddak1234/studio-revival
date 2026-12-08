import type { AppProps, Input } from '@studio/bridge'
import { AppIcon, boardIcons, homeGrid, PageDots, Rail, railItems, Screen } from '@studio/ui'
import {
  type ComponentType,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { AppBoundary } from './AppBoundary.tsx'
import {
  closeApp,
  forApp,
  gridRows,
  type HomeState,
  iconAppIds,
  startState,
  step,
} from './navigation.ts'

export interface ShellApp {
  manifest: { id: string; label: string }
  load: () => Promise<{ default: ComponentType<AppProps> }>
}

export interface ShellProps {
  apps: readonly ShellApp[]
  /** Subscribes to phone-remote input relayed by the host; returns an unsubscribe function. */
  onInput?: AppProps['onInput'] | undefined
  /** The id of an app to open at start; main.tsx passes the page's `?open=` (see startState). */
  initialApp?: string | null | undefined
}

/** The board's page count (its "pages" default). Paging itself is Phase 3 work. */
const BOARD_PAGES = 2

/**
 * The home view: the shell that mounts the other apps (plan p. 8), drawn to the Home view board.
 */
export default function Shell({ apps, onInput, initialApp = null }: ShellProps) {
  const iconApps = useMemo(() => iconAppIds(apps), [apps])
  const appIds = useMemo(() => new Set(apps.map((app) => app.manifest.id)), [apps])
  const views = useMemo(() => new Map(apps.map((app) => [app.manifest.id, lazy(app.load)])), [apps])
  const [state, setState] = useState(() => startState(initialApp, appIds))
  // The state after the last input, so that each input is routed once the one before it has taken
  // effect, even if React has not drawn that yet.
  const latest = useRef(state)
  const update = useCallback((next: HomeState) => {
    latest.current = next
    setState(next)
  }, [])

  // The open app's subscribers: the shell passes it its input through AppProps.onInput.
  const [appListeners] = useState(() => new Set<(input: Input) => void>())
  const appInput = useCallback<AppProps['onInput']>(
    (listener) => {
      appListeners.add(listener)
      return () => {
        appListeners.delete(listener)
      }
    },
    [appListeners],
  )

  useEffect(
    () =>
      onInput?.((input) => {
        if (forApp(latest.current, input)) {
          for (const listener of [...appListeners]) listener(input)
        } else {
          update(step(latest.current, input, iconApps, appIds))
        }
      }),
    [onInput, iconApps, appIds, appListeners, update],
  )

  const open = apps.find((app) => app.manifest.id === state.open)
  const View = open ? views.get(open.manifest.id) : undefined
  if (open && View) {
    const id = open.manifest.id
    return (
      <Screen label={open.manifest.label}>
        <AppBoundary key={id} onError={() => update(closeApp(latest.current, id))}>
          <Suspense fallback={null}>
            <View onInput={appInput} />
          </Suspense>
        </AppBoundary>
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
