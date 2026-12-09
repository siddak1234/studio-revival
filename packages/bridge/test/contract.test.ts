import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import type { AddressInfo } from 'node:net'
import type { AppManifest } from '@studio/config/app-manifest'
import Ajv2020 from 'ajv/dist/2020.js'
import { describe, expect, it, vi } from 'vitest'
import { generate, OUTPUT } from '../scripts/gen-types.ts'
import {
  CapabilityClient,
  CapabilityDeniedError,
  CapabilityError,
} from '../src/capability-client.ts'
import { ControlClient, ControlDeniedError } from '../src/control-client.ts'
import type { CapabilityRequest } from '../src/generated/glass.ts'
import { MESSAGE_LIMITS } from '../src/limits.ts'
import { connectWebSocket, memoryPair, type Transport } from '../src/transport.ts'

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
  'settings.get': { key: 'calendarLink', value: null },
  'calendar.feed': { text: 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n' },
  'photos.list': {
    photos: [
      { id: '2', taken: '2026-12-08T17:41:00Z', source: 'mirror', width: 1080, height: 1440 },
      { id: '1', taken: '2026-12-07T09:00:00Z', source: 'phone', width: 4032, height: 3024 },
    ],
  },
  'photos.get': { id: '1', part: 'thumbnail', data: '/9j/' },
  'photos.begin': {},
  'photos.put': {},
  'photos.finish': {
    id: '3',
    taken: '2026-12-08T17:42:00Z',
    source: 'mirror',
    width: 1080,
    height: 1440,
  },
  'photos.send': { phones: 1 },
  'pairing.status': {
    link: 'http://192.168.1.20:7070/?mirror=ws%3A%2F%2F192.168.1.20%3A7071%2Fremote&token=x',
    phones: 0,
  },
}

/** A photo kept on the mirror, as the contract writes one. */
const kept = results['photos.finish'] as Record<string, unknown>

