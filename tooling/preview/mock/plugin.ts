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
 * characters (glass.schema.json), at most 6 bytes each once escaped in JSON.
 */
export const MAX_MESSAGE_BYTES = 512 * 1024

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

interface UpgradeSource {
  on(
    event: 'upgrade',
    listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void,
  ): unknown
}

/** Serves `host` on the /ui and /remote WebSocket upgrades of `server`. */
export function serveMockHost(
  server: UpgradeSource,
  host: MockHost,
  log: (message: string) => void,
): void {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES })
  server.on('upgrade', (request, socket, head) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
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
          log(`mock host: ${error instanceof Error ? error.message : String(error)}`)
          const id = path === '/ui' ? requestIdOf(message) : null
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
  })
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
      // A manifest saved mid-edit does not parse: keep serving the last list that did.
      let manifests: readonly AppManifest[] = []
      const host = createMockHost({
        manifests: () => {
          try {
            manifests = discoverApps(appsDir).map((app) => app.manifest)
          } catch (error) {
            log(`mock host: app manifests: ${error instanceof Error ? error.message : error}`)
          }
          return manifests
        },
        pairingToken: DEV_PAIRING_TOKEN,
      })
      if (server.httpServer) serveMockHost(server.httpServer, host, log)
      server.middlewares.use(servicesMiddleware())
    },
  }
}
