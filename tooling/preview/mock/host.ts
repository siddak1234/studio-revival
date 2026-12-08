import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type {
  CapabilityEvent,
  CapabilityMessage,
  CapabilityRequest,
  CapabilityResponse,
  ControlMessage,
  PermissionStatus,
} from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import Ajv2020 from 'ajv/dist/2020.js'

const require = createRequire(import.meta.url)
const schema = JSON.parse(
  readFileSync(require.resolve('@studio/bridge/contracts/glass.schema.json'), 'utf8'),
) as object
const ajv = new Ajv2020({ strict: true, allowUnionTypes: true })
ajv.addSchema(schema)
export const isCapabilityMessage = ajv.compile<CapabilityMessage>({
  $ref: 'glass.schema.json#/$defs/CapabilityMessage',
})
export const isControlMessage = ajv.compile<ControlMessage>({
  $ref: 'glass.schema.json#/$defs/ControlMessage',
})

/** One socket, as the host sees it. */
export interface Connection {
  send(message: CapabilityMessage | ControlMessage): void
  close(): void
}

/** What the transport calls for each parsed message and when the socket closes. */
export interface Session {
  receive(message: unknown): void
  close(): void
}

export interface MockHostOptions {
  /** The current app manifests; read at each hello, so manifest edits apply without a restart. */
  manifests: () => readonly AppManifest[]
  pairingToken: string
}

type Failure = Extract<CapabilityResponse, { ok: false }>['error']['code']

/**
 * Stands in for glass-host on the Mac (plan p. 8: "Track A builds against a mock Capability API").
 * It speaks the same two contracts glass-host will (decision 3): the Capability API for web UIs,
 * gated by each app's manifest, and the Control protocol for phone remotes, whose input it relays
 * to every UI. It checks every message it receives against glass.schema.json.
 */
export function createMockHost(options: MockHostOptions) {
  const uis = new Set<Connection>()
  const permissions: Record<'camera' | 'mic', PermissionStatus['permission']> = {
    camera: 'prompt',
    mic: 'prompt',
  }
  const storage = new Map<string, Map<string, string>>()
  let volume = 0.5
  let keepAwake = false

  const broadcast = (event: CapabilityEvent) => {
    for (const ui of uis) ui.send(event)
  }

  function handle(request: CapabilityRequest): CapabilityResponse {
    const ok = (
      result: Extract<CapabilityResponse, { ok: true }>['result'],
    ): CapabilityResponse => ({
      kind: 'response',
      id: request.id,
      ok: true,
      result,
    })
    const appStorage = storage.get(request.app) ?? new Map<string, string>()
    storage.set(request.app, appStorage)
    switch (request.capability) {
      case 'camera':
      case 'mic': {
        if (request.op === 'request') {
          permissions[request.capability] = 'granted'
          broadcast({
            kind: 'event',
            topic: request.capability,
            data: { available: true, permission: 'granted' },
          })
        }
        return ok({ available: true, permission: permissions[request.capability] })
      }
      case 'display':
        if (request.op === 'keepAwake') {
          keepAwake = request.args.on
          return ok({ on: keepAwake })
        }
        // Density is read off the unit in Phase 1; the mock does not guess it.
        return ok({ width: 1080, height: 1920, density: null, orientation: 'portrait' })
      case 'storage':
        if (request.op === 'get') return ok({ value: appStorage.get(request.args.key) ?? null })
        if (request.op === 'set') appStorage.set(request.args.key, request.args.value)
        else appStorage.delete(request.args.key)
        return ok({})
      case 'speaker':
        if (request.op === 'setVolume') {
          volume = request.args.level
          broadcast({ kind: 'event', topic: 'speaker', data: { level: volume } })
        }
        return ok({ level: volume })
    }
  }

  return {
    /** A web UI connected at /ui. */
    connectUi(connection: Connection): Session {
      let app: string | null = null
      let allowed = new Set<string>()
      const fail = (id: string, code: Failure, message: string) =>
        connection.send({ kind: 'response', id, ok: false, error: { code, message } })
      return {
        receive(message) {
          if (!isCapabilityMessage(message)) {
            const id = (message as { id?: unknown } | null)?.id
            if (typeof id === 'string' && id.length > 0 && id.length <= 64) {
              fail(id, 'invalid', ajv.errorsText(isCapabilityMessage.errors))
            }
            return
          }
          if (message.kind === 'hello') {
            app = message.app
            const manifest = options.manifests().find((m) => m.id === message.app)
            allowed = new Set(manifest?.capabilities ?? [])
            uis.add(connection)
            connection.send({ kind: 'welcome', version: 1 })
            return
          }
          if (message.kind !== 'request') return
          if (app === null) return fail(message.id, 'denied', 'send hello first')
          if (message.app !== app) {
            return fail(
              message.id,
              'denied',
              `this socket said hello as ${app}, not ${message.app}`,
            )
          }
          if (!allowed.has(message.capability)) {
            return fail(
              message.id,
              'denied',
              `${app}'s manifest does not list ${message.capability}`,
            )
          }
          connection.send(handle(message))
        },
        close() {
          uis.delete(connection)
        },
      }
    },

    /** A phone remote connected at /remote. */
    connectRemote(connection: Connection): Session {
      let paired = false
      return {
        receive(message) {
          if (!isControlMessage(message)) {
            const m = message as { kind?: unknown; protocol?: unknown } | null
            if (m?.kind === 'hello' && m.protocol === 'control') {
              connection.send({ kind: 'denied', reason: 'version' })
            }
            return
          }
          if (message.kind === 'hello') {
            paired = message.pairingToken === options.pairingToken
            connection.send(
              paired ? { kind: 'welcome', version: 1 } : { kind: 'denied', reason: 'bad-token' },
            )
            return
          }
          if (message.kind !== 'input') return
          if (!paired) return connection.send({ kind: 'denied', reason: 'not-paired' })
          broadcast({ kind: 'event', topic: 'control', data: message.input })
        },
        close() {},
      }
    },
  }
}

export type MockHost = ReturnType<typeof createMockHost>
