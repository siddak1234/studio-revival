import { readFileSync } from 'node:fs'
import Ajv2020 from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import { generate, OUTPUT } from '../scripts/gen-types.ts'
import { CapabilityClient, CapabilityError } from '../src/capability-client.ts'
import { ControlClient, ControlDeniedError } from '../src/control-client.ts'
import { memoryPair, type Transport } from '../src/transport.ts'

const schema = JSON.parse(
  readFileSync(new URL('../contracts/glass.schema.json', import.meta.url), 'utf8'),
) as object
const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true })
ajv.addSchema(schema)
const isCapability = ajv.compile({ $ref: 'glass.schema.json#/$defs/CapabilityMessage' })
const isControl = ajv.compile({ $ref: 'glass.schema.json#/$defs/ControlMessage' })

/** A valid result for each operation, keyed `capability.op`. */
const results: Record<string, unknown> = {
  'camera.status': { available: true, permission: 'prompt' },
  'camera.request': { available: true, permission: 'granted' },
  'mic.status': { available: false, permission: 'denied' },
  'mic.request': { available: true, permission: 'granted' },
  'display.info': { width: 1080, height: 1920, density: null, orientation: 'portrait' },
  'display.keepAwake': { on: true },
  'storage.get': { value: null },
  'storage.set': {},
  'storage.remove': {},
  'speaker.getVolume': { level: 0.5 },
  'speaker.setVolume': { level: 0.4 },
}
const response = (key: string) => {
  const [capability, op] = key.split('.')
  return { kind: 'response', id: '1', ok: true, capability, op, result: results[key] }
}

describe('glass.schema.json', () => {
  it('generated TypeScript is up to date (run `pnpm gen` after editing the schema)', async () => {
    expect(readFileSync(OUTPUT, 'utf8')).toBe(await generate())
  })

  it.each([
    { kind: 'hello', protocol: 'capability', version: 1, app: 'home' },
    { kind: 'welcome', version: 1 },
    { kind: 'request', id: '1', app: 'clock', capability: 'camera', op: 'status' },
    {
      kind: 'request',
      id: '2',
      app: 'home',
      capability: 'display',
      op: 'keepAwake',
      args: { on: true },
    },
    {
      kind: 'request',
      id: '3',
      app: 'clock',
      capability: 'storage',
      op: 'set',
      args: { key: 'tz', value: 'UTC' },
    },
    {
      kind: 'request',
      id: '4',
      app: 'home',
      capability: 'speaker',
      op: 'setVolume',
      args: { level: 0.4 },
    },
    { kind: 'response', id: '6', ok: false, error: { code: 'denied', message: 'not in manifest' } },
    { kind: 'event', topic: 'control', data: { action: 'select' } },
    { kind: 'event', topic: 'control', data: { action: 'openApp', app: 'closet' } },
    { kind: 'event', topic: 'speaker', data: { level: 0.5 } },
  ])('accepts capability message %#', (message) => {
    expect(isCapability(message), JSON.stringify(isCapability.errors)).toBe(true)
  })

  it.each(Object.keys(results))('accepts the %s response with its own result', (key) => {
    expect(isCapability(response(key)), JSON.stringify(isCapability.errors)).toBe(true)
  })

  it.each([
    [
      { kind: 'request', id: '1', app: 'clock', capability: 'camera', op: 'keepAwake' },
      'op from another capability',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'clock',
        capability: 'speaker',
        op: 'setVolume',
        args: { level: 2 },
      },
      'volume above 1',
    ],
    [{ kind: 'request', id: '1', app: 'Clock!', capability: 'camera', op: 'status' }, 'bad app id'],
    [
      { kind: 'request', id: '1', app: 'clock', capability: 'camera', op: 'status', extra: 1 },
      'unknown field',
    ],
    [{ kind: 'event', topic: 'control', data: { action: 'teleport' } }, 'unknown action'],
    [{ kind: 'hello', protocol: 'capability', version: 2, app: 'home' }, 'unknown version'],
    [{ ...response('display.info'), result: {} }, 'display.info answered with an empty result'],
    [{ ...response('camera.status'), result: { on: true } }, "another op's result"],
    [{ ...response('storage.get'), result: { level: 0.5 } }, "another capability's result"],
    [
      { kind: 'response', id: '1', ok: true, result: { available: true, permission: 'prompt' } },
      'no capability and op echoed',
    ],
    [{ ...response('camera.status'), op: 'keepAwake' }, 'op that does not exist for camera'],
  ])('rejects capability message %# (%s)', (message, reason) => {
    expect(isCapability(message), reason).toBe(false)
  })

  it.each([
    { kind: 'hello', protocol: 'control', version: 1, pairingToken: 'abc' },
    { kind: 'input', input: { action: 'volumeUp' } },
    { kind: 'input', input: { action: 'openApp', app: 'closet' } },
    { kind: 'denied', reason: 'bad-token' },
  ])('accepts control message %#', (message) => {
    expect(isControl(message), JSON.stringify(isControl.errors)).toBe(true)
  })

  it('rejects a control input without a known action', () => {
    expect(isControl({ kind: 'input', input: { action: 'swipe' } })).toBe(false)
  })

  it('has no host-to-remote state message: the remote board shows only "Connected"', () => {
    expect(isControl({ kind: 'state', app: 'home', volume: 0.5 })).toBe(false)
  })
})

