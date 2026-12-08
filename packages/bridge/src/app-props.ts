import type { CapabilityClient } from './capability-client.ts'
import type { Input } from './generated/glass.ts'

/**
 * The props the shell (apps/home) gives the app it opens: each app's src/index.tsx default-exports
 * a root component that takes them. They live here, beside Input, so that the shell and every app
 * share one definition without importing each other (CLAUDE.md: apps never import other apps).
 */
export interface AppProps {
  /**
   * Subscribes to the phone remote's input while the app is open: the arrows and Select. Returns an
   * unsubscribe function. Which inputs the shell keeps for itself and which it passes on: `forApp`
   * in apps/home/src/navigation.ts.
   */
  onInput: (listener: (input: Input) => void) => () => void
  /**
   * The app's own connection to the host, for an app whose manifest lists capabilities: its hello
   * names the app, so the host serves it what its manifest lists (glass.schema.json,
   * CapabilityHello). Null until it connects, while it is down, and for an app that lists none.
   * The shell opens it when the app opens, keeps it up, and closes it when the app closes.
   */
  client: CapabilityClient | null
}
