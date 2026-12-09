import type {
  CapabilityDenied,
  CapabilityEvent,
  CapabilityFailure,
  CapabilityHello,
  CapabilityRequest,
  CapabilitySuccess,
  Input,
  PairingStatus,
  Photo,
  PhotoPart,
  SettingKey,
} from './generated/glass.ts'
import { checkPhoto, fromBase64, type NewPhoto, uploadPieces } from './photos.ts'
import type { Transport } from './transport.ts'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** A Capability API request without its envelope (kind, id, app), which the client adds. */
export type CapabilityCall = DistributiveOmit<CapabilityRequest, 'kind' | 'id' | 'app'>

/** The result the contract pairs with one call, e.g. DisplayInfo for display.info. */
export type CapabilityResult<C extends CapabilityCall> = Extract<
  CapabilitySuccess,
  { capability: C['capability']; op: C['op'] }
>['result']

export type CapabilityErrorCode = CapabilityFailure['error']['code']

/** Every error code, checked against the contract's list by the type. */
const errorCodes = {
  denied: true,
  unsupported: true,
  invalid: true,
  unavailable: true,
  internal: true,
} satisfies Record<CapabilityErrorCode, true>

const isErrorCode = (code: unknown): code is CapabilityErrorCode =>
  typeof code === 'string' && Object.hasOwn(errorCodes, code)

export class CapabilityError extends Error {
  readonly code: CapabilityErrorCode
  constructor(code: CapabilityErrorCode, message: string) {
    super(message)
    this.name = 'CapabilityError'
    this.code = code
  }
}

/** The host refused the hello: it does not speak this version, or the hello was malformed. */
export class CapabilityDeniedError extends Error {
  readonly reason: CapabilityDenied['reason']
  constructor(reason: CapabilityDenied['reason']) {
    super(`the capability host refused hello: ${reason}`)
    this.name = 'CapabilityDeniedError'
    this.reason = reason
  }
}

export type CapabilityTopic = CapabilityEvent['topic']
export type CapabilityEventData<T extends CapabilityTopic> = Extract<
  CapabilityEvent,
  { topic: T }
>['data']

interface Pending {
  capability: string
  op: string
  resolve: (result: unknown) => void
  reject: (error: Error) => void
}

/** The fields of an incoming message the client reads, before it trusts any of them. */
interface Incoming {
  kind?: unknown
  id?: unknown
  ok?: unknown
  capability?: unknown
  op?: unknown
  result?: unknown
  error?: { code?: unknown; message?: unknown } | null
  topic?: unknown
  data?: unknown
  reason?: unknown
}

const asIncoming = (message: unknown): Incoming =>
  typeof message === 'object' && message !== null ? (message as Incoming) : {}

/**
 * The web UI's only way to reach device features (CLAUDE.md: the UI never calls Android).
 * One client speaks for one app: its hello names the app, every request carries the app's id,
 * and the host refuses capabilities the app's manifest does not list.
 */
export class CapabilityClient {
  readonly app: string
  readonly #transport: Transport
  readonly #pending = new Map<string, Pending>()
  readonly #listeners = new Map<CapabilityTopic, Set<(data: unknown) => void>>()
  readonly #closeListeners = new Set<() => void>()
  #closed = false
  #nextId = 1
  #nextUpload = 1

