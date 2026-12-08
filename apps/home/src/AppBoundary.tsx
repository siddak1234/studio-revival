import { Component, type ReactNode } from 'react'

interface AppBoundaryProps {
  children: ReactNode
  /** Called when the app below has thrown while rendering, or its code failed to load. */
  onError: () => void
}

/**
 * Wraps the open app, so that an app that throws while rendering, or whose code fails to load,
 * sends the shell back to the home view instead of breaking it: "Features land behind flags so an
 * unfinished Closet cannot break the home view" (plan p. 9). React logs the error to the console.
 * Until the shell has closed the app, the boundary draws nothing in its place.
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
