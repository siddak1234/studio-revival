import { expect, type Locator, type Page } from '@playwright/test'
import { RECORDED_SERVICES, recordedAnswer, SAMPLE_CALENDAR } from '@studio/data/testing'
import { SAMPLE_PHOTOS, type SamplePhoto } from '@studio/media/testing'

/** The moment every screen is drawn at: 9:41 AM in Cupertino on Tuesday, December 8, 2026. */
export const DRAWN_AT = new Date('2026-12-08T17:41:00Z')

/**
 * Freezes the page's clock at DRAWN_AT and answers the web services the apps call with recorded
 * answers, so no screenshot depends on the time or on a service: GeoJS with Cupertino, and the
 * National Weather Service with its forecast for Cupertino recorded on 2026-12-08.
 */
export async function useRecordedWorld(page: Page): Promise<void> {
  await page.clock.setFixedTime(DRAWN_AT)
  for (const pattern of RECORDED_SERVICES) {
    await page.route(pattern, (route) => {
      const answer = recordedAnswer(route.request().url())
      return answer === null ? route.fulfill({ status: 404, body: '{}' }) : route.fulfill(answer)
    })
  }
}

/** The Capability API address the page is given; it resolves nowhere, as the page's host is a stand-in. */
const BRIDGE = 'ws://host.invalid/ui'

/** The calendar link the stand-in host holds, as if the phone remote had set it. */
const CALENDAR_LINK = 'https://calendar.invalid/basic.ics'

/** The link the stand-in mirror's QR code carries: its remote, on the home network's addresses. */
export const PAIRING_LINK =
  'http://192.168.1.20:7070/?mirror=ws%3A%2F%2F192.168.1.20%3A7071%2Fremote&token=Qk9lR3d2Y2xpZW50X3Rva2Vu'

interface Request {
  id: string
  capability: string
  op: string
  args?: { key?: string; id?: string; part?: 'full' | 'thumbnail'; level?: number }
}

/** What the stand-in host holds. */
export interface StandIn {
  /** A calendar link, or none, as before the phone remote sets one. */
  calendarLink: string | null
  /** The photos on the mirror, newest first. */
  photos: readonly SamplePhoto[]
  /** How many phone remotes are paired: one, whose input the stand-in relays, unless a test says none. */
  phones: number
  /** The speaker's level. */
  volume: number
}

const holding: StandIn = {
  calendarLink: CALENDAR_LINK,
  photos: SAMPLE_PHOTOS,
  phones: 1,
  volume: 0.5,
}

/** A JPEG part of a sample photo, in base64; null for a full picture the sample does not have. */
function part(photos: readonly SamplePhoto[], id: string | undefined, which: string | undefined) {
  const found = photos.find((sample) => sample.photo.id === id)
  const bytes = which === 'thumbnail' ? found?.thumbnail : found?.full
  return bytes == null ? null : Buffer.from(bytes).toString('base64')
}

/**
 * The stand-in host's answer to an app's request: the camera allowed; the calendar link it holds,
 * with the sample calendar (@studio/data/testing) as that link's feed; and the sample photos
 * (@studio/media/testing), which Share sends to one phone. It answers nothing else, which no
 * screen asks for.
 */
function answer(
  { id, capability, op, args }: Request,
  { calendarLink, photos, phones, volume }: StandIn,
): object {
  const data = part(photos, args?.id, args?.part)
  const result =
    capability === 'camera'
      ? { available: true, permission: 'granted' }
      : capability === 'settings' && op === 'get'
        ? { key: args?.key, value: calendarLink }
        : capability === 'calendar' && op === 'feed' && calendarLink !== null
          ? { text: SAMPLE_CALENDAR }
          : capability === 'photos' && op === 'list'
            ? { photos: photos.map((sample) => sample.photo) }
            : capability === 'photos' && op === 'get' && data !== null
              ? { id: args?.id, part: args?.part, data }
              : capability === 'photos' && op === 'send'
                ? { phones: 1 }
                : capability === 'pairing' && op === 'status'
                  ? { link: PAIRING_LINK, phones }
                  : capability === 'speaker'
                    ? { level: op === 'setVolume' ? args?.level : volume }
                    : null
  return result === null
    ? { kind: 'response', id, ok: false, error: { code: 'unsupported', message: 'not here' } }
    : { kind: 'response', id, ok: true, capability, op, result }
}

