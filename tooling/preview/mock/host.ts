import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type {
  CapabilityEvent,
  CapabilityMessage,
  CapabilityRequest,
  CapabilityResponse,
  CapabilityResult,
  CapabilitySuccess,
  ControlDeniedReason,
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
const isRequestId = ajv.compile<string>({ $ref: 'glass.schema.json#/$defs/RequestId' })
const isPairingToken = ajv.compile<string>({ $ref: 'glass.schema.json#/$defs/PairingToken' })

/** The request id a Capability API message carries, if the contract would accept it as one. */
export function requestIdOf(message: unknown): string | null {
  const id = (message as { id?: unknown } | null)?.id
  return isRequestId(id) ? id : null
}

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
type CapabilityName = CapabilityRequest['capability']

/** A success that echoes the request's capability and op, with that operation's result. */
function answer<R extends CapabilityRequest>(
  request: R,
  result: CapabilityResult<R>,
): CapabilitySuccess {
  const { id, capability, op } = request
  return { kind: 'response', id, ok: true, capability, op, result } as CapabilitySuccess
}

/** Why a Control protocol hello that fails the schema is refused. */
function controlRefusal(hello: { protocol?: unknown; version?: unknown; pairingToken?: unknown }) {
  if (hello.version !== 1) return 'version'
  if (hello.protocol !== 'control') return 'invalid'
  return isPairingToken(hello.pairingToken) ? 'invalid' : 'bad-token'
}

/**
 * Stands in for glass-host on the Mac (plan p. 8: "Track A builds against a mock Capability API").
 * It speaks the two contracts glass-host will (decision 12, glass.schema.json): the Capability API
 * for web UIs and the Control protocol for phone remotes. Each UI socket speaks for one app, and
 * that app's manifest gates both its requests and the capability events it receives (plan p. 11:
 * "gates every access"); remote input goes to every UI socket. Every message it receives is
 * checked against the schema.
 */
export function createMockHost(options: MockHostOptions) {
  /** Each UI socket that said hello, with the capabilities its app's manifest lists. */
  const uis = new Map<Connection, ReadonlySet<CapabilityName>>()
  const permissions: Record<'camera' | 'mic', PermissionStatus['permission']> = {
    camera: 'prompt',
    mic: 'prompt',
  }
  const storage = new Map<string, Map<string, string>>()
  let volume = 0.5
  let keepAwake = false

  const broadcast = (event: CapabilityEvent) => {
    for (const [ui, allowed] of uis) {
      if (event.topic === 'control' || allowed.has(event.topic)) ui.send(event)
    }
  }

  function handle(request: CapabilityRequest): CapabilitySuccess {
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
        return answer(request, { available: true, permission: permissions[request.capability] })
      }
      case 'display':
        if (request.op === 'keepAwake') {
          keepAwake = request.args.on
          return answer(request, { on: keepAwake })
        }
        // Density is read off the unit in Phase 1; the mock does not guess it.
        return answer(request, {
          width: 1080,
          height: 1920,
          density: null,
          orientation: 'portrait',
        })
      case 'storage': {
        const appStorage = storage.get(request.app) ?? new Map<string, string>()
        storage.set(request.app, appStorage)
        if (request.op === 'get') {
          return answer(request, { value: appStorage.get(request.args.key) ?? null })
        }
        if (request.op === 'set') appStorage.set(request.args.key, request.args.value)
        else appStorage.delete(request.args.key)
        return answer(request, {})
      }
      case 'speaker':
        if (request.op === 'setVolume') {
          volume = request.args.level
          broadcast({ kind: 'event', topic: 'speaker', data: { level: volume } })
        }
        return answer(request, { level: volume })
    }
  }

  return {
    /** A web UI connected at /ui. */
    connectUi(connection: Connection): Session {
      let app: string | null = null
      let allowed: ReadonlySet<CapabilityName> = new Set()
      const fail = (id: string, code: Failure, message: string) =>
        connection.send({ kind: 'response', id, ok: false, error: { code, message } })
      const end = () => {
        uis.delete(connection)
        connection.close()
      }
      return {
        receive(message) {
          if (!isCapabilityMessage(message)) {
            const m = message as { kind?: unknown; version?: unknown } | null
            if (m?.kind === 'hello') {
              connection.send({ kind: 'denied', reason: m.version === 1 ? 'invalid' : 'version' })
              end()
              return
            }
            const id = requestIdOf(message)
            if (id !== null) fail(id, 'invalid', ajv.errorsText(isCapabilityMessage.errors))
            return
          }
          if (message.kind === 'hello') {
            // One socket speaks for one app (glass.schema.json, CapabilityHello).
            if (app !== null) return end()
            const manifest = options.manifests().find((m) => m.id === message.app)
            app = message.app
            allowed = new Set(manifest?.capabilities ?? [])
            uis.set(connection, allowed)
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
      const refuse = (reason: ControlDeniedReason) => {
        connection.send({ kind: 'denied', reason })
        connection.close()
      }
      return {
        receive(message) {
          if (!isControlMessage(message)) {
            const m = message as (Parameters<typeof controlRefusal>[0] & { kind?: unknown }) | null
            if (m?.kind === 'hello') refuse(controlRefusal(m))
            return
          }
          if (message.kind === 'hello') {
            if (message.pairingToken !== options.pairingToken) return refuse('bad-token')
            paired = true
            connection.send({ kind: 'welcome', version: 1 })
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
