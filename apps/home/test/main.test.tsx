import { isValidElement, type ReactNode, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ShellProps } from '../src/Shell.tsx'

/**
 * main.tsx runs as it would in the browser, with stand-ins for the page (document and location)
 * and for React's root, so the test sees what it draws. No ?bridge= is given, so it connects to
 * nothing.
 */
describe('main.tsx', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('react-dom/client')
    vi.resetModules()
  })

  async function start(search: string): Promise<ShellProps[]> {
    const drawn: ReactNode[] = []
    vi.stubGlobal('document', { getElementById: (id: string) => (id === 'root' ? {} : null) })
    vi.stubGlobal('location', { search })
    vi.doMock('react-dom/client', () => ({
      createRoot: () => ({ render: (node: ReactNode) => drawn.push(node) }),
    }))
    await import('../src/main.tsx')
    const { default: Shell } = await import('../src/Shell.tsx')
    // Each draw is <StrictMode><Shell ... /></StrictMode>.
    return drawn.map((node) => {
      if (!isValidElement<{ children: ReactNode }>(node) || node.type !== StrictMode) {
        throw new Error('main.tsx drew something other than StrictMode')
      }
      const child = node.props.children
      if (!isValidElement<ShellProps>(child) || child.type !== Shell) {
        throw new Error('main.tsx drew something other than the Shell')
      }
      return child.props
    })
  }

  it("opens the app the page's ?open= names, at start", async () => {
    const [props, ...more] = await start('?open=closet')
    expect(more).toEqual([])
    expect(props?.initialApp).toBe('closet')
    expect(props?.onInput).toBeUndefined()
  })

  it('opens no app without ?open=', async () => {
    const [props] = await start('')
    expect(props?.initialApp).toBeNull()
  })
})
