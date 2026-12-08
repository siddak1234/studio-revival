import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { type AddressInfo, connect as tcp } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Duplex } from 'node:stream'
import { CapabilityClient, connectWebSocket, MESSAGE_LIMITS } from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { createMockHost, type MockHost } from '../mock/host.ts'
import { keepLastGood, manifestsFrom, serveMockHost } from '../mock/plugin.ts'
import { DEV_PAIRING_TOKEN } from '../shared.ts'

let server: Server
let port: number
let logged: string[]
let manifests: () => readonly AppManifest[]
let sockets: WebSocket[]
/**
 * Every upgraded socket, server side. An upgrade the mock ignores (another path) stays open until
 * destroyed, as it would wait for another listener; teardown destroys them so the server can close.
 */
let upgraded: Duplex[]
/** Servers a test starts besides the shared one, closed at teardown. */
let extra: Server[]

/** Serves `host` on a new server on an ephemeral port, recording its upgrades for teardown. */
async function serve(host: MockHost): Promise<{ server: Server; port: number }> {
  const own = createServer()
  serveMockHost(own, host, (message) => logged.push(message))
  own.on('upgrade', (_request, socket) => upgraded.push(socket))
  await new Promise<void>((resolve) => own.listen(0, '127.0.0.1', resolve))
  return { server: own, port: (own.address() as AddressInfo).port }
}

beforeEach(async () => {
  logged = []
  sockets = []
  upgraded = []
  extra = []
  manifests = () => [{ id: 'clock', label: 'Clock', capabilities: ['display'] }]
  const started = await serve(
    createMockHost({ manifests: () => manifests(), pairingToken: DEV_PAIRING_TOKEN }),
  )
  server = started.server
  port = started.port
})
afterEach(async () => {
  for (const socket of sockets) socket.terminate()
  for (const socket of upgraded) socket.destroy()
  for (const own of [server, ...extra]) {
    await new Promise<void>((resolve) => own.close(() => resolve()))
  }
})

/** Opens a raw socket with `ws`, which can set Origin and Host, and resolves how it ended. */
function attempt(
  path: string,
  options: ConstructorParameters<typeof WebSocket>[2] = {},
  at: number = port,
) {
  const socket = new WebSocket(`ws://127.0.0.1:${at}${path}`, options)
  sockets.push(socket)
  const replies: unknown[] = []
  socket.on('message', (data) => replies.push(JSON.parse(String(data))))
  const opened = new Promise<boolean>((resolve) => {
    socket.on('open', () => resolve(true))
    socket.on('unexpected-response', (_request, response) => {
      resolve(false)
      response.destroy()
    })
    socket.on('error', () => resolve(false))
  })
  const closed = new Promise<number>((resolve) => socket.on('close', (code) => resolve(code)))
  return { socket, opened, closed, replies }
}

/** `message` as JSON, padded with spaces (which JSON allows) to exactly `bytes` bytes. */
function padded(message: object, bytes: number): string {
  const text = JSON.stringify(message)
  return text + ' '.repeat(bytes - Buffer.byteLength(text))
}

/**
 * Sends a raw HTTP upgrade request for `target`, with `frame` in the same write if given, and
 * returns what came back within a moment.
 */
