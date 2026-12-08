import type { ControlDenied, ControlHello, ControlInputMessage, Input } from './generated/glass.ts'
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
  readonly #closeListeners = new Set<(reason: ControlDeniedReason | null) => void>()
  #closed = false
  #closeReason: ControlDeniedReason | null = null

  private constructor(transport: Transport) {
    this.#transport = transport
    transport.onMessage((message) => {
      // A refusal after welcome (for example, pairing revoked) ends the session.
      if (kindOf(message) !== 'denied') return
      this.#end(reasonOf(message))
      transport.close()
    })
    transport.onClose(() => this.#end(null))
  }

  /**
   * Says hello with `pairingToken` and resolves once the mirror answers with welcome. Rejects
   * with ControlDeniedError if the mirror refuses, and with an Error if the connection ends or
   * the mirror does not answer within `timeoutMs`.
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
      const offMessage = transport.onMessage((message) => {
        const kind = kindOf(message)
        if (kind === 'welcome') {
          done()
          resolve(new ControlClient(transport))
        } else if (kind === 'denied') {
          done()
          reject(new ControlDeniedError(reasonOf(message)))
        }
      })
      const offClose = transport.onClose(() => {
        done()
        reject(new Error('the mirror closed the connection before welcome'))
      })
      const timer = setTimeout(() => {
        done()
        reject(new Error('the mirror did not answer hello'))
      }, timeoutMs)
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

  /**
   * Calls `listener` once when the session ends: with the mirror's reason if it refused the
   * remote, or null if the connection ended. If it has already ended, `listener` is called soon
   * after. Returns an unsubscribe function.
   */
  onClose(listener: (reason: ControlDeniedReason | null) => void): () => void {
    if (this.#closed) {
      const reason = this.#closeReason
      queueMicrotask(() => listener(reason))
      return () => {}
    }
    this.#closeListeners.add(listener)
    return () => this.#closeListeners.delete(listener)
  }

  close(): void {
    this.#end(null)
    this.#transport.close()
  }

  #end(reason: ControlDeniedReason | null): void {
    if (this.#closed) return
    this.#closed = true
    this.#closeReason = reason
    for (const listener of [...this.#closeListeners]) listener(reason)
    this.#closeListeners.clear()
  }
}
