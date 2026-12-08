import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { fileURLToPath } from 'node:url'
import type { AppManifest } from '@studio/config/app-manifest'
import { discoverApps } from '@studio/config/app-registry'
import { defaultAllowedOrigins, type Plugin } from 'vite'
import { WebSocketServer } from 'ws'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { type Connection, createMockHost, type MockHost, requestIdOf } from './host.ts'
import { servicesMiddleware } from './services.ts'

const appsDir = fileURLToPath(new URL('../../../apps', import.meta.url))

/**
 * The largest message the mock accepts. The contract's largest is a storage value of 65,536
 * characters (glass.schema.json). JSON can write a character outside the Basic Multilingual
 * Plane as two \u escapes, 12 bytes, so that message can reach about 786,500 bytes.
 */
export const MAX_MESSAGE_BYTES = 1024 * 1024

const loopbackHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i

/**
 * True for a request from a page on this Mac: a loopback Host, and an Origin, if any, from
 * Vite's own localhost list. Other sites open in the browser cannot reach the mock host.
 */
export function fromThisMac(request: IncomingMessage): boolean {
  const { host, origin } = request.headers
  return (
    loopbackHost.test(host ?? '') && (origin === undefined || defaultAllowedOrigins.test(origin))
  )
}

/** The path a request names, or null when its target does not parse. */
function pathOf(target: string | undefined): string | null {
  try {
    return new URL(`http://localhost${target ?? '/'}`).pathname
  } catch {
    return null
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

interface UpgradeSource {
  on(
    event: 'upgrade',
    listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void,
  ): unknown
}

/**
 * Serves `host` on the /ui and /remote WebSocket upgrades of `server`. Nothing a page sends can
 * stop the server: a failure ends the one socket or upgrade it came from.
 */
export function serveMockHost(
  server: UpgradeSource,
  host: MockHost,
  log: (message: string) => void,
): void {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES })
  server.on('upgrade', (request, socket, head) => {
    try {
      const path = pathOf(request.url)
      if (path !== '/ui' && path !== '/remote') return
      if (!fromThisMac(request)) {
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
        return
      }
      sockets.handleUpgrade(request, socket, head, (ws) => {
        const connection: Connection = {
          send: (message) => ws.send(JSON.stringify(message)),
          close: () => ws.close(),
        }
        const session = path === '/ui' ? host.connectUi(connection) : host.connectRemote(connection)
        // Without this listener a bad frame (invalid UTF-8, over maxPayload) would crash the
        // server. ws has already closed the socket with the matching code (1007, 1009) by then.
        ws.on('error', (error) => log(`mock host: ${error.message}`))
        ws.on('message', (data, isBinary) => {
          // The contract carries JSON in text frames only (glass.schema.json).
          if (isBinary) return ws.close(1003, 'text frames only')
          let message: unknown
          try {
            message = JSON.parse(String(data))
          } catch {
            return
          }
          try {
            session.receive(message)
          } catch (error) {
            log(`mock host: ${messageOf(error)}`)
            // A request is answered, as the contract answers requests; anything else ends the socket.
            const isRequest = (message as { kind?: unknown } | null)?.kind === 'request'
            const id = path === '/ui' && isRequest ? requestIdOf(message) : null
            if (id === null) return ws.close(1011, 'mock host error')
            connection.send({
              kind: 'response',
              id,
              ok: false,
              error: { code: 'internal', message: 'the mock host failed' },
            })
          }
        })
        ws.on('close', () => session.close())
      })
    } catch (error) {
      log(`mock host: upgrade: ${messageOf(error)}`)
      socket.destroy()
    }
  })
}

/**
 * Wraps `read` so that a failure returns the last value that was read, logging why. A manifest
 * saved mid-edit does not parse; the mock keeps serving the manifests it last read.
 */
export function keepLastGood<T>(
  read: () => T,
  initial: T,
  log: (message: string) => void,
): () => T {
  let last = initial
  return () => {
    try {
      last = read()
    } catch (error) {
      log(`mock host: app manifests: ${messageOf(error)}`)
    }
    return last
  }
}

/**
 * Serves the mock host on the preview's dev server: the Capability API at /ui, the Control
 * protocol at /remote (the paths glass-host serves, decision 12) and the mock services at /api/.
 */
export function mockHost(): Plugin {
  return {
    name: 'studio-mock-host',
    configureServer(server) {
      const log = (message: string) => server.config.logger.error(message)
      const host = createMockHost({
        manifests: keepLastGood<readonly AppManifest[]>(
          () => discoverApps(appsDir).map((app) => app.manifest),
          [],
          log,
        ),
        pairingToken: DEV_PAIRING_TOKEN,
      })
      if (server.httpServer) serveMockHost(server.httpServer, host, log)
      server.middlewares.use(servicesMiddleware())
    },
  }
}
