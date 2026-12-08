import { fileURLToPath } from 'node:url'
import {
  CapabilityClient,
  CapabilityError,
  ControlClient,
  ControlDeniedError,
  type Input,
  memoryPair,
  type Transport,
} from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import { discoverApps } from '@studio/config/app-registry'
import { describe, expect, it } from 'vitest'
import {
  createMockHost,
  isCapabilityMessage,
  isControlMessage,
  type MockHost,
} from '../mock/host.ts'
import { DEV_PAIRING_TOKEN } from '../shared.ts'

const manifests: AppManifest[] = [
  { id: 'clock', label: 'Clock', capabilities: ['storage', 'speaker', 'camera', 'display'] },
  { id: 'weather', label: 'Weather', capabilities: ['storage'] },
  { id: 'calendar', label: 'Calendar', capabilities: [] },
]

/** Wires one end of a memory pair to a host session, checking everything the host sends. */
function attach(host: MockHost, side: 'ui' | 'remote'): Transport {
  const [client, server] = memoryPair()
  const check = side === 'ui' ? isCapabilityMessage : isControlMessage
  const session = (side === 'ui' ? host.connectUi : host.connectRemote)({
    send: (message) => {
      expect(check(message), JSON.stringify(check.errors)).toBe(true)
      server.send(message)
    },
    close: () => server.close(),
  })
  server.onMessage((message) => session.receive(message))
  return client
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const newHost = (list: readonly AppManifest[] = manifests) =>
  createMockHost({ manifests: () => list, pairingToken: DEV_PAIRING_TOKEN })

describe('mock Capability API', () => {
  it('serves what an app manifest lists and denies the rest', async () => {
    const host = newHost()
    const clock = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    await expect(clock.display.info()).resolves.toEqual({
      width: 1080,
      height: 1920,
      density: null,
      orientation: 'portrait',
    })
    const calendar = await CapabilityClient.connect(attach(host, 'ui'), 'calendar')
    await expect(calendar.camera.status()).rejects.toMatchObject({ code: 'denied' })
    const unknown = await CapabilityClient.connect(attach(host, 'ui'), 'nope')
    await expect(unknown.storage.get('a')).rejects.toBeInstanceOf(CapabilityError)
  })

  it('keeps each app storage separate', async () => {
    const host = newHost()
    const clock = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    const weather = await CapabilityClient.connect(attach(host, 'ui'), 'weather')
    await clock.storage.set('city', 'Topeka')
    await expect(clock.storage.get('city')).resolves.toBe('Topeka')
    await expect(weather.storage.get('city')).resolves.toBeNull()
    await clock.storage.remove('city')
    await expect(clock.storage.get('city')).resolves.toBeNull()
  })

  it('refuses a request whose app is not the one that said hello', async () => {
    const host = newHost()
    const transport = attach(host, 'ui')
    await CapabilityClient.connect(transport, 'weather')
    const replies: unknown[] = []
    transport.onMessage((message) => replies.push(message))
    transport.send({
      kind: 'request',
      id: '9',
      app: 'clock',
      capability: 'storage',
      op: 'get',
      args: { key: 'k' },
    })
    await tick()
    expect(replies).toEqual([
      { kind: 'response', id: '9', ok: false, error: expect.objectContaining({ code: 'denied' }) },
    ])
  })

  it('answers a malformed request with invalid', async () => {
    const host = newHost()
    const transport = attach(host, 'ui')
    await CapabilityClient.connect(transport, 'clock')
    const replies: unknown[] = []
    transport.onMessage((message) => replies.push(message))
    transport.send({
      kind: 'request',
      id: '7',
      app: 'clock',
      capability: 'speaker',
      op: 'setVolume',
      args: { level: 3 },
    })
    await tick()
    expect(replies).toEqual([
      { kind: 'response', id: '7', ok: false, error: expect.objectContaining({ code: 'invalid' }) },
    ])
  })

  it('sends speaker and camera changes to every UI as events', async () => {
    const host = newHost()
    const clock = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    const other = await CapabilityClient.connect(attach(host, 'ui'), 'calendar')
    const levels: number[] = []
    const camera: unknown[] = []
    other.on('speaker', (data) => levels.push(data.level))
    other.on('camera', (data) => camera.push(data))
    await expect(clock.speaker.setVolume(0.3)).resolves.toBe(0.3)
    await expect(clock.camera.request()).resolves.toEqual({
      available: true,
      permission: 'granted',
    })
    await tick()
    expect(levels).toEqual([0.3])
    expect(camera).toEqual([{ available: true, permission: 'granted' }])
  })
})

describe('mock Control protocol', () => {
  it('pairs with the dev token and relays input to every UI', async () => {
    const host = newHost()
    const ui = await CapabilityClient.connect(attach(host, 'ui'), 'calendar')
    const inputs: Input[] = []
    ui.onControl((input) => inputs.push(input))
    const remote = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    remote.send({ action: 'right' })
    remote.send({ action: 'openApp', app: 'closet' })
    await tick()
    await tick()
    expect(inputs).toEqual([{ action: 'right' }, { action: 'openApp', app: 'closet' }])
  })

  it('refuses a wrong token, input before pairing and another protocol version', async () => {
    const host = newHost()
    await expect(ControlClient.connect(attach(host, 'remote'), 'wrong')).rejects.toBeInstanceOf(
      ControlDeniedError,
    )
    const transport = attach(host, 'remote')
    const replies: unknown[] = []
    transport.onMessage((message) => replies.push(message))
    transport.send({ kind: 'input', input: { action: 'select' } })
    transport.send({
      kind: 'hello',
      protocol: 'control',
      version: 2,
      pairingToken: DEV_PAIRING_TOKEN,
    })
    await tick()
    expect(replies).toEqual([
      { kind: 'denied', reason: 'not-paired' },
      { kind: 'denied', reason: 'version' },
    ])
  })
})

describe('the repository manifests', () => {
  it('give the Phase 0 shell no capabilities, so the host denies it any', async () => {
    const appsDir = fileURLToPath(new URL('../../../apps', import.meta.url))
    const host = newHost(discoverApps(appsDir).map((app) => app.manifest))
    const home = await CapabilityClient.connect(attach(host, 'ui'), 'home')
    await expect(home.display.keepAwake(true)).rejects.toMatchObject({ code: 'denied' })
  })
})
