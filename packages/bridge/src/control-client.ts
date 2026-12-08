import type {
  ControlDenied,
  ControlHello,
  ControlInputMessage,
  ControlSetting,
  Input,
  SettingKey,
} from './generated/glass.ts'
import type { Transport } from './transport.ts'

export type ControlDeniedReason = ControlDenied['reason']

const deniedReasons = {
  'bad-token': true,
  version: true,
  invalid: true,
  'not-paired': true,
} satisfies Record<ControlDeniedReason, true>

const asReason = (reason: unknown): ControlDeniedReason =>
  typeof reason === 'string' && Object.hasOwn(deniedReasons, reason)
    ? (reason as ControlDeniedReason)
    : 'invalid'

const kindOf = (message: unknown): unknown =>
  typeof message === 'object' && message !== null ? (message as { kind?: unknown }).kind : undefined

const reasonOf = (message: unknown): ControlDeniedReason =>
  asReason((message as { reason?: unknown }).reason)

export class ControlDeniedError extends Error {
  readonly reason: ControlDeniedReason
  constructor(reason: ControlDeniedReason) {
    super(`the mirror refused the remote: ${reason}`)
    this.name = 'ControlDeniedError'
    this.reason = reason
  }
}

/**
 * The phone remote's side of the Control protocol (plan p. 6): it pairs with a token from the
 * QR code shown on the mirror, then sends input. The remote is the primary input, since the
 * glass has no touchscreen.
 */
export class ControlClient {
  readonly #transport: Transport
  readonly #closeListeners = new Set<() => void>()
  #closed = false

  private constructor(transport: Transport) {
    this.#transport = transport
    // After welcome the contract has nothing for the host to send the remote.
    transport.onClose(() => this.#end())
  }

  /**
   * Says hello with `pairingToken` and resolves once the mirror answers with welcome. Rejects
   * with ControlDeniedError if the mirror refuses, and with an Error if the connection ends or
   * the mirror does not answer within `timeoutMs`. It owns `transport` until then: when it
   * rejects, the transport is closed.
   */
  static connect(
    transport: Transport,
    pairingToken: string,
    timeoutMs = 5000,
  ): Promise<ControlClient> {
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
      const offMessage = transport.onMessage((message) => {
        const kind = kindOf(message)
        if (kind === 'welcome') {
          done()
          resolve(new ControlClient(transport))
        } else if (kind === 'denied') {
          fail(new ControlDeniedError(reasonOf(message)))
        }
      })
      const offClose = transport.onClose(() =>
        fail(new Error('the mirror closed the connection before welcome')),
      )
      const timer = setTimeout(() => fail(new Error('the mirror did not answer hello')), timeoutMs)
      const hello: ControlHello = { kind: 'hello', protocol: 'control', version: 1, pairingToken }
      transport.send(hello)
    })
  }

  /** Sends one input. Throws once the session has ended (see onClose). */
  send(input: Input): void {
    if (this.#closed) throw new Error('the remote is not connected to the mirror')
    const message: ControlInputMessage = { kind: 'input', input }
    this.#transport.send(message)
  }

  /** Writes one of the mirror's settings, or clears it with null. Throws once the session has ended. */
  setSetting(key: SettingKey, value: string | null): void {
    if (this.#closed) throw new Error('the remote is not connected to the mirror')
    const message: ControlSetting = { kind: 'setting', key, value }
    this.#transport.send(message)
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
    this.#end()
    this.#transport.close()
  }

  #end(): void {
    if (this.#closed) return
    this.#closed = true
    for (const listener of [...this.#closeListeners]) listener()
    this.#closeListeners.clear()
  }
}
