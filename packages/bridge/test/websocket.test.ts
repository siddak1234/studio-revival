import { createServer, type Server } from 'node:http'
import { type AddressInfo, createServer as createTcpServer, type Socket } from 'node:net'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type WebSocket, WebSocketServer } from 'ws'
import { CapabilityClient } from '../src/capability-client.ts'
import { connectWebSocket } from '../src/transport.ts'

let server: Server
let sockets: WebSocketServer
let url: string
/** The host's end of each connection, in the order they opened. */
let peers: WebSocket[]

beforeEach(async () => {
  peers = []
  server = createServer()
  sockets = new WebSocketServer({ server })
  sockets.on('connection', (peer) => {
    peers.push(peer)
    peer.on('message', (data, isBinary) => {
      const message = isBinary ? null : (JSON.parse(String(data)) as { kind?: string })
      if (message?.kind === 'hello') peer.send(JSON.stringify({ kind: 'welcome', version: 1 }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ui`
})
afterEach(async () => {
  for (const peer of peers) peer.terminate()
  await new Promise<void>((resolve) => sockets.close(() => resolve()))
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

/** Resolves with the close code the host's end of a connection sees. */
const closeCode = (peer: WebSocket | undefined) =>
  new Promise<number>((resolve) => peer?.on('close', (code) => resolve(code)))

describe('connectWebSocket against a real socket', () => {
  it('delivers parsed text frames and sends JSON', async () => {
    const transport = await connectWebSocket(url)
    const received: unknown[] = []
    transport.onMessage((message) => received.push(message))
    transport.send({ kind: 'hello', protocol: 'capability', version: 1, app: 'clock' })
    await expect.poll(() => received).toEqual([{ kind: 'welcome', version: 1 }])
    transport.close()
  })

  it('closes a socket the host sends a binary frame on, as the contract says', async () => {
    const transport = await connectWebSocket(url)
    let ended = false
    transport.onClose(() => {
      ended = true
    })
    const code = closeCode(peers[0])
    peers[0]?.send(Buffer.from('{"kind":"welcome","version":1}'), { binary: true })
    await code
    await expect.poll(() => ended).toBe(true)
  })

  it('reports the host closing the socket, and fails the call it cut off as unavailable', async () => {
    const client = await CapabilityClient.connect(await connectWebSocket(url), 'clock')
    let ended = false
    client.onClose(() => {
      ended = true
    })
    // The host never answers requests here; the call stays pending until the close.
    const pending = client.display.info()
    peers[0]?.close()
    await expect(pending).rejects.toMatchObject({ code: 'unavailable' })
    expect(ended).toBe(true)
  })

  it('drops a message sent after the connection ended, without throwing', async () => {
    const transport = await connectWebSocket(url)
    const ended = new Promise<void>((resolve) => transport.onClose(resolve))
    peers[0]?.close()
    await ended
    expect(() => transport.send({ kind: 'hello' })).not.toThrow()
  })
})

describe('connectWebSocket when the host never answers the handshake', () => {
  it('rejects as timed out after timeoutMs', async () => {
    const held: Socket[] = []
    const silent = createTcpServer((socket) => held.push(socket))
    await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve))
    const port = (silent.address() as AddressInfo).port
    await expect(connectWebSocket(`ws://127.0.0.1:${port}/ui`, 50)).rejects.toThrow(
      `timed out connecting to ws://127.0.0.1:${port}/ui`,
    )
    for (const socket of held) socket.destroy()
    await new Promise<void>((resolve) => silent.close(() => resolve()))
  })

  it('waits five seconds unless told otherwise', async () => {
    const held: Socket[] = []
    const silent = createTcpServer((socket) => held.push(socket))
    await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve))
    const port = (silent.address() as AddressInfo).port
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      let error: unknown
      let settled = false
      connectWebSocket(`ws://127.0.0.1:${port}/ui`).then(
        () => {
          settled = true
        },
        (reason: unknown) => {
          settled = true
          error = reason
        },
      )
      await vi.advanceTimersByTimeAsync(4999)
      expect(settled).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      expect(String(error)).toContain('timed out connecting')
    } finally {
      vi.useRealTimers()
      for (const socket of held) socket.destroy()
      await new Promise<void>((resolve) => silent.close(() => resolve()))
    }
  })
})