  private constructor(transport: Transport, app: string) {
    this.#transport = transport
    this.app = app
    transport.onMessage((message) => this.#receive(asIncoming(message)))
    transport.onClose(() => this.#end('the connection to the capability host ended'))
  }

  /**
   * Says hello for `app` and resolves once the host answers with welcome. Rejects with
   * CapabilityDeniedError if the host refuses the hello, and with an Error if the connection
   * ends or the host does not answer within `timeoutMs`. It owns `transport` until then: when it
   * rejects, the transport is closed.
   */
  static connect(transport: Transport, app: string, timeoutMs = 5000): Promise<CapabilityClient> {
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(timer)
        offMessage()
        offClose()
      }
      const fail = (error: Error) => {
        done()
        transport.close()
        reject(error)
      }
      const offMessage = transport.onMessage((raw) => {
        const message = asIncoming(raw)
        if (message.kind === 'welcome') {
          done()
          resolve(new CapabilityClient(transport, app))
        } else if (message.kind === 'denied') {
          fail(new CapabilityDeniedError(message.reason === 'version' ? 'version' : 'invalid'))
        }
      })
      const offClose = transport.onClose(() =>
        fail(new Error('the capability host closed the connection before welcome')),
      )
      const timer = setTimeout(
        () => fail(new Error('the capability host did not answer hello')),
        timeoutMs,
      )
      const hello: CapabilityHello = { kind: 'hello', protocol: 'capability', version: 1, app }
      transport.send(hello)
    })
  }

  /**
   * Sends one request; resolves with its result or rejects with a CapabilityError. The client
   * checks each answer's envelope: an answer with no `ok` of true or false, one that echoes
   * another capability or op than the request's, a success without a result object, or a failure
   * without a known error code is rejected as `internal`. The result's own fields are not checked
   * here; the hosts' conformance tests check them against glass.schema.json. A call the
   * connection's end cuts off, or made after it, is rejected as `unavailable`.
   */
  call<C extends CapabilityCall>(call: C): Promise<CapabilityResult<C>> {
    if (this.#closed) {
      return Promise.reject(
        new CapabilityError('unavailable', 'the connection to the capability host has ended'),
      )
    }
    const id = String(this.#nextId++)
    const request = { ...call, kind: 'request', id, app: this.app } as CapabilityRequest
    return new Promise((resolve, reject) => {
      this.#pending.set(id, {
        capability: call.capability,
        op: call.op,
        resolve: resolve as (result: unknown) => void,
        reject,
      })
      this.#transport.send(request)
    })
  }

  readonly camera = {
    status: () => this.call({ capability: 'camera', op: 'status' }),
    request: () => this.call({ capability: 'camera', op: 'request' }),
  }

  readonly mic = {
    status: () => this.call({ capability: 'mic', op: 'status' }),
    request: () => this.call({ capability: 'mic', op: 'request' }),
  }

  readonly display = {
    info: () => this.call({ capability: 'display', op: 'info' }),
    keepAwake: (on: boolean) => this.call({ capability: 'display', op: 'keepAwake', args: { on } }),
  }

  readonly storage = {
    get: async (key: string): Promise<string | null> =>
      (await this.call({ capability: 'storage', op: 'get', args: { key } })).value,
    set: async (key: string, value: string): Promise<void> => {
      await this.call({ capability: 'storage', op: 'set', args: { key, value } })
    },
    remove: async (key: string): Promise<void> => {
      await this.call({ capability: 'storage', op: 'remove', args: { key } })
    },
  }

  /** The host's settings, which only the phone remote writes (glass.schema.json, ControlSetting). */
  readonly settings = {
    get: async (key: SettingKey): Promise<string | null> =>
      (await this.call({ capability: 'settings', op: 'get', args: { key } })).value,
  }

  /** The owner's calendar feed, which the host fetches from the link the phone remote set. */
  readonly calendar = {
    feed: async (): Promise<string> =>
      (await this.call({ capability: 'calendar', op: 'feed' })).text,
  }

  /** The photos kept on the mirror (glass.schema.json, PhotoList and the photos operations). */
  readonly photos = {
    /** Every photo, newest first. */
    list: async (): Promise<Photo[]> =>
      (await this.call({ capability: 'photos', op: 'list' })).photos,
    /** One of a photo's two JPEGs. */
    get: async (id: string, part: PhotoPart): Promise<Uint8Array> =>
      fromBase64((await this.call({ capability: 'photos', op: 'get', args: { id, part } })).data),
    /**
     * Keeps a photo on the mirror, sent in pieces one request at a time, and resolves with it.
     * Rejects with a RangeError, before sending anything, for a photo over the contract's sizes,
     * and with the host's CapabilityError at the first request it refuses, which drops the upload.
     */
    add: async (photo: NewPhoto): Promise<Photo> => {
      checkPhoto(photo)
      const upload = `u${this.#nextUpload++}`
      const { full, thumbnail, width, height, taken } = photo
      await this.call({
        capability: 'photos',
        op: 'begin',
        args: {
          upload,
          bytes: full.length,
          thumbnailBytes: thumbnail.length,
          width,
          height,
          taken,
        },
      })
      for (const piece of uploadPieces(photo)) {
        await this.call({ capability: 'photos', op: 'put', args: { upload, ...piece } })
      }
      return this.call({ capability: 'photos', op: 'finish', args: { upload } })
    },
    /** Sends a photo to every paired phone remote; resolves with how many it went to. */
    send: async (id: string): Promise<number> =>
      (await this.call({ capability: 'photos', op: 'send', args: { id } })).phones,
  }

  /**
   * How a phone pairs with the mirror (glass.schema.json, PairingStatus): the link the mirror's QR
   * code carries, and how many phone remotes are paired. The `pairing` event tells of each change.
   */
  readonly pairing = {
    status: (): Promise<PairingStatus> => this.call({ capability: 'pairing', op: 'status' }),
  }

  readonly speaker = {
    getVolume: async (): Promise<number> =>
      (await this.call({ capability: 'speaker', op: 'getVolume' })).level,
    setVolume: async (level: number): Promise<number> =>
      (await this.call({ capability: 'speaker', op: 'setVolume', args: { level } })).level,
  }

  /** Subscribes to host events on one topic; returns an unsubscribe function. */
  on<T extends CapabilityTopic>(
    topic: T,
    listener: (data: CapabilityEventData<T>) => void,
  ): () => void {
    let set = this.#listeners.get(topic)
    if (!set) {
      set = new Set()
      this.#listeners.set(topic, set)
    }
    const wrapped = listener as (data: unknown) => void
    set.add(wrapped)
    return () => set.delete(wrapped)
  }

  /** Input from a paired phone remote, relayed by the host. */
  onControl(listener: (input: Input) => void): () => void {
    return this.on('control', listener)
  }

  /**
   * Calls `listener` once when the connection ends, from either side, so the caller can show it
   * and reconnect. If it has already ended, `listener` is called soon after. Returns an
   * unsubscribe function.
   */
  onClose(listener: () => void): () => void {
    if (this.#closed) {
      let subscribed = true
      queueMicrotask(() => {
        if (subscribed) listener()
      })
      return () => {
        subscribed = false
      }
    }
    this.#closeListeners.add(listener)
    return () => this.#closeListeners.delete(listener)
  }

  close(): void {
    this.#end('the client was closed')
    this.#transport.close()
  }

  #end(reason: string): void {
    if (this.#closed) return
    this.#closed = true
    for (const pending of this.#pending.values()) {
      pending.reject(new CapabilityError('unavailable', reason))
    }
    this.#pending.clear()
    for (const listener of [...this.#closeListeners]) listener()
    this.#closeListeners.clear()
  }

  #receive(message: Incoming): void {
    if (message.kind === 'response') {
      if (typeof message.id !== 'string') return
      const pending = this.#pending.get(message.id)
      if (!pending) return
      this.#pending.delete(message.id)
      if (message.ok === false) {
        const code = message.error?.code
        pending.reject(
          isErrorCode(code)
            ? new CapabilityError(code, String(message.error?.message ?? ''))
            : new CapabilityError('internal', 'the host sent a malformed failure'),
        )
      } else if (message.ok !== true) {
        pending.reject(
          new CapabilityError(
            'internal',
            `the host answered ${pending.capability}.${pending.op} with no ok of true or false`,
          ),
        )
      } else if (message.capability === pending.capability && message.op === pending.op) {
        // Every result in the contract is an object; anything else would reach the caller
        // typed as one.
        const { result } = message
        if (typeof result === 'object' && result !== null && !Array.isArray(result)) {
          pending.resolve(result)
        } else {
          pending.reject(
            new CapabilityError(
              'internal',
              `the host answered ${pending.capability}.${pending.op} without a result object`,
            ),
          )
        }
      } else {
        pending.reject(
          new CapabilityError(
            'internal',
            `the host answered ${pending.capability}.${pending.op} with ${String(message.capability)}.${String(message.op)}`,
          ),
        )
      }
      return
    }
    // Every event's data in the contract is an object; anything else would reach a typed
    // listener as one.
    const { data } = message
    if (
      message.kind === 'event' &&
      typeof data === 'object' &&
      data !== null &&
      !Array.isArray(data)
    ) {
      const listeners = this.#listeners.get(message.topic as CapabilityTopic)
      for (const listener of [...(listeners ?? [])]) listener(data)
    }
  }
}