async function rawUpgrade(target: string, at: number = port, frame: Buffer = Buffer.alloc(0)) {
  const raw = tcp(at, '127.0.0.1')
  await new Promise<void>((resolve) => raw.on('connect', resolve))
  const answer: string[] = []
  raw.on('data', (data) => answer.push(String(data)))
  raw.on('error', () => {})
  const request =
    `GET ${target} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
    'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n'
  raw.write(Buffer.concat([Buffer.from(request), frame]))
  await new Promise((resolve) => setTimeout(resolve, 50))
  raw.destroy()
  return answer.join('')
}

/** A masked text frame header that announces `length` bytes, more than any limit allows. */
function oversizedFrameHeader(length: number): Buffer {
  const header = Buffer.alloc(14)
  header[0] = 0x81
  header[1] = 0x80 | 127
  header.writeBigUInt64BE(BigInt(length), 2)
  return header
}

describe('the mock host on a real socket', () => {
  it('serves a page on this Mac through the bridge client', async () => {
    const client = await CapabilityClient.connect(
      await connectWebSocket(`ws://127.0.0.1:${port}/ui`),
      'clock',
    )
    await expect(client.display.info()).resolves.toMatchObject({ width: 1080, height: 1920 })
    client.close()
  })

  it('refuses upgrades from another site or for another host name', async () => {
    expect(await attempt('/ui', { origin: 'https://example.com' }).opened).toBe(false)
    expect(await attempt('/remote', { origin: 'http://localhost.example.com' }).opened).toBe(false)
    expect(await attempt('/ui', { headers: { host: 'example.com' } }).opened).toBe(false)
    expect(await attempt('/ui', { origin: 'http://localhost:5173' }).opened).toBe(true)
  })

  it('closes a socket that sends a binary frame, with 1003', async () => {
    const { socket, opened, closed } = attempt('/ui')
    await opened
    socket.send(Buffer.from('{"kind":"hello"}'), { binary: true })
    expect(await closed).toBe(1003)
  })

  it.each([
    ['/ui', MESSAGE_LIMITS.ui, { kind: 'hello', protocol: 'capability', version: 1, app: 'clock' }],
    [
      '/remote',
      MESSAGE_LIMITS.remote,
      { kind: 'hello', protocol: 'control', version: 1, pairingToken: DEV_PAIRING_TOKEN },
    ],
  ])(
    'on %s, takes a message of exactly %i bytes and closes one byte over with 1009',
    async (path, limit, hello) => {
      const fits = attempt(path)
      await fits.opened
      fits.socket.send(padded(hello, limit))
      await expect.poll(() => fits.replies).toEqual([{ kind: 'welcome', version: 1 }])
      const over = attempt(path)
      await over.opened
      over.socket.send(padded(hello, limit + 1))
      expect(await over.closed).toBe(1009)
      expect(logged).toEqual(['mock host: Max payload size exceeded'])
      expect(await attempt(path).opened).toBe(true)
    },
  )

  it('closes the socket, not the server, when handling a hello fails', async () => {
    manifests = () => {
      throw new Error('the manifests could not be read')
    }
    const { socket, opened, closed } = attempt('/ui')
    await opened
    socket.send(JSON.stringify({ kind: 'hello', protocol: 'capability', version: 1, app: 'clock' }))
    expect(await closed).toBe(1011)
    expect(logged).toEqual(['mock host: the manifests could not be read'])
    expect(await attempt('/ui').opened).toBe(true)
  })

  it('ignores upgrades for other targets and ones that do not parse, and stays up', async () => {
    // '//' once stopped the server. An origin-form target is its path as written, so //x/ui is
    // not /ui; 'http://[::1/ui' does not parse.
    const targets = [
      '//',
      '//ui',
      '//x/ui',
      '//x/remote',
      '/\\x/ui',
      'http://[::1/ui',
      '/elsewhere',
    ]
    for (const target of targets) {
      expect(await rawUpgrade(target), target).toBe('')
    }
    expect(logged).toEqual([])
    expect(await attempt('/ui').opened).toBe(true)
  })

  it('serves an upgrade whose target is in absolute form', async () => {
    const answer = await rawUpgrade(`http://127.0.0.1:${port}/remote`)
    expect(answer.startsWith('HTTP/1.1 101')).toBe(true)
  })

  it('stays up when a bad frame comes with an upgrade whose handling fails', async () => {
    const throwing = createMockHost({ manifests: () => [], pairingToken: DEV_PAIRING_TOKEN })
    throwing.connectUi = () => {
      throw new Error('connectUi failed')
    }
    const other = await serve(throwing)
    extra.push(other.server)
    await rawUpgrade('/ui', other.port, oversizedFrameHeader(MESSAGE_LIMITS.ui * 2))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(logged).toContain('mock host: upgrade: connectUi failed')
    // The bad frame's error reached the socket's own listener, not the process.
    expect(logged).toContain('mock host: Max payload size exceeded')
    expect(await attempt('/remote', {}, other.port).opened).toBe(true)
  })

  it('passes no frame on once it has closed a socket itself, for a binary frame or a failure', async () => {
    const received: unknown[] = []
    const counting = createMockHost({ manifests: () => [], pairingToken: DEV_PAIRING_TOKEN })
    counting.connectRemote = () => ({
      receive(message) {
        received.push(message)
        if ((message as { fail?: boolean }).fail) throw new Error('the session failed')
      },
      close() {},
    })
    const other = await serve(counting)
    extra.push(other.server)
    // A binary frame closes the socket (1003); the text frame right behind it reaches nothing.
    const binary = attempt('/remote', {}, other.port)
    await binary.opened
    binary.socket.send(Buffer.from([1, 2, 3]))
    binary.socket.send(JSON.stringify({ after: 'the binary frame' }))
    expect(await binary.closed).toBe(1003)
    // A failure on a message that is not a request closes the socket (1011); the same holds.
    const failing = attempt('/remote', {}, other.port)
    await failing.opened
    failing.socket.send(JSON.stringify({ fail: true }))
    failing.socket.send(JSON.stringify({ after: 'the failure' }))
    expect(await failing.closed).toBe(1011)
    expect(received).toEqual([{ fail: true }])
  })

  it('acts on nothing a remote sends after its refused hello, though ws still delivers it', async () => {
    const ui = await CapabilityClient.connect(
      await connectWebSocket(`ws://127.0.0.1:${port}/ui`),
      'clock',
    )
    const inputs: unknown[] = []
    ui.onControl((input) => inputs.push(input))
    const remote = attempt('/remote')
    await remote.opened
    const hello = { kind: 'hello', protocol: 'control', version: 1 }
    // The same shape as the real token, one character off: refused as bad-token.
    const wrong = DEV_PAIRING_TOKEN.slice(0, -1) + (DEV_PAIRING_TOKEN.endsWith('a') ? 'b' : 'a')
    remote.socket.send(JSON.stringify({ ...hello, pairingToken: wrong }))
    remote.socket.send(JSON.stringify({ ...hello, pairingToken: DEV_PAIRING_TOKEN }))
    remote.socket.send(JSON.stringify({ kind: 'input', input: { action: 'select' } }))
    await remote.closed
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(remote.replies).toEqual([{ kind: 'denied', reason: 'bad-token' }])
    expect(inputs).toEqual([])
    ui.close()
  })

  it('ignores what a remote sends after a second hello, though ws still delivers it', async () => {
    const ui = await CapabilityClient.connect(
      await connectWebSocket(`ws://127.0.0.1:${port}/ui`),
      'clock',
    )
    const inputs: unknown[] = []
    ui.onControl((input) => inputs.push(input))
    const remote = attempt('/remote')
    await remote.opened
    const hello = {
      kind: 'hello',
      protocol: 'control',
      version: 1,
      pairingToken: DEV_PAIRING_TOKEN,
    }
    remote.socket.send(JSON.stringify(hello))
    await expect.poll(() => remote.replies).toEqual([{ kind: 'welcome', version: 1 }])
    remote.socket.send(JSON.stringify(hello))
    remote.socket.send(JSON.stringify({ kind: 'input', input: { action: 'select' } }))
    await remote.closed
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(inputs).toEqual([])
    ui.close()
  })

  it('acts on nothing a page sends after its second hello, though ws still delivers it', async () => {
    manifests = () => [{ id: 'clock', label: 'Clock', capabilities: ['storage'] }]
    const page = attempt('/ui')
    await page.opened
    const hello = { kind: 'hello', protocol: 'capability', version: 1, app: 'clock' }
    page.socket.send(JSON.stringify(hello))
    await expect.poll(() => page.replies).toEqual([{ kind: 'welcome', version: 1 }])
    page.socket.send(JSON.stringify(hello))
    page.socket.send(
      JSON.stringify({
        kind: 'request',
        id: '1',
        app: 'clock',
        capability: 'storage',
        op: 'set',
        args: { key: 'after', value: 'second hello' },
      }),
    )
    await page.closed
    expect(page.replies).toEqual([{ kind: 'welcome', version: 1 }])
    // The set that followed the second hello did nothing.
    const clock = await CapabilityClient.connect(
      await connectWebSocket(`ws://127.0.0.1:${port}/ui`),
      'clock',
    )
    await expect(clock.storage.get('after')).resolves.toBeNull()
    clock.close()
  })

  it('ends an upgrade whose handling fails, logs why, and stays up', async () => {
    const throwing = createMockHost({ manifests: () => [], pairingToken: DEV_PAIRING_TOKEN })
    throwing.connectUi = () => {
      throw new Error('connectUi failed')
    }
    const other = await serve(throwing)
    extra.push(other.server)
    const { opened, closed } = attempt('/ui', {}, other.port)
    await opened
    expect(await closed).not.toBe(1000)
    expect(logged).toEqual(['mock host: upgrade: connectUi failed'])
    expect(await attempt('/remote', {}, other.port).opened).toBe(true)
  })

  it('fails a pending call as unavailable when the host closes the socket', async () => {
    const transport = await connectWebSocket(`ws://127.0.0.1:${port}/ui`)
    const client = await CapabilityClient.connect(transport, 'clock')
    const ended = new Promise<void>((resolve) => client.onClose(resolve))
    // A second hello makes the host close the socket (glass.schema.json, CapabilityHello).
    transport.send({ kind: 'hello', protocol: 'capability', version: 1, app: 'clock' })
    const pending = client.display.info()
    await ended
    await expect(pending).rejects.toMatchObject({ code: 'unavailable' })
    await expect(client.display.info()).rejects.toMatchObject({ code: 'unavailable' })
  })
})

