import type { Input } from '@studio/bridge'
import { useState } from 'react'
import Remote from './Remote.tsx'

/**
 * The remote with the one piece of state it does not take from the connection: whether its
 * "Studio Mirror" sheet is open. Remote itself stays a pure function of its props.
 */
export default function App({
  connected,
  send,
}: {
  connected: boolean
  send: (input: Input) => void
}) {
  const [sheet, setSheet] = useState(false)
  return <Remote connected={connected} send={send} sheet={sheet} onSheet={setSheet} />
}