/** An upload's opening and one of its pieces, at their largest. */
const start = {
  upload: 'u'.repeat(64),
  bytes: 6_291_456,
  thumbnailBytes: 131_072,
  width: 16_384,
  height: 16_384,
  taken: '2026-12-08T17:41:00Z',
}
const piece = { upload: 'u1', part: 'full', offset: 6_291_455, data: 'A'.repeat(16_384) }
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
    { kind: 'denied', reason: 'version' },
    { kind: 'denied', reason: 'invalid' },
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
    {
      kind: 'response',
      id: '7',
      ok: false,
      error: { code: 'internal', message: 'x'.repeat(1024) },
    },
    { kind: 'event', topic: 'control', data: { action: 'select' } },
    { kind: 'event', topic: 'control', data: { action: 'openApp', app: 'closet' } },
    { kind: 'event', topic: 'speaker', data: { level: 0.5 } },
    {
      kind: 'request',
      id: '5',
      app: 'calendar',
      capability: 'settings',
      op: 'get',
      args: { key: 'calendarLink' },
    },
    { kind: 'request', id: '8', app: 'calendar', capability: 'calendar', op: 'feed' },
    {
      kind: 'event',
      topic: 'settings',
      data: { key: 'calendarLink', value: 'https://example.com/a.ics' },
    },
    { kind: 'event', topic: 'settings', data: { key: 'calendarLink', value: null } },
    { kind: 'request', id: '9', app: 'photos', capability: 'photos', op: 'list' },
    {
      kind: 'request',
      id: '10',
      app: 'photos',
      capability: 'photos',
      op: 'get',
      args: { id: '1', part: 'full' },
    },
    { kind: 'request', id: '11', app: 'camera', capability: 'photos', op: 'begin', args: start },
    { kind: 'request', id: '12', app: 'camera', capability: 'photos', op: 'put', args: piece },
    {
      kind: 'request',
      id: '13',
      app: 'camera',
      capability: 'photos',
      op: 'finish',
      args: { upload: 'u1' },
    },
    {
      kind: 'request',
      id: '14',
      app: 'photos',
      capability: 'photos',
      op: 'send',
      args: { id: '1' },
    },
    { kind: 'event', topic: 'photos', data: kept },
    { kind: 'request', id: '15', app: 'home', capability: 'pairing', op: 'status' },
    response('pairing.status'),
    { kind: 'event', topic: 'pairing', data: { link: null, phones: 1 } },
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
    [{ kind: 'hello', protocol: 'capability', version: 1, app: 'a'.repeat(65) }, 'app id over 64'],
    [
      {
        ...response('display.info'),
        result: { ...(results['display.info'] as object), density: 0 },
      },
      'a density of 0',
    ],
    [{ kind: 'denied', reason: 'bad-token' }, "a refusal reason of the Control protocol's"],
    [
      {
        kind: 'request',
        id: '1',
        app: 'calendar',
        capability: 'settings',
        op: 'get',
        args: { key: 'theme' },
      },
      'a setting the host does not keep',
    ],
    [
      { kind: 'request', id: '1', app: 'calendar', capability: 'calendar', op: 'feed', args: {} },
      'arguments to calendar.feed, which takes none',
    ],
    [
      { ...response('calendar.feed'), result: { text: 'x'.repeat(4_194_305) } },
      'a calendar feed past 4,194,304 characters',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'camera',
        capability: 'photos',
        op: 'put',
        args: { ...piece, data: 'A'.repeat(16_385) },
      },
      'a piece past 16,384 characters',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'camera',
        capability: 'photos',
        op: 'put',
        args: { ...piece, data: 'not base64!' },
      },
      'a piece that is not base64',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'camera',
        capability: 'photos',
        op: 'begin',
        args: { ...start, bytes: 6_291_457 },
      },
      'a photo past 6 MiB',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'camera',
        capability: 'photos',
        op: 'begin',
        args: { ...start, taken: '2026-12-08 17:41' },
      },
      'a time that is not a Timestamp',
    ],
    [
      {
        kind: 'request',
        id: '1',
        app: 'camera',
        capability: 'photos',
        op: 'begin',
        args: { ...start, upload: 'u/1' },
      },
      'an upload id outside its pattern',
    ],
    [
      { ...response('photos.list'), result: { photos: Array(10_001).fill(kept) } },
      'a list past 10,000 photos',
    ],
    [
      { ...response('photos.get'), result: { id: '1', part: 'small', data: '' } },
      'an unknown part',
    ],
    [{ kind: 'event', topic: 'photos', data: { ...kept, source: 'cloud' } }, 'an unknown source'],
    [
      { kind: 'event', topic: 'pairing', data: { link: null, phones: -1 } },
      'a negative phone count',
    ],
    [
      { ...response('pairing.status'), result: { link: 'x'.repeat(2049), phones: 0 } },
      'a link past 2,048 characters',
    ],
    [
      { kind: 'request', id: '16', app: 'home', capability: 'pairing', op: 'status', args: {} },
      'arguments pairing.status does not take',
    ],
    [
      {
        kind: 'response',
        id: '1',
        ok: false,
        error: { code: 'internal', message: 'x'.repeat(1025) },
      },
      'an error message over 1024 characters',
    ],
    [
      { kind: 'event', topic: 'control', data: { action: 'openApp', app: 'photos' } },
      'open Photos',
    ],
  ])('rejects capability message %# (%s)', (message, reason) => {
    expect(isCapability(message), reason).toBe(false)
  })

  it.each([
    { kind: 'hello', protocol: 'control', version: 1, pairingToken: 'abc' },
    { kind: 'input', input: { action: 'volumeUp' } },
    { kind: 'input', input: { action: 'openApp', app: 'closet' } },
    { kind: 'denied', reason: 'bad-token' },
    { kind: 'denied', reason: 'invalid' },
    { kind: 'setting', key: 'calendarLink', value: 'https://example.com/a.ics' },
    { kind: 'setting', key: 'calendarLink', value: null },
    { kind: 'photoBegin', start },
    { kind: 'photoPut', put: piece },
    { kind: 'photoFinish', upload: 'u1' },
    { kind: 'photoSaved', upload: 'u1', photo: kept },
    { kind: 'photoRefused', upload: 'u1', reason: 'busy', message: 'another upload is open' },
    { kind: 'photo', photo: kept, data: '/9j/' },
  ])('accepts control message %#', (message) => {
    expect(isControl(message), JSON.stringify(isControl.errors)).toBe(true)
  })

  it('rejects a control input without a known action', () => {
    expect(isControl({ kind: 'input', input: { action: 'swipe' } })).toBe(false)
  })

  it.each([
    [{ kind: 'setting', key: 'calendarLink', value: '' }, 'an empty link: null clears it'],
    [{ kind: 'setting', key: 'calendarLink', value: 'x'.repeat(301) }, 'a link past 300'],
    [{ kind: 'setting', key: 'theme', value: 'dark' }, 'a setting the host does not keep'],
    [{ kind: 'setting', key: 'calendarLink' }, 'no value'],
    [
      { kind: 'photoBegin', start: { ...start, thumbnailBytes: 131_073 } },
      'a thumbnail past 128 KiB',
    ],
    [{ kind: 'photoPut', put: { ...piece, offset: -1 } }, 'a negative offset'],
    [{ kind: 'photoRefused', upload: 'u1', reason: 'full', message: '' }, 'an unknown reason'],
    [{ kind: 'photo', photo: kept, data: 'A'.repeat(8_388_609) }, 'a photo past 6 MiB'],
  ])('rejects control message %# (%s)', (message, reason) => {
    expect(isControl(message), reason).toBe(false)
  })

  it("opens only Closet from the remote, the board's one app button", () => {
    expect(isControl({ kind: 'input', input: { action: 'openApp', app: 'closet' } })).toBe(true)
    expect(isControl({ kind: 'input', input: { action: 'openApp', app: 'photos' } })).toBe(false)
  })

  it('has no host-to-remote state message: the remote board shows only "Connected"', () => {
    expect(isControl({ kind: 'state', app: 'home', volume: 0.5 })).toBe(false)
    // The host sends the remote welcome and denied, the answers to its uploads (photoSaved,
    // photoRefused) and the photos the mirror sends it (photo); every other message is the remote's.
    const control = (schema as { $defs: Record<string, { oneOf?: Array<{ $ref: string }> }> }).$defs
      .ControlMessage
    expect(control?.oneOf?.map((variant) => variant.$ref)).toEqual([
      '#/$defs/ControlHello',
      '#/$defs/ControlInputMessage',
      '#/$defs/Welcome',
      '#/$defs/ControlDenied',
      '#/$defs/ControlSetting',
      '#/$defs/ControlPhotoBegin',
      '#/$defs/ControlPhotoPut',
      '#/$defs/ControlPhotoFinish',
      '#/$defs/ControlPhotoSaved',
      '#/$defs/ControlPhotoRefused',
      '#/$defs/ControlPhoto',
    ])
  })

  it("states each path's message limit, the numbers in MESSAGE_LIMITS that the hosts enforce", () => {
    const description = (schema as { description: string }).description
    const bytes = (n: number) => `${n.toLocaleString('en-US')} bytes`
    expect(description).toContain(`${bytes(MESSAGE_LIMITS.ui)} on /ui`)
    expect(description).toContain(`${bytes(MESSAGE_LIMITS.remote)} on /remote`)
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

/** A photo to send: two JPEGs' worth of bytes, the full one in two pieces. */
const newPhoto = {
  full: new Uint8Array(20_000).fill(1),
  thumbnail: new Uint8Array(100).fill(2),
  width: 1080,
  height: 1440,
  taken: '2026-12-08T17:42:00Z',
}

describe('CapabilityClient', () => {
  it('lists, gets, adds in pieces and sends photos, each message by the schema', async () => {
    const [ui, host] = memoryPair()
    const received = fakeHost(host) as Array<{ kind: string; op?: string; args?: object }>
    const client = await CapabilityClient.connect(ui, 'camera')
    await expect(client.photos.list()).resolves.toEqual(
      (results['photos.list'] as { photos: unknown[] }).photos,
    )
    await expect(client.photos.get('1', 'thumbnail')).resolves.toEqual(
      Uint8Array.from([0xff, 0xd8, 0xff]),
    )
    await expect(client.photos.add(newPhoto)).resolves.toEqual(kept)
    await expect(client.photos.send('1')).resolves.toBe(1)
    const requests = received.filter((m) => m.kind === 'request')
    expect(requests.map((m) => m.op)).toEqual([
      'list',
      'get',
      'begin',
      'put',
      'put',
      'put',
      'finish',
      'send',
    ])
    expect(requests[2]?.args).toEqual({
      upload: 'u1',
      bytes: 20_000,
      thumbnailBytes: 100,
      width: 1080,
      height: 1440,
      taken: '2026-12-08T17:42:00Z',
    })
    expect(requests.slice(3, 6).map((m) => m.args)).toMatchObject([
      { upload: 'u1', part: 'thumbnail', offset: 0 },
      { upload: 'u1', part: 'full', offset: 0 },
      { upload: 'u1', part: 'full', offset: 12_288 },
    ])
  })

  it('refuses a photo over the limits before it sends any of it', async () => {
    const [ui, host] = memoryPair()
    const received = fakeHost(host) as Array<{ kind: string }>
    const client = await CapabilityClient.connect(ui, 'camera')
    const huge = { ...newPhoto, full: new Uint8Array(6_291_457) }
    await expect(client.photos.add(huge)).rejects.toBeInstanceOf(RangeError)
    expect(received.filter((m) => m.kind === 'request')).toEqual([])
  })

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
  /** A mirror that keeps the first photo, refuses every other, and checks each message. */
  function keeping(host: Transport) {
    const received: Array<{ kind: string; upload?: string }> = []
    host.onMessage((message) => {
      expect(isControl(message), JSON.stringify(isControl.errors)).toBe(true)
      const m = message as { kind: string; upload?: string }
      received.push(m)
      if (m.kind === 'hello') host.send({ kind: 'welcome', version: 1 })
      if (m.kind !== 'photoFinish') return
      const answer =
        m.upload === 'u1'
          ? { kind: 'photoSaved', upload: 'u1', photo: kept }
          : { kind: 'photoRefused', upload: m.upload, reason: 'storage', message: 'full' }
      expect(isControl(answer), JSON.stringify(isControl.errors)).toBe(true)
      host.send(answer)
    })
    return received
  }

  it('sends a photo in pieces, resolving once the mirror keeps it and rejecting when it refuses', async () => {
    const [remote, host] = memoryPair()
    const received = keeping(host)
    const client = await ControlClient.connect(remote, 'token')
    await expect(client.sendPhoto(newPhoto)).resolves.toEqual(kept)
    await expect(client.sendPhoto(newPhoto)).rejects.toMatchObject({
      name: 'PhotoRefusedError',
      reason: 'storage',
    })
    expect(received.map((m) => m.kind)).toEqual([
      'hello',
      ...['photoBegin', 'photoPut', 'photoPut', 'photoPut', 'photoFinish'],
      ...['photoBegin', 'photoPut', 'photoPut', 'photoPut', 'photoFinish'],
    ])
    await expect(client.sendPhoto({ ...newPhoto, width: 0 })).rejects.toBeInstanceOf(RangeError)
    expect(received).toHaveLength(11)
  })

  it('hands on each photo the mirror sends, and rejects an unanswered one when the session ends', async () => {
    const [remote, host] = memoryPair()
    host.onMessage((message) => {
      if ((message as { kind: string }).kind === 'hello') host.send({ kind: 'welcome', version: 1 })
    })
    const client = await ControlClient.connect(remote, 'token')
    const got: unknown[] = []
    client.onPhoto((photo, jpeg) => got.push([photo, jpeg]))
    host.send({ kind: 'photo', photo: kept, data: '/9j/' })
    await tick()
    expect(got).toEqual([[kept, Uint8Array.from([0xff, 0xd8, 0xff])]])
    const pending = client.sendPhoto(newPhoto)
    host.close()
    await expect(pending).rejects.toThrow(
      'the connection to the mirror ended before it kept the photo',
    )
    await expect(client.sendPhoto(newPhoto)).rejects.toThrow('not connected')
  })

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

  it('sends a valid setting, and null to clear it, and throws once the session has ended', async () => {
    const [remote, host] = memoryPair()
    const received: unknown[] = []
    host.onMessage((message) => {
      received.push(message)
      expect(isControl(message), JSON.stringify(isControl.errors)).toBe(true)
      if ((message as { kind: string }).kind === 'hello') host.send({ kind: 'welcome', version: 1 })
    })
    const client = await ControlClient.connect(remote, 'token')
    client.setSetting('calendarLink', 'https://example.com/a.ics')
    client.setSetting('calendarLink', null)
    await new Promise((r) => setTimeout(r, 0))
    expect(received.slice(1)).toEqual([
      { kind: 'setting', key: 'calendarLink', value: 'https://example.com/a.ics' },
      { kind: 'setting', key: 'calendarLink', value: null },
    ])
    client.close()
    expect(() => client.setSetting('calendarLink', null)).toThrow(
      'the remote is not connected to the mirror',
    )
  })

  it('rejects when the mirror denies the token', async () => {
    const [remote, host] = memoryPair()
    host.onMessage(() => host.send({ kind: 'denied', reason: 'bad-token' }))
    await expect(ControlClient.connect(remote, 'wrong')).rejects.toBeInstanceOf(ControlDeniedError)
  })
})

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

/** A host end that welcomes every hello and answers nothing else. */
function welcoming(host: Transport) {
  host.onMessage((message) => {
    if ((message as { kind: string }).kind === 'hello') host.send({ kind: 'welcome', version: 1 })
  })
}

/** A transport that never answers and records what connect leaves behind. */
function silentStub() {
  const listeners = new Set<(message: unknown) => void>()
  const closes = new Set<() => void>()
  const state = { closed: false }
  const transport: Transport = {
    send: () => {},
    onMessage: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    onClose: (listener) => {
      closes.add(listener)
      return () => closes.delete(listener)
    },
    close: () => {
      state.closed = true
    },
  }
  return { transport, listeners, closes, state }
}

/** Settles `promise` into a flag, so a test can see whether it has settled yet. */
function watch(promise: Promise<unknown>) {
  const state = { settled: false, error: undefined as unknown }
  promise.then(
    () => {
      state.settled = true
    },
    (error: unknown) => {
      state.settled = true
      state.error = error
    },
  )
  return state
}

describe('CapabilityClient when the connection ends or the host misbehaves', () => {
  it('fails a call in flight and every later call as unavailable, and says so once', async () => {
    const [ui, host] = memoryPair()
    welcoming(host)
    const client = await CapabilityClient.connect(ui, 'clock')
    let closes = 0
    client.onClose(() => closes++)
    const inFlight = client.display.info()
    host.close()
    await expect(inFlight).rejects.toMatchObject({ code: 'unavailable' })
    await expect(client.camera.status()).rejects.toMatchObject({ code: 'unavailable' })
    expect(closes).toBe(1)
  })

  it('fails pending calls as unavailable when the client itself closes', async () => {
    const [ui, host] = memoryPair()
    welcoming(host)
    const client = await CapabilityClient.connect(ui, 'clock')
    const pending = client.storage.get('k')
    client.close()
    await expect(pending).rejects.toMatchObject({ code: 'unavailable' })
  })

  it('rejects a malformed failure as internal, without throwing in the transport', async () => {
    const [ui, host] = memoryPair()
    host.onMessage((raw) => {
      const message = raw as { kind: string; id?: string }
      if (message.kind === 'hello') host.send({ kind: 'welcome', version: 1 })
      if (message.kind === 'request') host.send({ kind: 'response', id: message.id, ok: false })
    })
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.camera.status()).rejects.toMatchObject({ code: 'internal' })
  })

  it("rejects the mic's answer to a camera call, though they share op names, as internal", async () => {
    const [ui, host] = memoryPair()
    fakeHost(host, { answer: (key) => (key === 'camera.request' ? 'mic.request' : key) })
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.camera.request()).rejects.toMatchObject({ code: 'internal' })
  })

  it('rejects connect with CapabilityDeniedError when the host refuses the hello', async () => {
    const [ui, host] = memoryPair()
    host.onMessage(() => {
      host.send({ kind: 'denied', reason: 'version' })
      host.close()
    })
    const error = await CapabilityClient.connect(ui, 'clock').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CapabilityDeniedError)
    expect(error).toMatchObject({ reason: 'version' })
  })

  it('closes the socket when connect fails, so a retry leaves nothing open', async () => {
    const [ui, host] = memoryPair()
    let closed = false
    host.onClose(() => {
      closed = true
    })
    await expect(CapabilityClient.connect(ui, 'clock', 10)).rejects.toThrow('did not answer hello')
    await tick()
    expect(closed).toBe(true)
  })

  it('leaves no listener behind when the host never answers, so a late welcome reaches nobody', async () => {
    const { transport, listeners, closes, state } = silentStub()
    await expect(CapabilityClient.connect(transport, 'clock', 10)).rejects.toThrow(
      'did not answer hello',
    )
    expect(listeners.size).toBe(0)
    expect(closes.size).toBe(0)
    expect(state.closed).toBe(true)
  })

  it('waits five seconds for the answer to hello unless told otherwise', async () => {
    vi.useFakeTimers()
    try {
      const { transport } = silentStub()
      const result = watch(CapabilityClient.connect(transport, 'clock'))
      await vi.advanceTimersByTimeAsync(4999)
      expect(result.settled).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      expect(String(result.error)).toContain('did not answer hello')
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['no ok', {}],
    ['ok of "true"', { ok: 'true' }],
    ['ok of 1', { ok: 1 }],
    ['ok of null', { ok: null }],
  ])('rejects an answer with %s as internal, and says so', async (_name, ok) => {
    const [ui, host] = memoryPair()
    host.onMessage((raw) => {
      const message = raw as { kind: string; id?: string; capability?: string; op?: string }
      if (message.kind === 'hello') host.send({ kind: 'welcome', version: 1 })
      if (message.kind !== 'request') return
      const { id, capability, op } = message
      host.send({ kind: 'response', id, capability, op, ...ok, result: { level: 0.5 } })
    })
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.speaker.getVolume()).rejects.toMatchObject({
      code: 'internal',
      message: 'the host answered speaker.getVolume with no ok of true or false',
    })
  })

  it('delivers an event only when its data is an object, as every event in the contract has', async () => {
    const [ui, host] = memoryPair()
    welcoming(host)
    const client = await CapabilityClient.connect(ui, 'home')
    const inputs: unknown[] = []
    client.onControl((input) => inputs.push(input))
    host.send({ kind: 'event', topic: 'control' })
    host.send({ kind: 'event', topic: 'control', data: null })
    host.send({ kind: 'event', topic: 'control', data: 'select' })
    host.send({ kind: 'event', topic: 'control', data: [] })
    host.send({ kind: 'event', topic: 'control', data: ['select'] })
    host.send({ kind: 'event', topic: 'control', data: { action: 'select' } })
    await tick()
    expect(inputs).toEqual([{ action: 'select' }])
  })

  it('cancels a close listener unsubscribed before it is called, once the connection has ended', async () => {
    const [ui, host] = memoryPair()
    welcoming(host)
    const client = await CapabilityClient.connect(ui, 'clock')
    host.close()
    await tick()
    let calls = 0
    let kept = 0
    client.onClose(() => calls++)()
    // A listener added after the end and kept is still called, once (keepConnected needs this).
    client.onClose(() => kept++)
    await tick()
    expect(calls).toBe(0)
    expect(kept).toBe(1)
  })

  it('closes the socket when the host refuses the hello', async () => {
    const [ui, host] = memoryPair()
    let closed = false
    host.onClose(() => {
      closed = true
    })
    host.onMessage(() => host.send({ kind: 'denied', reason: 'invalid' }))
    await expect(CapabilityClient.connect(ui, 'clock')).rejects.toBeInstanceOf(
      CapabilityDeniedError,
    )
    await tick()
    expect(closed).toBe(true)
  })

  it.each([
    ['no result', {}],
    ['a null result', { result: null }],
    ['a number', { result: 7 }],
    ['an array', { result: [] }],
  ])('rejects a success with %s as internal, and a helper rejects too', async (_name, extra) => {
    const [ui, host] = memoryPair()
    host.onMessage((raw) => {
      const message = raw as { kind: string; id?: string; capability?: string; op?: string }
      if (message.kind === 'hello') host.send({ kind: 'welcome', version: 1 })
      if (message.kind !== 'request') return
      const { id, capability, op } = message
      host.send({ kind: 'response', id, ok: true, capability, op, ...extra })
    })
    const client = await CapabilityClient.connect(ui, 'clock')
    await expect(client.display.info()).rejects.toMatchObject({ code: 'internal' })
    await expect(client.storage.get('k')).rejects.toMatchObject({ code: 'internal' })
  })

  it('rejects connect when the host never answers, or closes before welcome', async () => {
    const [silent] = memoryPair()
    await expect(CapabilityClient.connect(silent, 'clock', 10)).rejects.toThrow(
      'did not answer hello',
    )
    const [ui, host] = memoryPair()
    host.onMessage(() => host.close())
    await expect(CapabilityClient.connect(ui, 'clock')).rejects.toThrow('closed the connection')
  })
})

