import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { CapabilityClient, connectWebSocket } from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { createMockHost } from '../mock/host.ts'
import { MAX_MESSAGE_BYTES, serveMockHost } from '../mock/plugin.ts'
import { DEV_PAIRING_TOKEN } from '../shared.ts'

let server: Server
let port: number
let logged: string[]
let manifests: () => readonly AppManifest[]
let sockets: WebSocket[]

beforeEach(async () => {
  logged = []
  sockets = []
  manifests = () => [{ id: 'clock', label: 'Clock', capabilities: ['display'] }]
  server = createServer()
  const host = createMockHost({ manifests: () => manifests(), pairingToken: DEV_PAIRING_TOKEN })
  serveMockHost(server, host, (message) => logged.push(message))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = (server.address() as AddressInfo).port
})
afterEach(async () => {
  for (const socket of sockets) socket.terminate()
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

  it('closes the socket, not the server, when handling a message fails', async () => {
    manifests = () => {
      throw new SyntaxError('a manifest saved mid-edit')
    }
    const { socket, opened, closed } = attempt('/ui')
    await opened
    socket.send(JSON.stringify({ kind: 'hello', protocol: 'capability', version: 1, app: 'clock' }))
    expect(await closed).toBe(1011)
    expect(logged).toEqual(['mock host: a manifest saved mid-edit'])
    expect(await attempt('/ui').opened).toBe(true)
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
