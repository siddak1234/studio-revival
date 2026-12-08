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
const isControlHello = ajv.compile({ $ref: 'glass.schema.json#/$defs/ControlHello' })

/** The longest error message the contract allows (glass.schema.json, ErrorMessage). */
const MESSAGE_LIMIT = (schema as { $defs: { ErrorMessage: { maxLength: number } } }).$defs
  .ErrorMessage.maxLength

/**
 * Shortens a failure's message to the contract's limit, in characters as JSON Schema counts them.
 */
export function withinLimit(message: string): string {
  const characters = [...message]
  return characters.length <= MESSAGE_LIMIT
    ? message
    : `${characters.slice(0, MESSAGE_LIMIT - 1).join('')}…`
}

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

interface RefusedHello {
  protocol?: unknown
  version?: unknown
  pairingToken?: unknown
}

/** True for a hello that names another version number than 1. */
const otherVersion = (hello: RefusedHello) =>
  typeof hello.version === 'number' && hello.version !== 1

/** Why a Capability API hello that fails the schema is refused (glass.schema.json). */
function capabilityRefusal(hello: RefusedHello) {
  return hello.protocol === 'capability' && otherVersion(hello) ? 'version' : 'invalid'
}

/**
 * Why a Control protocol hello that fails the schema is refused (glass.schema.json,
 * ControlDenied): bad-token only when the token is its one fault, so the same hello with a
 * well-formed token passes.
 */
function controlRefusal(hello: RefusedHello) {
  if (hello.protocol !== 'control') return 'invalid'
  if (otherVersion(hello)) return 'version'
  return isControlHello({ ...hello, pairingToken: 'x' }) ? 'bad-token' : 'invalid'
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
        connection.send({
          kind: 'response',
          id,
          ok: false,
          error: { code, message: withinLimit(message) },
        })
      // Set once this session closes its socket: from then on it acts on nothing, whatever its
      // connection still delivers (serveMockHost also drops frames once a socket is closing).
      let ended = false
      const end = () => {
        ended = true
        uis.delete(connection)
        connection.close()
      }
      return {
        receive(message) {
          if (ended) return
          if (!isCapabilityMessage(message)) {
            const m = message as (RefusedHello & { kind?: unknown }) | null
            if (m?.kind === 'hello') {
              // A first hello is refused; a second, whatever it holds, closes the socket.
              if (app === null) connection.send({ kind: 'denied', reason: capabilityRefusal(m) })
              end()
              return
            }
            // Only a request is answered (glass.schema.json, CapabilityMessage).
            const id = m?.kind === 'request' ? requestIdOf(message) : null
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
      // As on /ui: once this session closes its socket, frames still arriving do nothing.
      let ended = false
      const end = () => {
        ended = true
        connection.close()
      }
      const refuse = (reason: ControlDeniedReason) => {
        connection.send({ kind: 'denied', reason })
        end()
      }
      return {
        receive(message) {
          if (ended) return
          const isHello = (message as { kind?: unknown } | null)?.kind === 'hello'
          // After welcome the host sends the remote nothing: a second hello closes the socket.
          if (paired && isHello) return end()
          if (!isControlMessage(message)) {
            if (isHello) refuse(controlRefusal(message as RefusedHello))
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
