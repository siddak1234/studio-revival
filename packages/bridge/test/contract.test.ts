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
    { kind: 'response', id: '1', ok: true, result: { available: true, permission: 'prompt' } },
    { kind: 'response', id: '2', ok: true, result: { on: true } },
    { kind: 'response', id: '5', ok: true, result: {} },
    { kind: 'response', id: '6', ok: false, error: { code: 'denied', message: 'not in manifest' } },
    { kind: 'event', topic: 'control', data: { action: 'select' } },
    { kind: 'event', topic: 'control', data: { action: 'openApp', app: 'closet' } },
    { kind: 'event', topic: 'speaker', data: { level: 0.5 } },
  ])('accepts capability message %#', (message) => {
    expect(isCapability(message), JSON.stringify(isCapability.errors)).toBe(true)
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

/** A minimal host for client tests: answers hello, echoes a fixed result, validates everything it receives. */
function fakeHost(host: Transport, deniedCapability?: string) {
  const received: unknown[] = []
  host.onMessage((message) => {
    received.push(message)
    expect(isCapability(message), JSON.stringify(isCapability.errors)).toBe(true)
    const m = message as { kind: string; id?: string; capability?: string }
    if (m.kind === 'hello') host.send({ kind: 'welcome', version: 1 })
    if (m.kind === 'request' && m.capability === deniedCapability) {
      host.send({ kind: 'response', id: m.id, ok: false, error: { code: 'denied', message: 'no' } })
    } else if (m.kind === 'request') {
      host.send({
        kind: 'response',
        id: m.id,
        ok: true,
        result: { available: true, permission: 'granted' },
      })
    }
  })
  return received
}

describe('CapabilityClient', () => {
  it('says hello, sends valid requests and resolves results', async () => {
    const [ui, host] = memoryPair()
    const received = fakeHost(host)
    const client = await CapabilityClient.connect(ui, 'closet')
    await expect(client.camera.status()).resolves.toEqual({
      available: true,
      permission: 'granted',
    })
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
    fakeHost(host, 'mic')
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.mic.request()).rejects.toBeInstanceOf(CapabilityError)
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
