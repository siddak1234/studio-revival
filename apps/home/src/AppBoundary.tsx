import { Component, type ReactNode } from 'react'

interface AppBoundaryProps {
  children: ReactNode
  /** Called once what it wraps has thrown. */
  onError: () => void
}

/**
 * Draws its children until one of them throws, then draws nothing in their place and calls
 * `onError`, so that an app that fails does not break the home view: "Features land behind flags so
 * an unfinished Closet cannot break the home view" (plan p. 9). React logs the error to the console.
 *
 * The shell keeps two. One wraps the open app and is drawn afresh at each opening: it catches what
 * the app throws while it is open (while rendering, in its effects, or when its code fails to load),
 * and the shell then closes the app. The other wraps the first and outlives the app: it catches what
 * the app throws while it is being removed (its effects' cleanups), which reaches no boundary that
 * is removed with the app, and the shell then draws it afresh. Errors thrown outside React's work,
 * in event listeners or timers, reach neither.
 */
export class AppBoundary extends Component<AppBoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch() {
    this.props.onError()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
