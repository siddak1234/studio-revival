import { fileURLToPath } from 'node:url'
import { discoverApps } from '@studio/config/app-registry'
import type { Plugin } from 'vite'
import { WebSocketServer } from 'ws'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { type Connection, createMockHost } from './host.ts'
import { servicesMiddleware } from './services.ts'

const appsDir = fileURLToPath(new URL('../../../apps', import.meta.url))

/**
 * Serves the mock host on the preview's dev server: the Capability API at /ui, the Control
 * protocol at /remote (the paths glass-host serves, decision 12) and the mock services at /api/.
 */
export function mockHost(): Plugin {
  return {
    name: 'studio-mock-host',
    configureServer(server) {
      const host = createMockHost({
        manifests: () => discoverApps(appsDir).map((app) => app.manifest),
        pairingToken: DEV_PAIRING_TOKEN,
      })
      const sockets = new WebSocketServer({ noServer: true })
      server.httpServer?.on('upgrade', (request, socket, head) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname
        if (path !== '/ui' && path !== '/remote') return
        sockets.handleUpgrade(request, socket, head, (ws) => {
          const connection: Connection = {
            send: (message) => ws.send(JSON.stringify(message)),
            close: () => ws.close(),
          }
          const session =
            path === '/ui' ? host.connectUi(connection) : host.connectRemote(connection)
          ws.on('message', (data) => {
            let message: unknown
            try {
              message = JSON.parse(String(data))
            } catch {
              return
            }
            session.receive(message)
          })
          ws.on('close', () => session.close())
        })
      })
      server.middlewares.use(servicesMiddleware())
    },
  }
}
