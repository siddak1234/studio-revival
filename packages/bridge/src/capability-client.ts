import type {
  CapabilityEvent,
  CapabilityFailure,
  CapabilityHello,
  CapabilityMessage,
  CapabilityRequest,
  CapabilitySuccess,
  Input,
} from './generated/glass.ts'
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

export class CapabilityError extends Error {
  readonly code: CapabilityErrorCode
  constructor(code: CapabilityErrorCode, message: string) {
    super(message)
    this.name = 'CapabilityError'
    this.code = code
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
  #nextId = 1

  private constructor(transport: Transport, app: string) {
    this.#transport = transport
    this.app = app
    transport.onMessage((message) => this.#receive(message as CapabilityMessage))
  }

  /** Says hello for `app` and resolves once the host answers with welcome. */
  static connect(transport: Transport, app: string, timeoutMs = 5000): Promise<CapabilityClient> {
    return new Promise((resolve, reject) => {
      const off = transport.onMessage((message) => {
        if ((message as { kind?: unknown }).kind !== 'welcome') return
        clearTimeout(timer)
        off()
        resolve(new CapabilityClient(transport, app))
      })
      const timer = setTimeout(() => {
        off()
        reject(new Error('the capability host did not answer hello'))
      }, timeoutMs)
      const hello: CapabilityHello = { kind: 'hello', protocol: 'capability', version: 1, app }
      transport.send(hello)
    })
  }

  /**
   * Sends one request; resolves with its result or rejects with a CapabilityError. An answer
   * that echoes another capability or op than the request's is rejected as `internal`.
   */
  call<C extends CapabilityCall>(call: C): Promise<CapabilityResult<C>> {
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

  close(): void {
    for (const pending of this.#pending.values()) {
      pending.reject(new CapabilityError('unavailable', 'the client was closed'))
    }
    this.#pending.clear()
    this.#transport.close()
  }

  #receive(message: CapabilityMessage): void {
    if (message.kind === 'response') {
      const pending = this.#pending.get(message.id)
      if (!pending) return
      this.#pending.delete(message.id)
      if (!message.ok) {
        pending.reject(new CapabilityError(message.error.code, message.error.message))
      } else if (message.capability !== pending.capability || message.op !== pending.op) {
        pending.reject(
          new CapabilityError(
            'internal',
            `the host answered ${pending.capability}.${pending.op} with ${message.capability}.${message.op}`,
          ),
        )
      } else {
        pending.resolve(message.result)
      }
      return
    }
    if (message.kind === 'event') {
      for (const listener of this.#listeners.get(message.topic) ?? []) listener(message.data)
    }
  }
}