describe('ControlClient when the session ends', () => {
  it('says so once when the connection ends, and then refuses to send', async () => {
    const [remote, host] = memoryPair()
    welcoming(host)
    const client = await ControlClient.connect(remote, 'token')
    let closes = 0
    client.onClose(() => closes++)
    host.close()
    await tick()
    expect(closes).toBe(1)
    expect(() => client.send({ action: 'select' })).toThrow('not connected')
  })

  it('ignores a refusal after welcome, which the contract never sends', async () => {
    const [remote, host] = memoryPair()
    const received: unknown[] = []
    welcoming(host)
    host.onMessage((message) => received.push(message))
    const client = await ControlClient.connect(remote, 'token')
    let closes = 0
    client.onClose(() => closes++)
    host.send({ kind: 'denied', reason: 'not-paired' })
    await tick()
    client.send({ action: 'select' })
    await tick()
    expect(closes).toBe(0)
    expect(received.at(-1)).toEqual({ kind: 'input', input: { action: 'select' } })
  })

  it('cancels a close listener unsubscribed before it is called, once the connection has ended', async () => {
    const [remote, host] = memoryPair()
    welcoming(host)
    const client = await ControlClient.connect(remote, 'token')
    host.close()
    await tick()
    let calls = 0
    let kept = 0
    client.onClose(() => calls++)()
    client.onClose(() => kept++)
    await tick()
    expect(calls).toBe(0)
    expect(kept).toBe(1)
  })

  it('leaves no listener behind when the mirror never answers, and waits five seconds by default', async () => {
    const { transport, listeners, closes, state } = silentStub()
    await expect(ControlClient.connect(transport, 'token', 10)).rejects.toThrow(
      'did not answer hello',
    )
    expect(listeners.size).toBe(0)
    expect(closes.size).toBe(0)
    expect(state.closed).toBe(true)
    vi.useFakeTimers()
    try {
      const result = watch(ControlClient.connect(silentStub().transport, 'token'))
      await vi.advanceTimersByTimeAsync(4999)
      expect(result.settled).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      expect(String(result.error)).toContain('did not answer hello')
    } finally {
      vi.useRealTimers()
    }
  })

  it('rejects connect when the mirror never answers, and closes the socket', async () => {
    const [remote, host] = memoryPair()
    let closed = false
    host.onClose(() => {
      closed = true
    })
    await expect(ControlClient.connect(remote, 'token', 10)).rejects.toThrow('did not answer hello')
    await tick()
    expect(closed).toBe(true)
  })

  it('closes the socket when the mirror refuses the hello', async () => {
    const [remote, host] = memoryPair()
    let closed = false
    host.onClose(() => {
      closed = true
    })
    host.onMessage(() => host.send({ kind: 'denied', reason: 'bad-token' }))
    await expect(ControlClient.connect(remote, 'wrong')).rejects.toBeInstanceOf(ControlDeniedError)
    await tick()
    expect(closed).toBe(true)
  })
})

