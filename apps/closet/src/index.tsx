import type { AppProps } from '@studio/bridge'
import { useEffect, useReducer } from 'react'
import { Closet } from './Closet.tsx'
import { initialState, step } from './navigation.ts'

/**
 * Closet (plan pp. 12, 14), drawn to its board and driven by the phone remote: the shell passes it
 * the remote's input (AppProps.onInput), and navigation.ts says what each input does.
 */
export default function ClosetApp({ onInput }: AppProps) {
  const [state, dispatch] = useReducer(step, initialState)
  useEffect(() => onInput(dispatch), [onInput])
  return <Closet state={state} />
}
