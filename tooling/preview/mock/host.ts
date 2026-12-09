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
  ControlPhotoBegin,
  ControlPhotoFinish,
  ControlPhotoPut,
  PermissionStatus,
  SettingKey,
} from '@studio/bridge'
import { CALENDAR_FEED_LIMIT, calendarFeedUrl, toBase64 } from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import Ajv2020 from 'ajv/dist/2020.js'
import {
  beginUpload,
  createPhotoStore,
  finishUpload,
  notOpen,
  type OpenUpload,
  putPiece,
  UploadRefusal,
} from './photos.ts'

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
  /**
   * The link the mirror's QR code carries (pairing.status): the preview gives the address of the
   * remote's dev server, paired with this host; none, null.
   */
  pairingLink?: string | null
  /**
   * Fetches a calendar feed's text for calendar.feed, refusing one past `limit` characters, as
   * glass-host's FeedPort does: fetchFeed below, unless a test gives its own.
   */
  fetchFeed?: (url: string, limit: number) => Promise<string>
}

/**
 * Fetches the calendar feed at `url`, as glass-host does on the device: from the host, since the
 * feed's server lets no page read it. Reads it as UTF-8 as it arrives, keeping a byte order mark as
 * Java's decoder does, stops once it passes `limit` characters, and gives up `timeoutMs` after it
 * starts, however slowly the server sends, as glass-host's dev feed does (HttpFeed).
 */
export async function fetchFeed(url: string, limit: number, timeoutMs = 20_000): Promise<string> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'text/calendar, */*' },
    })
    if (!response.ok) throw new Error(`the calendar's server answered HTTP ${response.status}`)
    const decoder = new TextDecoder('utf-8', { ignoreBOM: true })
    let text = ''
    // Leaving the loop by throwing cancels the body, so a feed past the limit is not read on.
    for await (const chunk of response.body ?? []) {
      text += decoder.decode(chunk, { stream: true })
      if (text.length > limit) throw new Error(TOO_LONG)
    }
    text += decoder.decode()
    if (text.length > limit) throw new Error(TOO_LONG)
    return text
  } catch (error) {
    // The timeout's own error, from the fetch or from reading its body.
    if (error instanceof DOMException && error.name === 'TimeoutError') throw new Error(TOO_SLOW)
    throw error
  }
}

const TOO_LONG = 'the calendar is longer than the host takes'
const TOO_SLOW = "the calendar's server took too long"

/** What a failure says, from whatever was thrown. */
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

