import type { Input } from '@studio/bridge'
import { isValidElement, type ReactNode, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../index.html?raw'
import type { RemoteProps } from '../src/Remote.tsx'
import type { Mirror, Render } from '../src/start.ts'

/** The declarations index.html's stylesheet gives each selector, comments left out. */
function stylesheet(html: string): Map<string, Record<string, string>> {
  const css = (/<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = new Map<string, Record<string, string>>()
  for (const [, selectors = '', body = ''] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const declarations: Record<string, string> = {}
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':')
      if (colon > 0) {
        declarations[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim()
      }
    }
    for (const selector of selectors.split(',')) {
      rules.set(selector.trim(), { ...rules.get(selector.trim()), ...declarations })
    }
  }
  return rules
}

describe('index.html', () => {
  it('makes html, body and #root as tall as the viewport, so the touch surface takes the height left', () => {
    const rules = stylesheet(indexHtml)
    for (const selector of ['html', 'body', '#root']) {
      expect(rules.get(selector), selector).toMatchObject({
        height: '100%',
        margin: '0',
        background: '#000',
      })
    }
  })

  it("lays out in the phone's CSS px and runs main.tsx with a #root to draw in", () => {
    expect(indexHtml).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    )
    expect(indexHtml).toContain('<div id="root"></div>')
    expect(indexHtml).toContain('<script type="module" src="/src/main.tsx"></script>')
  })
})

/**
 * main.tsx runs as it would in the phone's browser, with stand-ins for the page (document and
 * location), for React's root and for start.ts, so the test sees what main.tsx passes to each.
 */
describe('main.tsx', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('react-dom/client')
    vi.doUnmock('../src/start.ts')
    vi.resetModules()
  })

  function page(root: object | null) {
    const roots: unknown[] = []
    const drawn: ReactNode[] = []
    vi.stubGlobal('document', { getElementById: (id: string) => (id === 'root' ? root : null) })
    vi.stubGlobal('location', { search: '?mirror=ws%3A%2F%2Fm%2Fremote&token=abc', hash: '#h' })
    vi.doMock('react-dom/client', () => ({
      createRoot: (container: unknown) => {
        roots.push(container)
        return { render: (node: ReactNode) => drawn.push(node) }
      },
    }))
    const start = vi.fn((_search: string, _render: Render) => Promise.resolve())
    vi.doMock('../src/start.ts', () => ({ start }))
    return { roots, drawn, start }
  }

  it("starts the remote from its address's query string and draws it in #root", async () => {
    const container = { id: 'root' }
    const { roots, drawn, start } = page(container)
    await import('../src/main.tsx')
    const { default: App } = await import('../src/App.tsx')
    expect(roots).toHaveLength(1)
    expect(roots[0]).toBe(container)
    expect(start).toHaveBeenCalledTimes(1)
    const [search, render] = start.mock.calls[0] ?? []
    expect(search).toBe('?mirror=ws%3A%2F%2Fm%2Fremote&token=abc')
    const mirror = (connected: boolean): Mirror => ({
      connected,
      send: (_input: Input) => undefined,
      setSetting: () => undefined,
      sendPhoto: () => Promise.reject(new Error('not here')),
      onPhoto: () => () => undefined,
    })
    const on = mirror(true)
    const off = mirror(false)
    render?.(on)
    render?.(off)
    const remotes = drawn.map((node) => {
      // Each draw is <StrictMode><App mirror /></StrictMode>; App draws Remote.
      if (!isValidElement<{ children: ReactNode }>(node) || node.type !== StrictMode) return node
      const child = node.props.children
      return isValidElement<RemoteProps>(child) && child.type === App ? child.props : child
    })
    expect(remotes).toEqual([{ mirror: on }, { mirror: off }])
  })

  it('stops with an error, and starts nothing, when the page has no #root', async () => {
    const { roots, start } = page(null)
    await expect(import('../src/main.tsx')).rejects.toThrow('index.html has no #root element')
    expect(roots).toEqual([])
    expect(start).not.toHaveBeenCalled()
  })
})