describe('connectWebSocket', () => {
  it('rejects when nothing listens at the address', async () => {
    const server = createServer()
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as AddressInfo
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await expect(connectWebSocket(`ws://127.0.0.1:${port}/ui`)).rejects.toThrow('could not connect')
  })
})

interface SchemaDef {
  pattern?: string
  maxLength?: number
  oneOf?: Array<{ $ref: string }>
  properties?: Record<string, { const?: unknown }>
}
const defs = (schema as { $defs: Record<string, SchemaDef> }).$defs
const manifestSchema = JSON.parse(
  readFileSync(
    createRequire(import.meta.url).resolve('@studio/config/app-manifest.schema.json'),
    'utf8',
  ),
) as {
  properties: {
    id: { pattern: string; maxLength: number }
    capabilities: { items: { enum: string[] } }
  }
}

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
/** Fails the typecheck if AppManifest's capability names drift from the contract's. */
const manifestTypeMatches: Same<
  AppManifest['capabilities'][number],
  CapabilityRequest['capability']
> = true

describe('app manifests and the contract', () => {
  it('name the same capabilities', () => {
    const inContract = new Set(
      (defs.CapabilityRequest?.oneOf ?? []).map(
        (variant) => defs[variant.$ref.replace('#/$defs/', '')]?.properties?.capability?.const,
      ),
    )
    expect([...manifestSchema.properties.capabilities.items.enum].sort()).toEqual(
      [...inContract].sort(),
    )
    expect(manifestTypeMatches).toBe(true)
  })

  it('take app ids by the same rule', () => {
    expect(manifestSchema.properties.id.pattern).toBe(defs.AppId?.pattern)
    expect(manifestSchema.properties.id.maxLength).toBe(defs.AppId?.maxLength)
  })
})

describe('memoryPair', () => {
  it('stops delivering to the end that closes, and still delivers what was sent to the other end', async () => {
    const [a, b] = memoryPair()
    const toA: unknown[] = []
    const toB: unknown[] = []
    a.onMessage((message) => toA.push(message))
    b.onMessage((message) => toB.push(message))
    let ends = 0
    a.onClose(() => ends++)
    b.onClose(() => ends++)
    b.send('sent to a before a closed')
    a.send('sent to b before a closed')
    a.close()
    await tick()
    expect(toA).toEqual([])
    expect(toB).toEqual(['sent to b before a closed'])
    expect(ends).toBe(2)
  })

  it('delivers nothing to a listener the closing end adds after close', async () => {
    const [a, b] = memoryPair()
    const late: unknown[] = []
    b.send('queued before a closed')
    a.close()
    a.onMessage((message) => late.push(message))
    await tick()
    expect(late).toEqual([])
  })

  it('delivers nothing to an end that closes after its peer, not even what the peer sent first', async () => {
    const [a, b] = memoryPair()
    const toB: unknown[] = []
    a.send('queued before either closed')
    a.close()
    b.close()
    b.onMessage((message) => toB.push(message))
    await tick()
    expect(toB).toEqual([])
  })
})