/** What photos.get and photos.send say of an id the mirror has no photo for. */
const noPhoto = (id: string) => `no photo ${id} is on the mirror`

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
  /** The settings the phone remote wrote (ControlSetting). */
  const settings = new Map<SettingKey, string>()
  const feed = options.fetchFeed ?? fetchFeed
  const photos = createPhotoStore()
  /** The remote sockets that have been welcomed: where photos.send sends a photo. */
  const remotes = new Set<Connection>()
  /** How a phone pairs, and how many are paired (pairing.status and the pairing event). */
  const pairingStatus = () => ({ link: options.pairingLink ?? null, phones: remotes.size })
  let volume = 0.5
  let keepAwake = false

  const broadcast = (event: CapabilityEvent) => {
    for (const [ui, allowed] of uis) {
      if (event.topic === 'control' || allowed.has(event.topic)) ui.send(event)
    }
  }
  /** Tells the apps that list pairing that a phone paired or left. */
  const pairingChanged = () => broadcast({ kind: 'event', topic: 'pairing', data: pairingStatus() })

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
      case 'settings':
        return answer(request, {
          key: request.args.key,
          value: settings.get(request.args.key) ?? null,
        })
      case 'calendar':
        // Answered when the fetch settles, apart (see connectUi).
        throw new Error('calendar.feed is answered apart')
      case 'photos':
        // Answered by the socket's session, whose uploads they are (see connectUi).
        throw new Error('photos are answered by the socket')
      case 'pairing':
        return answer(request, pairingStatus())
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
        upload = null
        uis.delete(connection)
        connection.close()
      }
      /** The upload open on this socket (photos.begin), if any. */
      let upload: OpenUpload | null = null
      /** Answers the photos operations, whose uploads belong to this socket. */
      const answerPhotos = (request: Extract<CapabilityRequest, { capability: 'photos' }>) => {
        try {
          switch (request.op) {
            case 'list':
              return connection.send(answer(request, { photos: photos.list() }))
            case 'get': {
              const { id, part } = request.args
              const found = photos.read(id, part)
              if (found === undefined) return fail(request.id, 'unavailable', noPhoto(id))
              return connection.send(answer(request, { id, part, data: toBase64(found.bytes) }))
            }
            case 'begin':
              upload = beginUpload(upload, request.args)
              return connection.send(answer(request, {}))
            case 'put': {
              if (upload?.start.upload !== request.args.upload) throw notOpen(request.args.upload)
              const open = upload
              // A piece the upload cannot take drops the upload.
              upload = null
              putPiece(open, request.args)
              upload = open
              return connection.send(answer(request, {}))
            }
            case 'finish': {
              if (upload?.start.upload !== request.args.upload) throw notOpen(request.args.upload)
              const open = upload
              upload = null
              finishUpload(open)
              const photo = photos.keep(open, 'mirror')
              broadcast({ kind: 'event', topic: 'photos', data: photo })
              return connection.send(answer(request, photo))
            }
            case 'send': {
              const found = photos.read(request.args.id, 'full')
              if (found === undefined)
                return fail(request.id, 'unavailable', noPhoto(request.args.id))
              const data = toBase64(found.bytes)
              for (const remote of remotes) remote.send({ kind: 'photo', photo: found.photo, data })
              return connection.send(answer(request, { phones: remotes.size }))
            }
          }
        } catch (error) {
          if (!(error instanceof UploadRefusal)) throw error
          fail(request.id, error.reason === 'storage' ? 'unavailable' : 'invalid', error.message)
        }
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
          if (message.capability === 'calendar') {
            const link = settings.get('calendarLink')
            if (link === undefined) {
              return fail(
                message.id,
                'unavailable',
                'no calendar link is set: add it on the phone remote',
              )
            }
            const request = message
            // Answered when the fetch settles; a socket that has ended by then hears nothing.
            void feed(link, CALENDAR_FEED_LIMIT).then(
              (text) => {
                if (!ended) connection.send(answer(request, { text }))
              },
              (error: unknown) => {
                if (!ended) {
                  fail(
                    request.id,
                    'unavailable',
                    `the calendar could not be fetched: ${messageOf(error)}`,
                  )
                }
              },
            )
            return
          }
          if (message.capability === 'photos') return answerPhotos(message)
          connection.send(handle(message))
        },
        close() {
          ended = true
          upload = null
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
        upload = null
        if (remotes.delete(connection)) pairingChanged()
        connection.close()
      }
      const refuse = (reason: ControlDeniedReason) => {
        connection.send({ kind: 'denied', reason })
        end()
      }
      /** The upload open on this socket, and the last one refused, whose other messages are ignored. */
      let upload: OpenUpload | null = null
      let refused: string | null = null
      /** Takes a step of a photo upload from the phone; answers its end, or its first fault. */
      const receivePhoto = (message: ControlPhotoBegin | ControlPhotoPut | ControlPhotoFinish) => {
        const id =
          message.kind === 'photoBegin'
            ? message.start.upload
            : message.kind === 'photoPut'
              ? message.put.upload
              : message.upload
        try {
          if (message.kind === 'photoBegin') {
            upload = beginUpload(upload, message.start)
            return
          }
          if (upload?.start.upload !== id) {
            if (id !== refused) throw notOpen(id)
            return
          }
          const open = upload
          // A piece the upload cannot take, or an end it fails, drops the upload.
          upload = null
          if (message.kind === 'photoPut') {
            putPiece(open, message.put)
            upload = open
            return
          }
          finishUpload(open)
          const photo = photos.keep(open, 'phone')
          broadcast({ kind: 'event', topic: 'photos', data: photo })
          connection.send({ kind: 'photoSaved', upload: id, photo })
        } catch (error) {
          if (!(error instanceof UploadRefusal)) throw error
          refused = id
          connection.send({
            kind: 'photoRefused',
            upload: id,
            reason: error.reason,
            message: withinLimit(error.message),
          })
        }
      }
      return {
        receive(message) {
          if (ended) return
          const isHello = (message as { kind?: unknown } | null)?.kind === 'hello'
          // After welcome the host sends the remote only the answers to its uploads and the photos
          // the mirror sends it: a second hello closes the socket.
          if (paired && isHello) return end()
          if (!isControlMessage(message)) {
            if (isHello) refuse(controlRefusal(message as RefusedHello))
            return
          }
          if (message.kind === 'hello') {
            if (message.pairingToken !== options.pairingToken) return refuse('bad-token')
            paired = true
            remotes.add(connection)
            connection.send({ kind: 'welcome', version: 1 })
            pairingChanged()
            return
          }
          const fromRemote = ['input', 'setting', 'photoBegin', 'photoPut', 'photoFinish']
          if (!fromRemote.includes(message.kind)) return
          if (!paired) return connection.send({ kind: 'denied', reason: 'not-paired' })
          if (message.kind === 'input') {
            return broadcast({ kind: 'event', topic: 'control', data: message.input })
          }
          if (
            message.kind === 'photoBegin' ||
            message.kind === 'photoPut' ||
            message.kind === 'photoFinish'
          ) {
            return receivePhoto(message)
          }
          if (message.kind !== 'setting') return
          // A link the host would not fetch is ignored; null clears the setting.
          const value = message.value === null ? null : calendarFeedUrl(message.value)
          if (message.value !== null && value === null) return
          if (value === null) settings.delete(message.key)
          else settings.set(message.key, value)
          broadcast({ kind: 'event', topic: 'settings', data: { key: message.key, value } })
        },
        close() {
          ended = true
          upload = null
          if (remotes.delete(connection)) pairingChanged()
        },
      }
    },
  }
}

export type MockHost = ReturnType<typeof createMockHost>
