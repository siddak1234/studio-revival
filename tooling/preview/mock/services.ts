import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { requestTarget } from './target.ts'

/** Board data from the Closet board (Closet.dc.html), with prices null until a store is picked. */
const catalog = JSON.parse(
  readFileSync(new URL('./fixtures/catalog.json', import.meta.url), 'utf8'),
) as { categories: Array<{ items: Array<{ id: string; colors: Array<{ id: string }> }> }> }

/**
 * Recorded from api.weather.gov on 2026-12-07 for NWS's documented example point
 * (39.7456,-97.0892, grid TOP/32,81), normalized as services/weather-proxy/openapi.yaml says.
 */
const forecast = readFileSync(new URL('./fixtures/weather-forecast.json', import.meta.url), 'utf8')

/** The operations mocked here, by service: each must be in services/<name>/openapi.yaml. */
export const mockedOperations = {
  catalog: ['GET /categories'],
  'weather-proxy': ['GET /forecast'],
  tryon: ['POST /renders'],
} as const

type Next = (error?: unknown) => void

function send(res: ServerResponse, status: number, type: string, body: string | Uint8Array) {
  res.statusCode = status
  res.setHeader('Content-Type', type)
  res.end(body)
}

function problem(res: ServerResponse, status: number, title: string, detail?: string) {
  send(res, status, 'application/problem+json', JSON.stringify({ title, status, detail }))
}

function inRange(value: string | null, limit: number): boolean {
  if (value === null || value.trim() === '') return false
  const n = Number(value)
  return Number.isFinite(n) && Math.abs(n) <= limit
}

async function render(req: IncomingMessage, res: ServerResponse) {
  let form: FormData
  try {
    const request = new Request('http://mock/renders', {
      method: 'POST',
      headers: req.headers as Record<string, string>,
      body: Readable.toWeb(req) as ReadableStream,
      duplex: 'half',
    } as RequestInit)
    form = await request.formData()
  } catch {
    return problem(res, 400, 'Expected multipart/form-data')
  }
  const frame = form.get('frame')
  const itemId = form.get('itemId')
  const colorId = form.get('colorId')
  if (!(frame instanceof Blob) || typeof itemId !== 'string' || typeof colorId !== 'string') {
    return problem(res, 400, 'frame, itemId and colorId are required')
  }
  const bytes = new Uint8Array(await frame.arrayBuffer())
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return problem(res, 400, 'frame is not a JPEG')
  const item = catalog.categories.flatMap((c) => c.items).find((i) => i.id === itemId)
  if (!item?.colors.some((c) => c.id === colorId)) {
    return problem(res, 400, 'Unknown item or color', `${itemId} / ${colorId}`)
  }
  // No provider on the Mac (decision 5): the mock "render" returns the captured frame unchanged.
  send(res, 200, 'image/jpeg', bytes)
}

/**
 * Mock services for the Mac (plan p. 8), mounted at /api/<service>/ with the paths and shapes of
 * services/<service>/openapi.yaml. Cross-origin calls, such as from the home view on its own port,
 * get Vite's default CORS, which allows localhost origins only.
 */
export function servicesMiddleware() {
  return (req: IncomingMessage, res: ServerResponse, next: Next) => {
    // Origin form (/api/...) or absolute form (http://host/api/...); any other target, and any
    // path outside /api/, such as //x/api/..., goes to the next handler.
    const target = requestTarget(req.url)
    if (target === null || !target.path.startsWith('/api/')) return next()
    const route = `${req.method} ${target.path}`
    if (route === 'GET /api/catalog/categories') {
      return send(res, 200, 'application/json', JSON.stringify(catalog))
    }
    if (route === 'GET /api/weather-proxy/forecast') {
      const { query: q } = target
      if (!inRange(q.get('latitude'), 90) || !inRange(q.get('longitude'), 180)) {
        return problem(res, 400, 'latitude and longitude are required and must be in range')
      }
      return send(res, 200, 'application/json', forecast)
    }
    if (route === 'POST /api/tryon/renders') {
      render(req, res).catch(next)
      return
    }
    problem(res, 404, 'No such mock route', route)
  }
}