/**
 * A minimal host for client tests. It answers hello, answers each request with its operation's
 * result (or `answer`'s override), and checks everything it receives and sends against the schema.
 */
function fakeHost(
  host: Transport,
  options: { denied?: string; answer?: (key: string) => string } = {},
) {
  const received: unknown[] = []
  const send = (message: unknown) => {
    expect(isCapability(message), JSON.stringify(isCapability.errors)).toBe(true)
    host.send(message)
  }
  host.onMessage((message) => {
    received.push(message)
    expect(isCapability(message), JSON.stringify(isCapability.errors)).toBe(true)
    const m = message as { kind: string; id?: string; capability?: string; op?: string }
    if (m.kind === 'hello') send({ kind: 'welcome', version: 1 })
    if (m.kind !== 'request') return
    if (m.capability === options.denied) {
      send({ kind: 'response', id: m.id, ok: false, error: { code: 'denied', message: 'no' } })
      return
    }
    const key = `${m.capability}.${m.op}`
    send({ ...response(options.answer ? options.answer(key) : key), id: m.id })
  })
  return received
}

describe('CapabilityClient', () => {
  it('says hello, sends valid requests and resolves each result', async () => {
    const [ui, host] = memoryPair()
    const received = fakeHost(host)
    const client = await CapabilityClient.connect(ui, 'closet')
    await expect(client.camera.status()).resolves.toEqual(results['camera.status'])
    await expect(client.display.info()).resolves.toEqual(results['display.info'])
    await expect(client.storage.get('k')).resolves.toBeNull()
    await expect(client.speaker.setVolume(0.4)).resolves.toBe(0.4)
    expect(received[0]).toEqual({
      kind: 'hello',
      protocol: 'capability',
      version: 1,
      app: 'closet',
    })
    expect(received[1]).toMatchObject({
      kind: 'request',
      app: 'closet',
      capability: 'camera',
      op: 'status',
    })
  })

  it('rejects with CapabilityError when the host denies', async () => {
    const [ui, host] = memoryPair()
    fakeHost(host, { denied: 'mic' })
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.mic.request()).rejects.toMatchObject({ code: 'denied' })
  })

  it('rejects an answer that echoes another operation than the request', async () => {
    const [ui, host] = memoryPair()
    fakeHost(host, { answer: (key) => (key === 'display.info' ? 'display.keepAwake' : key) })
    const client = await CapabilityClient.connect(ui, 'home')
    const error = await client.display.info().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CapabilityError)
    expect(error).toMatchObject({ code: 'internal' })
  })

  it('delivers relayed remote input to onControl', async () => {
    const [ui, host] = memoryPair()
    fakeHost(host)
    const client = await CapabilityClient.connect(ui, 'home')
    const inputs: unknown[] = []
    client.onControl((input) => inputs.push(input))
    host.send({ kind: 'event', topic: 'control', data: { action: 'home' } })
    await new Promise((r) => setTimeout(r, 0))
    expect(inputs).toEqual([{ action: 'home' }])
  })
})

describe('ControlClient', () => {
  it('pairs on welcome and sends valid input', async () => {
    const [remote, host] = memoryPair()
    const received: unknown[] = []
    host.onMessage((message) => {
      received.push(message)
      expect(isControl(message), JSON.stringify(isControl.errors)).toBe(true)
      if ((message as { kind: string }).kind === 'hello') host.send({ kind: 'welcome', version: 1 })
    })
    const client = await ControlClient.connect(remote, 'token')
    client.send({ action: 'openApp', app: 'closet' })
    await new Promise((r) => setTimeout(r, 0))
    expect(received[1]).toEqual({ kind: 'input', input: { action: 'openApp', app: 'closet' } })
  })

  it('rejects when the mirror denies the token', async () => {
    const [remote, host] = memoryPair()
    host.onMessage(() => host.send({ kind: 'denied', reason: 'bad-token' }))
    await expect(ControlClient.connect(remote, 'wrong')).rejects.toBeInstanceOf(ControlDeniedError)
  })
})
