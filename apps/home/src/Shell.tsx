import type { AppProps, CapabilityClient, Input } from '@studio/bridge'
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
import { PairingCard } from './PairingCard.tsx'
import { usePairing } from './pairing.ts'
import { VolumeHud } from './VolumeHud.tsx'
import { useVolume } from './volume.ts'

export interface ShellApp {
  /** The app's manifest (app.manifest.json): capabilities left out are none. */
  manifest: { id: string; label: string; capabilities?: readonly string[] }
  load: () => Promise<{ default: ComponentType<AppProps> }>
}

export interface ShellProps {
  apps: readonly ShellApp[]
  /** Subscribes to phone-remote input relayed by the host; returns an unsubscribe function. */
  onInput?: AppProps['onInput'] | undefined
  /** The id of an app to open at start; main.tsx passes the page's `?open=` (see startState). */
  initialApp?: string | null | undefined
  /**
   * Joins the host as the open app, for an app whose manifest lists capabilities (AppProps.client):
   * calls `render` with the app's client once it connects, and with null while it is not
   * connected. Returns a function that closes the connection. main.tsx passes connectAs, with the
   * page's ?bridge= address; without it an app gets no client.
   */
  connectApp?:
    | ((app: string, render: (client: CapabilityClient | null) => void) => () => void)
    | undefined
  /**
   * The shell's own connection, the one main.tsx joins as `home`: how a phone pairs, which the
   * shell shows while none is paired, and the speaker, which the remote's volume buttons move.
   */
  host?: CapabilityClient | null | undefined
}

/** The board's page count (its "pages" default). Paging itself is Phase 3 work. */
const BOARD_PAGES = 2

/**
 * The home view: the shell that mounts the other apps (plan p. 8), drawn to the Home view board.
 */
export default function Shell({
  apps,
  onInput,
  initialApp = null,
  connectApp,
  host = null,
}: ShellProps) {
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
  // How many times the boundary that outlives the open app has caught an error (see AppBoundary);
  // it is drawn afresh after each.
  const [recoveries, setRecoveries] = useState(0)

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

  const pairing = usePairing(host)
  const volume = useVolume(host)
  const pressVolume = volume.press

  useEffect(
    () =>
      onInput?.((input) => {
        // The volume buttons move the speaker, whatever is open: the shell keeps them (forApp).
        if (input.action === 'volumeUp' || input.action === 'volumeDown') {
          pressVolume(input.action)
          return
        }
        if (forApp(latest.current, input)) {
          for (const listener of [...appListeners]) listener(input)
        } else {
          update(step(latest.current, input, iconApps, appIds))
        }
      }),
    [onInput, iconApps, appIds, appListeners, update, pressVolume],
  )

  const manifest = apps.find((app) => app.manifest.id === state.open)?.manifest
  const View = manifest ? views.get(manifest.id) : undefined
  const open = manifest && View ? { ...manifest, View } : null

  // The open app's own connection, from its opening until it closes, marked with that opening so
  // that a client of an earlier opening never reaches the app that follows it.
  const [client, setClient] = useState<{ opened: number; client: CapabilityClient } | null>(null)
  const joins = open !== null && (open.capabilities?.length ?? 0) > 0 ? open.id : null
  useEffect(() => {
    if (joins === null || connectApp === undefined) return
    const opened = state.opened
    const stop = connectApp(joins, (joined) => setClient(joined && { opened, client: joined }))
    return () => {
      stop()
      setClient(null)
    }
  }, [joins, state.opened, connectApp])
  const appClient = client?.opened === state.opened ? client.client : null

  return (
    <Screen label={open ? open.label : 'Home view'}>
      {open ? null : (
        <>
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
        </>
      )}
      {/* The open app inside two boundaries (AppBoundary): the inner one is drawn afresh at each
          opening and closes the app when it fails; the outer one outlives the app, to catch what it
          throws while it is removed. Neither draws anything of its own. */}
      <AppBoundary key={recoveries} onError={() => setRecoveries((count) => count + 1)}>
        {open ? (
          <AppBoundary key={state.opened} onError={() => update(closeApp(latest.current, open.id))}>
            <Suspense fallback={null}>
              <open.View onInput={appInput} client={appClient} />
            </Suspense>
          </AppBoundary>
        ) : null}
      </AppBoundary>
      {pairing !== null && pairing.phones === 0 && pairing.link !== null ? (
        <PairingCard link={pairing.link} />
      ) : null}
      {volume.shown === null ? null : <VolumeHud level={volume.shown} />}
    </Screen>
  )
}
