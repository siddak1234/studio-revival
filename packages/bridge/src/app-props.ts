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
}
