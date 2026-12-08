import { createServer, type Server } from 'node:http'
import { type AddressInfo, connect as tcp } from 'node:net'
import type { Duplex } from 'node:stream'
import { CapabilityClient, connectWebSocket } from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { createMockHost } from '../mock/host.ts'
import { keepLastGood, MAX_MESSAGE_BYTES, serveMockHost } from '../mock/plugin.ts'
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

beforeEach(async () => {
  logged = []
  sockets = []
  upgraded = []
  manifests = () => [{ id: 'clock', label: 'Clock', capabilities: ['display'] }]
  server = createServer()
  const host = createMockHost({ manifests: () => manifests(), pairingToken: DEV_PAIRING_TOKEN })
  serveMockHost(server, host, (message) => logged.push(message))
  server.on('upgrade', (_request, socket) => upgraded.push(socket))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = (server.address() as AddressInfo).port
})
afterEach(async () => {
  for (const socket of sockets) socket.terminate()
  for (const socket of upgraded) socket.destroy()
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

/** Opens a raw socket with `ws`, which can set Origin and Host, and resolves how it ended. */
function attempt(path: string, options: ConstructorParameters<typeof WebSocket>[2] = {}) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`, options)
  sockets.push(socket)
  const opened = new Promise<boolean>((resolve) => {
    socket.on('open', () => resolve(true))
    socket.on('unexpected-response', (_request, response) => {
      resolve(false)
      response.destroy()
    })
    socket.on('error', () => resolve(false))
  })
  const closed = new Promise<number>((resolve) => socket.on('close', (code) => resolve(code)))
  return { socket, opened, closed }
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

  it('closes a socket that sends more than the largest message, and keeps serving', async () => {
    const { socket, opened, closed } = attempt('/ui')
    await opened
    socket.send('x'.repeat(MAX_MESSAGE_BYTES + 1))
    expect(await closed).toBe(1009)
    expect(logged).toEqual(['mock host: Max payload size exceeded'])
    expect(await attempt('/ui').opened).toBe(true)
  })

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

  it('stays up after an upgrade whose path does not parse as a URL path', async () => {
    const raw = tcp(port, '127.0.0.1')
    await new Promise<void>((resolve) => raw.on('connect', resolve))
    raw.write(
      'GET // HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
        'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n' +
        'Origin: https://example.com\r\n\r\n',
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    raw.destroy()
    expect(await attempt('/ui').opened).toBe(true)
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
    const own = createServer()
    serveMockHost(own, failing, (message) => logged.push(message))
    await new Promise<void>((resolve) => own.listen(0, '127.0.0.1', resolve))
    const url = `ws://127.0.0.1:${(own.address() as AddressInfo).port}/ui`
    const socket = new WebSocket(url)
    sockets.push(socket)
    const replies: unknown[] = []
    socket.on('message', (data) => replies.push(JSON.parse(String(data))))
    const closed = new Promise<number>((resolve) => socket.on('close', (code) => resolve(code)))
    await new Promise((resolve) => socket.on('open', resolve))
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
    await new Promise<void>((resolve) => own.close(() => resolve()))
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