/**
 * The camera, for the screenshots: a still scene, the same each time, where Firefox's own fake
 * camera moves. Run in the page before its scripts.
 */
function stillCamera() {
  navigator.mediaDevices.getUserMedia = async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1440
    const context = canvas.getContext('2d') as CanvasRenderingContext2D
    const wall = context.createLinearGradient(0, 0, 1080, 1440)
    wall.addColorStop(0, '#5d6f86')
    wall.addColorStop(1, '#1e2836')
    context.fillStyle = wall
    context.fillRect(0, 0, 1080, 1440)
    context.fillStyle = '#c9a27e'
    context.beginPath()
    context.arc(540, 620, 260, 0, Math.PI * 2)
    context.fill()
    return canvas.captureStream(30)
  }
}

type Steps = ReadonlyArray<{ input: string; after: (page: Page) => Locator }>

/**
 * Stands in for the Capability API host inside the page (Playwright's routeWebSocket): it welcomes
 * each socket's hello, answers each socket's requests as `answer` does, and returns how to relay
 * the phone remote's input on the shell's socket, as glass-host relays the remote's.
 */
async function standInHost(page: Page, held: StandIn): Promise<(action: string) => void> {
  let relay: (action: string) => void = () => {
    throw new Error('the shell never connected to the stand-in host')
  }
  await useRecordedWorld(page)
  await page.addInitScript(stillCamera)
  await page.routeWebSocket(BRIDGE, (socket) => {
    socket.onMessage((message) => {
      const said = JSON.parse(String(message)) as { kind?: unknown; app?: unknown }
      if (said.kind === 'hello') {
        socket.send(JSON.stringify({ kind: 'welcome', version: 1 }))
        // The shell's socket carries the remote's input; an app's own carries its requests.
        if (said.app === 'home') {
          relay = (action) =>
            socket.send(JSON.stringify({ kind: 'event', topic: 'control', data: { action } }))
        }
      } else if (said.kind === 'request') {
        socket.send(JSON.stringify(answer(said as Request, held)))
      }
    })
  })
  return (action) => relay(action)
}

/** Relays each step's input once the page has drawn twice, and waits for what it must show. */
async function play(page: Page, relay: (action: string) => void, steps: Steps): Promise<void> {
  for (const { input, after } of steps) {
    // Two frames, so that the app has subscribed to its input (a passive effect) before it comes.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    relay(input)
    await expect(after(page)).toBeVisible()
  }
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}

/**
 * Opens the built home view on the app `id` (`?open=`), with a stand-in for the Capability API host
 * inside the page (Playwright's routeWebSocket): it welcomes each socket's hello, answers an app's
 * own socket (AppProps.client) as `answer` does, and relays the phone remote's `inputs` on the
 * shell's, one at a time, as glass-host relays the remote's. After each input, `after` must show,
 * so an input the app missed fails the test rather than its screenshot. No host runs and no port
 * is bound.
 */
export async function openApp(
  page: Page,
  id: string,
  window: string,
  steps: Steps = [],
  standIn: Partial<StandIn> = {},
): Promise<void> {
  const relay = await standInHost(page, { ...holding, ...standIn })
  await page.goto(`/?open=${id}&bridge=${encodeURIComponent(BRIDGE)}`)
  // The app's code loads after the shell's: wait for its window.
  await expect(page.getByRole('region', { name: window })).toBeVisible()
  await play(page, relay, steps)
}

/**
 * Opens the built home view with no app open, joined to the stand-in host as openApp's is, and
 * plays `steps`, once `ready` shows.
 */
export async function openHome(
  page: Page,
  ready: (page: Page) => Locator,
  steps: Steps = [],
  standIn: Partial<StandIn> = {},
): Promise<void> {
  const relay = await standInHost(page, { ...holding, ...standIn })
  await page.goto(`/?bridge=${encodeURIComponent(BRIDGE)}`)
  await expect(ready(page)).toBeVisible()
  await play(page, relay, steps)
}

/**
 * Waits until every image on the page has decoded and every video shows a frame, so a screenshot
 * taken after its screen's data is in is the same each time.
 */
export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      [...document.images].every((image) => image.complete && image.naturalWidth > 0) &&
      [...document.querySelectorAll('video')].every((video) => video.readyState >= 2),
  )
}
