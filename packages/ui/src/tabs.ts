import { useEffect, useState } from 'react'

/** What an app's input subscription looks like (AppProps.onInput in @studio/bridge). */
export type InputSource = (listener: (input: { action: string }) => void) => () => void

/**
 * The tab after `input`, of `count` stacked as the ornament stacks them: down and up move one tab,
 * stopping at the ends; any other input stays.
 */
export function nextTab(index: number, input: { action: string }, count: number): number {
  if (input.action === 'down') return Math.min(index + 1, count - 1)
  if (input.action === 'up') return Math.max(index - 1, 0)
  return index
}

/** The tab an app with an Ornament shows: the first at opening, then as nextTab moves it. */
export function useTabs<T extends string>(tabs: readonly [T, ...T[]], onInput: InputSource): T {
  const [index, setIndex] = useState(0)
  useEffect(
    () => onInput((input) => setIndex((at) => nextTab(at, input, tabs.length))),
    [onInput, tabs.length],
  )
  return tabs[index] ?? tabs[0]
}
