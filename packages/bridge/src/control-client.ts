import type {
  ControlDenied,
  ControlHello,
  ControlInputMessage,
  ControlPhotoBegin,
  ControlPhotoFinish,
  ControlPhotoPut,
  ControlPhotoRefused,
  ControlSetting,
  Input,
  Photo,
  SettingKey,
} from './generated/glass.ts'
import { checkPhoto, fromBase64, type NewPhoto, uploadPieces } from './photos.ts'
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

export type PhotoRefusedReason = ControlPhotoRefused['reason']

/** The mirror dropped a photo the remote sent it (glass.schema.json, ControlPhotoRefused). */
export class PhotoRefusedError extends Error {
  readonly reason: PhotoRefusedReason
  constructor(reason: PhotoRefusedReason, message: string) {
    super(`the mirror refused the photo (${reason}): ${message}`)
    this.name = 'PhotoRefusedError'
    this.reason = reason
  }
}

const refusedReasons = {
  invalid: true,
  busy: true,
  storage: true,
} satisfies Record<PhotoRefusedReason, true>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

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
  /** The uploads the mirror has not answered yet, by upload id. */
  readonly #uploads = new Map<
    string,
    { resolve: (photo: Photo) => void; reject: (e: Error) => void }
  >()
  readonly #photoListeners = new Set<(photo: Photo, jpeg: Uint8Array) => void>()
  #closed = false
  #nextUpload = 1

  private constructor(transport: Transport) {
    this.#transport = transport
    // After welcome the host sends the remote only the answers to its uploads and the photos the
    // mirror sends it (glass.schema.json, ControlDenied).
    transport.onMessage((message) => this.#receive(message))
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
   * Sends a photo to the mirror, in pieces, and resolves with it once the mirror keeps it. Rejects
   * with a RangeError, before sending anything, for a photo over the contract's sizes; with
   * PhotoRefusedError when the mirror drops it; and with an Error when the session ends first.
   */
  sendPhoto(photo: NewPhoto): Promise<Photo> {
    if (this.#closed) return Promise.reject(new Error('the remote is not connected to the mirror'))
    try {
      checkPhoto(photo)
    } catch (error) {
      return Promise.reject(error)
    }
    const upload = `u${this.#nextUpload++}`
    const kept = new Promise<Photo>((resolve, reject) =>
      this.#uploads.set(upload, { resolve, reject }),
    )
    const { full, thumbnail, width, height, taken } = photo
    const begin: ControlPhotoBegin = {
      kind: 'photoBegin',
      start: { upload, bytes: full.length, thumbnailBytes: thumbnail.length, width, height, taken },
    }
    this.#transport.send(begin)
    for (const piece of uploadPieces(photo)) {
      const put: ControlPhotoPut = { kind: 'photoPut', put: { upload, ...piece } }
      this.#transport.send(put)
    }
    const finish: ControlPhotoFinish = { kind: 'photoFinish', upload }
    this.#transport.send(finish)
    return kept
  }

  /**
   * Calls `listener` with each photo the mirror sends the phone (photos.send): the photo and its
   * full JPEG. Returns an unsubscribe function.
   */
  onPhoto(listener: (photo: Photo, jpeg: Uint8Array) => void): () => void {
    this.#photoListeners.add(listener)
    return () => this.#photoListeners.delete(listener)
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

  /**
   * The host's messages after welcome. What this client acts on, their kind, upload id, reason and
   * data, is checked first; a photo is passed on as the host sent it, as CapabilityClient passes on
   * its results.
   */
  #receive(message: unknown): void {
    if (!isObject(message)) return
    const { kind, upload } = message
    if (kind === 'photoSaved' || kind === 'photoRefused') {
      const pending = typeof upload === 'string' ? this.#uploads.get(upload) : undefined
      if (pending === undefined) return
      this.#uploads.delete(upload as string)
      if (kind === 'photoSaved' && isObject(message.photo)) {
        pending.resolve(message.photo as unknown as Photo)
      } else {
        const reason =
          typeof message.reason === 'string' && Object.hasOwn(refusedReasons, message.reason)
            ? (message.reason as PhotoRefusedReason)
            : 'invalid'
        pending.reject(new PhotoRefusedError(reason, String(message.message ?? '')))
      }
    } else if (kind === 'photo' && isObject(message.photo) && typeof message.data === 'string') {
      let jpeg: Uint8Array
      try {
        jpeg = fromBase64(message.data)
      } catch {
        return
      }
      const photo = message.photo as unknown as Photo
      for (const listener of [...this.#photoListeners]) listener(photo, jpeg)
    }
  }

  #end(): void {
    if (this.#closed) return
    this.#closed = true
    for (const { reject } of this.#uploads.values()) {
      reject(new Error('the connection to the mirror ended before it kept the photo'))
    }
    this.#uploads.clear()
    for (const listener of [...this.#closeListeners]) listener()
    this.#closeListeners.clear()
  }
}
