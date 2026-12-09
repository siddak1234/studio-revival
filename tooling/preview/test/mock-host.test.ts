import { createServer, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import {
  CapabilityClient,
  CapabilityError,
  ControlClient,
  ControlDeniedError,
  type Input,
  memoryPair,
  type NewPhoto,
  type Transport,
} from '@studio/bridge'
import type { AppManifest } from '@studio/config/app-manifest'
import { discoverApps } from '@studio/config/app-registry'
import { describe, expect, it } from 'vitest'
import {
  createMockHost,
  fetchFeed,
  isCapabilityMessage,
  isControlMessage,
  type MockHost,
  withinLimit,
} from '../mock/host.ts'
import { DEV_PAIRING_TOKEN } from '../shared.ts'

const manifests: AppManifest[] = [
  { id: 'clock', label: 'Clock', capabilities: ['storage', 'speaker', 'camera', 'display'] },
  { id: 'weather', label: 'Weather', capabilities: ['storage'] },
  { id: 'calendar', label: 'Calendar', capabilities: [] },
  { id: 'agenda', label: 'Agenda', capabilities: ['settings', 'calendar'] },
  { id: 'album', label: 'Album', capabilities: ['photos'] },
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
  // As serveMockHost's transport does (plugin.ts), the session hears its socket close.
  server.onClose(() => session.close())
  return client
}

/** Everything a transport receives from now on. */
function inbox(transport: Transport) {
  const messages: unknown[] = []
  transport.onMessage((message) => messages.push(message))
  return messages
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const newHost = (
  list: readonly AppManifest[] = manifests,
  feed?: (url: string, limit: number) => Promise<string>,
) =>
  createMockHost({
    manifests: () => list,
    pairingToken: DEV_PAIRING_TOKEN,
    ...(feed === undefined ? {} : { fetchFeed: feed }),
  })

const TAKEN = '2026-12-08T17:41:00Z'

/** A photo to send: two JPEGs' worth of bytes, each starting as a JPEG does; the full in two pieces. */
function newPhoto(taken = TAKEN): NewPhoto {
  const jpeg = (size: number, fill: number) => {
    const bytes = new Uint8Array(size).fill(fill)
    bytes.set([0xff, 0xd8, 0xff])
    return bytes
  }
  return { full: jpeg(20_000, 1), thumbnail: jpeg(100, 2), width: 1080, height: 1440, taken }
}

/**
 * A calendar feed in memory, as glass-host's FakeFeed: each fetch answers with `feeds`'s text for
 * the address, or fails. Records each address it was asked for.
 */
function fakeFeed(feeds: Record<string, string> = {}) {
  const fetched: string[] = []
  const fetch = async (url: string, limit: number) => {
    fetched.push(url)
    const text = feeds[url]
    if (text === undefined) throw new Error(`no feed at ${url}`)
    if (text.length > limit) throw new Error('the calendar is longer than the host takes')
    return text
  }
  return { fetch, fetched }
}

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
    const replies = inbox(transport)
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

  it('denies a request sent before hello', async () => {
    const transport = attach(newHost(), 'ui')
    const replies = inbox(transport)
    transport.send({ kind: 'request', id: '1', app: 'clock', capability: 'display', op: 'info' })
    await tick()
    expect(replies).toEqual([
      {
        kind: 'response',
        id: '1',
        ok: false,
        error: { code: 'denied', message: 'send hello first' },
      },
    ])
  })

  it('closes a socket whose second hello is malformed, without a refusal', async () => {
    const transport = attach(newHost(), 'ui')
    await CapabilityClient.connect(transport, 'clock')
    const replies = inbox(transport)
    let closed = false
    transport.onClose(() => {
      closed = true
    })
    transport.send({ kind: 'hello', protocol: 'capability', version: 2, app: 'clock' })
    await tick()
    expect(replies).toEqual([])
    expect(closed).toBe(true)
  })

  it('stops sending events to a UI socket once it closes', async () => {
    const host = newHost()
    const sent: unknown[] = []
    const session = host.connectUi({ send: (message) => sent.push(message), close: () => {} })
    session.receive({ kind: 'hello', protocol: 'capability', version: 1, app: 'calendar' })
    expect(sent).toEqual([{ kind: 'welcome', version: 1 }])
    session.close()
    const remote = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    remote.send({ action: 'select' })
    await tick()
    expect(sent).toEqual([{ kind: 'welcome', version: 1 }])
  })

  it('closes a socket that says hello a second time, as another app', async () => {
    const host = newHost()
    const transport = attach(host, 'ui')
    const calendar = await CapabilityClient.connect(transport, 'calendar')
    let closed = false
    calendar.onClose(() => {
      closed = true
    })
    const replies = inbox(transport)
    transport.send({ kind: 'hello', protocol: 'capability', version: 1, app: 'clock' })
    await tick()
    transport.send({ kind: 'request', id: '5', app: 'clock', capability: 'camera', op: 'status' })
    const clock = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    await clock.speaker.setVolume(0.7)
    await tick()
    expect(replies).toEqual([])
    expect(closed).toBe(true)
  })

  it.each([
    [{ kind: 'hello', protocol: 'capability', version: 2, app: 'clock' }, 'version'],
    [{ kind: 'hello', protocol: 'capability', version: 1, app: 'Clock!' }, 'invalid'],
    [{ kind: 'hello', protocol: 'capability', version: 1 }, 'invalid'],
    [{ kind: 'hello', protocol: 'capability', app: 'clock' }, 'invalid'],
    [{ kind: 'hello', protocol: 'capability', version: '1', app: 'clock' }, 'invalid'],
    [{ kind: 'hello', protocol: 'control', version: 2, pairingToken: 'dev' }, 'invalid'],
  ])('refuses the hello %j with %s, then closes the socket', async (hello, reason) => {
    const transport = attach(newHost(), 'ui')
    const replies = inbox(transport)
    let closed = false
    transport.onClose(() => {
      closed = true
    })
    transport.send(hello)
    await tick()
    expect(replies).toEqual([{ kind: 'denied', reason }])
    expect(closed).toBe(true)
  })

  it('answers all 20 operations by the schema for an app that lists every capability', async () => {
    const all: AppManifest = {
      id: 'kitchen-sink',
      label: 'Kitchen sink',
      capabilities: [
        'camera',
        'mic',
        'display',
        'storage',
        'speaker',
        'settings',
        'calendar',
        'photos',
        'pairing',
      ],
    }
    const host = newHost([all])
    const transport = attach(host, 'ui')
    const client = await CapabilityClient.connect(transport, 'kitchen-sink')
    const events = inbox(transport)
    const prompt = { available: true, permission: 'prompt' }
    const granted = { available: true, permission: 'granted' }
    await expect(client.camera.status()).resolves.toEqual(prompt)
    await expect(client.camera.request()).resolves.toEqual(granted)
    await expect(client.mic.status()).resolves.toEqual(prompt)
    await expect(client.mic.request()).resolves.toEqual(granted)
    await expect(client.mic.status()).resolves.toEqual(granted)
    await expect(client.display.info()).resolves.toMatchObject({ width: 1080, height: 1920 })
    await expect(client.display.keepAwake(true)).resolves.toEqual({ on: true })
    await expect(client.storage.set('k', 'v')).resolves.toBeUndefined()
    await expect(client.storage.get('k')).resolves.toBe('v')
    await expect(client.storage.remove('k')).resolves.toBeUndefined()
    await expect(client.speaker.getVolume()).resolves.toBe(0.5)
    await expect(client.speaker.setVolume(0.2)).resolves.toBe(0.2)
    await expect(client.settings.get('calendarLink')).resolves.toBeNull()
    // Unavailable until the phone remote sets a calendar link.
    await expect(client.calendar.feed()).rejects.toMatchObject({
      code: 'unavailable',
      message: 'no calendar link is set: add it on the phone remote',
    })
    await expect(client.photos.list()).resolves.toEqual([])
    const photo = await client.photos.add(newPhoto())
    expect(photo).toEqual({ id: '1', taken: TAKEN, source: 'mirror', width: 1080, height: 1440 })
    await expect(client.photos.get('1', 'thumbnail')).resolves.toEqual(newPhoto().thumbnail)
    await expect(client.photos.send('1')).resolves.toBe(0)
    await expect(client.pairing.status()).resolves.toEqual({ link: null, phones: 0 })
    await tick()
    expect(events.filter((m) => (m as { kind: string }).kind === 'event')).toEqual([
      { kind: 'event', topic: 'camera', data: granted },
      { kind: 'event', topic: 'mic', data: granted },
      { kind: 'event', topic: 'speaker', data: { level: 0.2 } },
      { kind: 'event', topic: 'photos', data: photo },
    ])
  })

  it('reads the manifests at each hello, so an edited manifest applies to the next socket', async () => {
    let list: AppManifest[] = [{ id: 'clock', label: 'Clock', capabilities: [] }]
    const host = createMockHost({ manifests: () => list, pairingToken: DEV_PAIRING_TOKEN })
    const before = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    await expect(before.display.info()).rejects.toMatchObject({ code: 'denied' })
    list = [{ id: 'clock', label: 'Clock', capabilities: ['display'] }]
    const after = await CapabilityClient.connect(attach(host, 'ui'), 'clock')
    await expect(after.display.info()).resolves.toMatchObject({ width: 1080 })
  })

  it('answers nothing that is not a request, even with an id', async () => {
    const host = newHost()
    const transport = attach(host, 'ui')
    await CapabilityClient.connect(transport, 'clock')
    const replies = inbox(transport)
    transport.send({ id: '7' })
    transport.send({ kind: 'event', id: '8', topic: 'nope' })
    transport.send({ kind: 'welcome', id: '9' })
    await tick()
    expect(replies).toEqual([])
  })

  it('keeps a failure message within the contract limit', () => {
    expect(withinLimit('short')).toBe('short')
    const long = withinLimit('x'.repeat(5000))
    expect([...long]).toHaveLength(1024)
    expect(long.endsWith('…')).toBe(true)
    // JSON Schema counts characters, not UTF-16 units: an emoji is one.
    expect([...withinLimit('😀'.repeat(2000))]).toHaveLength(1024)
  })

  it('answers a malformed request with invalid', async () => {
    const host = newHost()
    const transport = attach(host, 'ui')
    await CapabilityClient.connect(transport, 'clock')
    const replies = inbox(transport)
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

  it('sends a capability event only to apps whose manifest lists that capability', async () => {
    const host = newHost()
    const clockTransport = attach(host, 'ui')
    const clock = await CapabilityClient.connect(clockTransport, 'clock')
    const calendarTransport = attach(host, 'ui')
    await CapabilityClient.connect(calendarTransport, 'calendar')
    const weatherTransport = attach(host, 'ui')
    await CapabilityClient.connect(weatherTransport, 'weather')
    const toClock = inbox(clockTransport)
    const toCalendar = inbox(calendarTransport)
    const toWeather = inbox(weatherTransport)
    await expect(clock.speaker.setVolume(0.3)).resolves.toBe(0.3)
    await expect(clock.camera.request()).resolves.toEqual({
      available: true,
      permission: 'granted',
    })
    await tick()
    const events = (messages: unknown[]) =>
      messages.filter((m) => (m as { kind: string }).kind === 'event')
    expect(events(toClock)).toEqual([
      { kind: 'event', topic: 'speaker', data: { level: 0.3 } },
      { kind: 'event', topic: 'camera', data: { available: true, permission: 'granted' } },
    ])
    expect(toCalendar).toEqual([])
    expect(toWeather).toEqual([])
  })
})

describe('mock Control protocol', () => {
  it('pairs with the dev token and relays input to every UI, whatever its manifest', async () => {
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
    await expect(ControlClient.connect(attach(host, 'remote'), 'wrong')).rejects.toMatchObject({
      reason: 'bad-token',
    })
    const transport = attach(host, 'remote')
    const replies = inbox(transport)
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

  const hello = { kind: 'hello', protocol: 'control', version: 1, pairingToken: DEV_PAIRING_TOKEN }
  it.each([
    [{ ...hello, pairingToken: '' }, 'bad-token'],
    [{ ...hello, pairingToken: 'x'.repeat(257) }, 'bad-token'],
    [{ ...hello, pairingToken: 123 }, 'bad-token'],
    [{ kind: 'hello', protocol: 'control', version: 1 }, 'bad-token'],
    [{ ...hello, extra: true }, 'invalid'],
    [{ ...hello, pairingToken: 'wrong', extra: true }, 'invalid'],
    [{ ...hello, pairingToken: '', extra: true }, 'invalid'],
    [{ kind: 'hello', protocol: 'control', pairingToken: '' }, 'invalid'],
    [{ kind: 'hello', protocol: 'capability', version: 1, app: 'home' }, 'invalid'],
    [{ kind: 'hello', protocol: 'capability', version: 2, app: 'home' }, 'invalid'],
    [{ kind: 'hello', protocol: 'control', pairingToken: DEV_PAIRING_TOKEN }, 'invalid'],
    [{ ...hello, version: '1' }, 'invalid'],
    [{ ...hello, version: 2 }, 'version'],
  ])('refuses the hello %j with %s, then closes the socket', async (message, reason) => {
    const transport = attach(newHost(), 'remote')
    const replies = inbox(transport)
    let closed = false
    transport.onClose(() => {
      closed = true
    })
    transport.send(message)
    await tick()
    expect(replies).toEqual([{ kind: 'denied', reason }])
    expect(closed).toBe(true)
  })

  it('closes a paired socket that says hello again, valid or not, and sends it nothing', async () => {
    for (const again of [hello, { ...hello, pairingToken: 'wrong' }, { ...hello, version: 2 }]) {
      const transport = attach(newHost(), 'remote')
      await ControlClient.connect(transport, DEV_PAIRING_TOKEN)
      const replies = inbox(transport)
      let closed = false
      transport.onClose(() => {
        closed = true
      })
      transport.send(again)
      await tick()
      expect(replies, JSON.stringify(again)).toEqual([])
      expect(closed, JSON.stringify(again)).toBe(true)
    }
  })

  it('rejects ControlClient.connect with the reason the mirror gives', async () => {
    const error = await ControlClient.connect(attach(newHost(), 'remote'), '').catch(
      (e: unknown) => e,
    )
    expect(error).toBeInstanceOf(ControlDeniedError)
    expect(error).toMatchObject({ reason: 'bad-token' })
  })
})

describe('mock settings and calendar feed', () => {
  it("keeps a paired remote's calendar link, webcal read as https, and tells the UIs that list settings", async () => {
    const host = newHost()
    const agenda = attach(host, 'ui')
    await CapabilityClient.connect(agenda, 'agenda')
    const clock = attach(host, 'ui')
    await CapabilityClient.connect(clock, 'clock')
    const toAgenda = inbox(agenda)
    const toClock = inbox(clock)
    const remote = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    remote.setSetting('calendarLink', 'webcal://p01-caldav.example.com/published/2/abc')
    await tick()
    await tick()
    const link = { key: 'calendarLink', value: 'https://p01-caldav.example.com/published/2/abc' }
    expect(toAgenda).toEqual([{ kind: 'event', topic: 'settings', data: link }])
    expect(toClock).toEqual([])
    const reader = await CapabilityClient.connect(attach(host, 'ui'), 'agenda')
    await expect(reader.settings.get('calendarLink')).resolves.toBe(link.value)
  })

  it('refuses a setting before pairing, ignores a link it would not fetch, and clears on null', async () => {
    const host = newHost()
    const agenda = attach(host, 'ui')
    await CapabilityClient.connect(agenda, 'agenda')
    const toAgenda = inbox(agenda)
    const early = attach(host, 'remote')
    const toEarly = inbox(early)
    early.send({ kind: 'setting', key: 'calendarLink', value: 'https://example.com/a.ics' })
    await tick()
    expect(toEarly).toEqual([{ kind: 'denied', reason: 'not-paired' }])
    const paired = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    paired.setSetting('calendarLink', 'ftp://example.com/a.ics')
    paired.setSetting('calendarLink', 'https://example.com/a.ics')
    paired.setSetting('calendarLink', null)
    await tick()
    await tick()
    expect(toAgenda).toEqual([
      {
        kind: 'event',
        topic: 'settings',
        data: { key: 'calendarLink', value: 'https://example.com/a.ics' },
      },
      { kind: 'event', topic: 'settings', data: { key: 'calendarLink', value: null } },
    ])
  })

  it('answers calendar feed with the feed at the link, and unavailable without one or when it fails', async () => {
    const text = 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n'
    const feed = fakeFeed({ 'https://example.com/a.ics': text })
    const host = newHost(manifests, feed.fetch)
    const agenda = await CapabilityClient.connect(attach(host, 'ui'), 'agenda')
    await expect(agenda.calendar.feed()).rejects.toMatchObject({
      code: 'unavailable',
      message: 'no calendar link is set: add it on the phone remote',
    })
    const remote = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    remote.setSetting('calendarLink', 'https://example.com/a.ics')
    await tick()
    await expect(agenda.calendar.feed()).resolves.toBe(text)
    remote.setSetting('calendarLink', 'https://example.com/gone.ics')
    await tick()
    await expect(agenda.calendar.feed()).rejects.toMatchObject({
      code: 'unavailable',
      message: 'the calendar could not be fetched: no feed at https://example.com/gone.ics',
    })
    expect(feed.fetched).toEqual(['https://example.com/a.ics', 'https://example.com/gone.ics'])
  })

  it('answers nothing for a feed that arrives after its socket closed', async () => {
    let answer: (text: string) => void = () => {}
    const host = newHost(manifests, () => new Promise((resolve) => (answer = resolve)))
    const remote = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    remote.setSetting('calendarLink', 'https://example.com/a.ics')
    await tick()
    const [client, server] = memoryPair()
    const sent: unknown[] = []
    const session = host.connectUi({ send: (message) => sent.push(message), close: () => {} })
    server.onMessage((message) => session.receive(message))
    client.send({ kind: 'hello', protocol: 'capability', version: 1, app: 'agenda' })
    client.send({ kind: 'request', id: '1', app: 'agenda', capability: 'calendar', op: 'feed' })
    await tick()
    session.close()
    answer('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')
    await tick()
    expect(sent).toEqual([{ kind: 'welcome', version: 1 }])
  })
})

describe('mock photos', () => {
  /** An upload of 8 and 4 bytes, small enough to fault by hand. */
  const small = { upload: 'u1', bytes: 8, thumbnailBytes: 4, width: 2, height: 2, taken: TAKEN }

  it('keeps a photo an app uploads in pieces, and tells the apps that list photos', async () => {
    const host = newHost()
    const album = attach(host, 'ui')
    await CapabilityClient.connect(album, 'album')
    const clock = attach(host, 'ui')
    await CapabilityClient.connect(clock, 'clock')
    const toAlbum = inbox(album)
    const toClock = inbox(clock)
    const camera = await CapabilityClient.connect(attach(host, 'ui'), 'album')
    const photo = await camera.photos.add(newPhoto())
    expect(photo).toEqual({ id: '1', taken: TAKEN, source: 'mirror', width: 1080, height: 1440 })
    await tick()
    expect(toAlbum).toEqual([{ kind: 'event', topic: 'photos', data: photo }])
    expect(toClock).toEqual([])
    await expect(camera.photos.list()).resolves.toEqual([photo])
    await expect(camera.photos.get('1', 'full')).resolves.toEqual(newPhoto().full)
    await expect(camera.photos.get('2', 'full')).rejects.toMatchObject({
      code: 'unavailable',
      message: 'no photo 2 is on the mirror',
    })
  })

  it('keeps the photos the phone sends, answers that each is kept, and lists the newest first', async () => {
    const host = newHost()
    const phone = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    const older = await phone.sendPhoto(newPhoto('2026-12-01T09:00:00Z'))
    const newer = await phone.sendPhoto(newPhoto())
    const same = await phone.sendPhoto(newPhoto())
    expect(older).toEqual({
      id: '1',
      taken: '2026-12-01T09:00:00Z',
      source: 'phone',
      width: 1080,
      height: 1440,
    })
    const album = await CapabilityClient.connect(attach(host, 'ui'), 'album')
    // Taken at the same second, the one kept last comes first.
    await expect(album.photos.list()).resolves.toEqual([same, newer, older])
  })

  it("refuses an app's upload at its first fault, with what is wrong, and drops it", async () => {
    const album = attach(newHost(), 'ui')
    await CapabilityClient.connect(album, 'album')
    const answers = inbox(album)
    let id = 0
    const send = (op: string, args: object) =>
      album.send({
        kind: 'request',
        id: String(++id),
        app: 'album',
        capability: 'photos',
        op,
        args,
      })
    const full = (offset: number, data: string) => ({ upload: 'u1', part: 'full', offset, data })
    const thumbnail = (data: string) => ({ upload: 'u1', part: 'thumbnail', offset: 0, data })
    send('begin', small)
    send('begin', { ...small, upload: 'u2' })
    send('put', full(4, 'AAAA'))
    send('put', full(0, 'AAAA'))
    send('begin', small)
    send('put', thumbnail('AAAAAAAA'))
    send('begin', small)
    send('put', thumbnail('AAAAA'))
    send('begin', small)
    send('finish', { upload: 'u1' })
    send('begin', small)
    send('put', full(0, 'AAAAAAAAAAA='))
    send('put', thumbnail('/9j/2w=='))
    send('finish', { upload: 'u1' })
    await tick()
    const said = answers.map((m) => {
      const { ok, error } = m as { ok: boolean; error?: { code: string; message: string } }
      return ok ? 'ok' : `${error?.code}: ${error?.message}`
    })
    expect(said).toEqual([
      'ok',
      'invalid: another upload is open on this socket: finish it first',
      'invalid: the full piece at 4 does not start where the last ended, at 0',
      'invalid: no upload u1 is open on this socket',
      'ok',
      'invalid: the thumbnail piece at 0 runs past the 4 bytes the upload opened with',
      'ok',
      'invalid: a piece is not whole, canonical base64',
      'ok',
      'invalid: the upload is not whole: the full has 0 of 8 bytes',
      'ok',
      'ok',
      'ok',
      'invalid: the full is not a JPEG',
    ])
  })

  it("refuses a phone's upload once, at its first fault, and ignores the rest of it", async () => {
    const remote = attach(newHost(), 'remote')
    const replies = inbox(remote)
    remote.send({ kind: 'hello', protocol: 'control', version: 1, pairingToken: DEV_PAIRING_TOKEN })
    remote.send({ kind: 'photoBegin', start: small })
    remote.send({ kind: 'photoBegin', start: { ...small, upload: 'u2' } })
    remote.send({ kind: 'photoPut', put: { upload: 'u2', part: 'full', offset: 0, data: 'AAAA' } })
    remote.send({ kind: 'photoPut', put: { upload: 'u1', part: 'full', offset: 4, data: 'AAAA' } })
    remote.send({ kind: 'photoPut', put: { upload: 'u1', part: 'full', offset: 0, data: 'AAAA' } })
    remote.send({ kind: 'photoFinish', upload: 'u1' })
    remote.send({ kind: 'photoFinish', upload: 'u3' })
    await tick()
    expect(replies).toEqual([
      { kind: 'welcome', version: 1 },
      {
        kind: 'photoRefused',
        upload: 'u2',
        reason: 'busy',
        message: 'another upload is open on this socket: finish it first',
      },
      {
        kind: 'photoRefused',
        upload: 'u1',
        reason: 'invalid',
        message: 'the full piece at 4 does not start where the last ended, at 0',
      },
      {
        kind: 'photoRefused',
        upload: 'u3',
        reason: 'invalid',
        message: 'no upload u3 is open on this socket',
      },
    ])
  })

  it('refuses photo messages before pairing, and keeps the socket open', async () => {
    const remote = attach(newHost(), 'remote')
    const replies = inbox(remote)
    remote.send({ kind: 'photoBegin', start: small })
    remote.send({ kind: 'photoPut', put: { upload: 'u1', part: 'full', offset: 0, data: 'AAAA' } })
    remote.send({ kind: 'photoFinish', upload: 'u1' })
    await tick()
    expect(replies).toEqual(Array(3).fill({ kind: 'denied', reason: 'not-paired' }))
  })

  it('sends a photo, whole, to every paired phone, and says how many it went to', async () => {
    const host = newHost()
    const a = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    const b = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    const gone = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    gone.close()
    const got: unknown[] = []
    a.onPhoto((photo, jpeg) => got.push(['a', photo.id, jpeg]))
    b.onPhoto((photo, jpeg) => got.push(['b', photo.id, jpeg]))
    const kept = await a.sendPhoto(newPhoto())
    const album = await CapabilityClient.connect(attach(host, 'ui'), 'album')
    await expect(album.photos.send(kept.id)).resolves.toBe(2)
    await tick()
    expect(got).toEqual([
      ['a', '1', newPhoto().full],
      ['b', '1', newPhoto().full],
    ])
    await expect(album.photos.send('9')).rejects.toMatchObject({
      code: 'unavailable',
      message: 'no photo 9 is on the mirror',
    })
  })
})

describe('mock pairing', () => {
  const LINK = 'http://localhost:5175/?mirror=ws%3A%2F%2Flocalhost%3A5174%2Fremote&token=dev'
  const pairingHost = () =>
    createMockHost({
      manifests: () => [
        { id: 'hall', label: 'Hall', capabilities: ['pairing'] },
        { id: 'clock', label: 'Clock', capabilities: [] },
      ],
      pairingToken: DEV_PAIRING_TOKEN,
      pairingLink: LINK,
    })
  const pairingEvents = (messages: unknown[]) =>
    messages.filter((m) => (m as { topic?: string }).topic === 'pairing')

  it('answers with its link and the phones paired, and tells of each that pairs or leaves', async () => {
    const host = pairingHost()
    const transport = attach(host, 'ui')
    const hall = await CapabilityClient.connect(transport, 'hall')
    const heard = inbox(transport)
    await expect(hall.pairing.status()).resolves.toEqual({ link: LINK, phones: 0 })
    const first = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    const second = await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    await expect(hall.pairing.status()).resolves.toEqual({ link: LINK, phones: 2 })
    first.close()
    await tick()
    await expect(ControlClient.connect(attach(host, 'remote'), 'wrong')).rejects.toThrow()
    second.close()
    await tick()
    expect(pairingEvents(heard).map((m) => (m as { data: unknown }).data)).toEqual([
      { link: LINK, phones: 1 },
      { link: LINK, phones: 2 },
      { link: LINK, phones: 1 },
      { link: LINK, phones: 0 },
    ])
  })

  it('tells only the apps that list pairing, and refuses it to the others', async () => {
    const host = pairingHost()
    const transport = attach(host, 'ui')
    const clock = await CapabilityClient.connect(transport, 'clock')
    const heard = inbox(transport)
    await ControlClient.connect(attach(host, 'remote'), DEV_PAIRING_TOKEN)
    await tick()
    expect(pairingEvents(heard)).toEqual([])
    await expect(clock.pairing.status()).rejects.toMatchObject({ code: 'denied' })
  })
})

describe('fetchFeed', () => {
  /** A feed server on the loopback address; `use` runs with its address, and the server stops after. */
  async function withFeedServer(
    answer: (response: ServerResponse) => void,
    use: (url: string) => Promise<void>,
  ) {
    const server = createServer((_, response) => answer(response))
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}/a.ics`)
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }

  it('reads a feed as UTF-8, a byte order mark included, as glass-host does', async () => {
    const text = '\uFEFFBEGIN:VCALENDAR\r\nSUMMARY:Café ☕\r\nEND:VCALENDAR\r\n'
    await withFeedServer(
      (response) => response.end(text),
      async (url) => expect(await fetchFeed(url, 1000)).toBe(text),
    )
  })

  it('fails on an answer other than 2xx', async () => {
    await withFeedServer(
      (response) => {
        response.statusCode = 404
        response.end()
      },
      (url) =>
        expect(fetchFeed(url, 1000)).rejects.toThrow("the calendar's server answered HTTP 404"),
    )
  })

  it('gives up once the whole fetch passes its deadline, however slowly the server sends', async () => {
    let drip: ReturnType<typeof setInterval> | undefined
    await withFeedServer(
      (response) => {
        response.writeHead(200)
        // A byte every 50 ms: each arrives quickly, and the feed never ends.
        drip = setInterval(() => response.write('A'), 50)
        response.on('close', () => clearInterval(drip))
      },
      async (url) => {
        const started = Date.now()
        await expect(fetchFeed(url, 1000, 300)).rejects.toThrow(
          "the calendar's server took too long",
        )
        expect(Date.now() - started).toBeLessThan(3000)
      },
    )
    clearInterval(drip)
  })

  it('stops reading a feed once it passes the limit', async () => {
    const endless = 64 * 1024 * 1024
    let written = 0
    let stopped = () => {}
    const hungUp = new Promise<void>((resolve) => (stopped = resolve))
    const chunk = Buffer.alloc(8192, 'A')
    await withFeedServer(
      (response) => {
        response.on('close', () => stopped())
        const write = () => {
          while (written < endless) {
            written += chunk.length
            if (!response.write(chunk)) return void response.once('drain', write)
          }
          response.end()
        }
        write()
      },
      async (url) => {
        await expect(fetchFeed(url, 100_000)).rejects.toThrow(
          'the calendar is longer than the host takes',
        )
        await hungUp
      },
    )
    expect(written).toBeLessThan(endless)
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
