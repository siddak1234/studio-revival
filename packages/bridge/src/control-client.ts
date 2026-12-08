import type {
  ControlDenied,
  ControlHello,
  ControlInputMessage,
  ControlMessage,
  Input,
} from './generated/glass.ts'
import type { Transport } from './transport.ts'

export class ControlDeniedError extends Error {
  readonly reason: ControlDenied['reason']
  constructor(reason: ControlDenied['reason']) {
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

  private constructor(transport: Transport) {
    this.#transport = transport
  }

  static connect(
    transport: Transport,
    pairingToken: string,
    timeoutMs = 5000,
  ): Promise<ControlClient> {
    return new Promise((resolve, reject) => {
      const off = transport.onMessage((raw) => {
        const message = raw as ControlMessage
        if (message.kind !== 'welcome' && message.kind !== 'denied') return
        clearTimeout(timer)
        off()
        if (message.kind === 'welcome') resolve(new ControlClient(transport))
        else reject(new ControlDeniedError(message.reason))
      })
      const timer = setTimeout(() => {
        off()
        reject(new Error('the mirror did not answer hello'))
      }, timeoutMs)
      const hello: ControlHello = { kind: 'hello', protocol: 'control', version: 1, pairingToken }
      transport.send(hello)
    })
  }

  send(input: Input): void {
    const message: ControlInputMessage = { kind: 'input', input }
    this.#transport.send(message)
  }

  close(): void {
    this.#transport.close()
  }
}