describe('the mock host when its own handling fails', () => {
  /** A host whose sessions throw on every message, as a bug in the mock would. */
  const failing = {
    connectUi: () => ({
      receive: () => {
        throw new Error('a bug in the mock')
      },
      close: () => {},
    }),
    connectRemote: () => ({ receive: () => {}, close: () => {} }),
  }

  it('answers a request with internal, and closes the socket for anything else', async () => {
    const other = await serve(failing)
    extra.push(other.server)
    const { socket, opened, closed, replies } = attempt('/ui', {}, other.port)
    await opened
    socket.send(JSON.stringify({ kind: 'request', id: '4', app: 'clock', capability: 'display' }))
    await expect.poll(() => replies).toHaveLength(1)
    expect(replies[0]).toEqual({
      kind: 'response',
      id: '4',
      ok: false,
      error: { code: 'internal', message: 'the mock host failed' },
    })
    socket.send(JSON.stringify({ kind: 'event', id: '5' }))
    expect(await closed).toBe(1011)
    expect(logged).toEqual(['mock host: a bug in the mock', 'mock host: a bug in the mock'])
  })
})

describe('keepLastGood', () => {
  it('returns what was last read when a read fails, and says why', () => {
    const log: string[] = []
    let next: () => string = () => 'first'
    const read = keepLastGood(
      () => next(),
      'initial',
      (message) => log.push(message),
    )
    expect(read()).toBe('first')
    next = () => {
      throw new SyntaxError('Unexpected end of JSON input')
    }
    expect(read()).toBe('first')
    expect(log).toEqual(['mock host: app manifests: Unexpected end of JSON input'])
    next = () => 'second'
    expect(read()).toBe('second')
  })

  it('returns the initial value when the first read fails', () => {
    const read = keepLastGood(
      () => {
        throw new Error('no manifests')
      },
      'initial',
      () => {},
    )
    expect(read()).toBe('initial')
  })
})

describe('manifestsFrom, the dev server manifest reader', () => {
  it('reads apps/ at each call, and keeps the last list while a manifest does not parse', () => {
    const apps = mkdtempSync(join(tmpdir(), 'studio-apps-'))
    try {
      const manifest = join(apps, 'clock', 'app.manifest.json')
      mkdirSync(join(apps, 'clock'))
      writeFileSync(manifest, JSON.stringify({ id: 'clock', label: 'Clock', capabilities: [] }))
      const log: string[] = []
      const read = manifestsFrom(apps, (message) => log.push(message))
      expect(read()).toEqual([{ id: 'clock', label: 'Clock', capabilities: [] }])
      writeFileSync(manifest, '{ "id": "clock", "label": ')
      expect(read()).toEqual([{ id: 'clock', label: 'Clock', capabilities: [] }])
      expect(log).toHaveLength(1)
      expect(log[0]).toMatch(/^mock host: app manifests: /)
      writeFileSync(
        manifest,
        JSON.stringify({ id: 'clock', label: 'Clock', capabilities: ['display'] }),
      )
      expect(read()).toEqual([{ id: 'clock', label: 'Clock', capabilities: ['display'] }])
    } finally {
      rmSync(apps, { recursive: true, force: true })
    }
  })
})
