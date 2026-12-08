import { readFileSync } from 'node:fs'
import {
  createServer,
  request as httpRequest,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http'
import type { AddressInfo } from 'node:net'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { mockedOperations, servicesMiddleware } from '../mock/services.ts'

interface OpenApi {
  openapi: string
  info: { title: string; version: string }
  paths: Record<
    string,
    Record<string, { responses: Record<string, { content?: Record<string, { schema?: object }> }> }>
  >
  components?: { schemas?: Record<string, object> }
}

const specFor = (service: string) =>
  parse(
    readFileSync(new URL(`../../../services/${service}/openapi.yaml`, import.meta.url), 'utf8'),
  ) as OpenApi

/** Compiles one response schema of an OpenAPI 3.1 document (its schemas are JSON Schema 2020-12). */
function validator(spec: OpenApi, path: string, method: string, status: string, type: string) {
  const schema = spec.paths[path]?.[method]?.responses[status]?.content?.[type]?.schema
  if (!schema)
    throw new Error(`${spec.info.title}: no ${status} ${type} schema for ${method} ${path}`)
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: true })
  addFormats(ajv)
  const rewrite = (value: object) =>
    JSON.parse(JSON.stringify(value).replaceAll('#/components/schemas/', '#/$defs/')) as object
  return ajv.compile({ ...rewrite(schema), $defs: rewrite(spec.components?.schemas ?? {}) })
}

let server: Server
let base: string
beforeAll(async () => {
  const middleware = servicesMiddleware()
  server = createServer((req, res) =>
    middleware(req, res, () => {
      res.statusCode = 500
      res.end()
    }),
  )
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
})
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())))

describe('service specs', () => {
  it.each(Object.entries(mockedOperations))(
    '%s is OpenAPI 3.1 and lists every mocked operation',
    (service, operations) => {
      const spec = specFor(service)
      expect(spec.openapi).toBe('3.1.0')
      expect(spec.info.title).toBe(service)
      const inSpec = Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.keys(methods).map((method) => `${method.toUpperCase()} ${path}`),
      )
      expect(inSpec.sort()).toEqual([...operations].sort())
    },
  )
})

describe('mock services match their specs', () => {
  it('catalog: GET /categories', async () => {
    const response = await fetch(`${base}/catalog/categories`)
    expect(response.status).toBe(200)
    const body: unknown = await response.json()
    const validate = validator(specFor('catalog'), '/categories', 'get', '200', 'application/json')
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true)
    expect(
      (body as { categories: Array<{ label: string }> }).categories.map((c) => c.label),
    ).toEqual(['Dresses', 'Tops', 'Bottoms', 'Shoes'])
  })

  it('weather-proxy: GET /forecast, and 400 without coordinates', async () => {
    const spec = specFor('weather-proxy')
    const ok = await fetch(`${base}/weather-proxy/forecast?latitude=39.7456&longitude=-97.0892`)
    expect(ok.status).toBe(200)
    const validate = validator(spec, '/forecast', 'get', '200', 'application/json')
    const body: unknown = await ok.json()
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true)
    const bad = await fetch(`${base}/weather-proxy/forecast?latitude=200`)
    expect(bad.status).toBe(400)
    expect(bad.headers.get('content-type')).toBe('application/problem+json')
    const problem = validator(spec, '/forecast', 'get', '400', 'application/problem+json')
    expect(problem(await bad.json())).toBe(true)
  })

  it('tryon: POST /renders returns a JPEG, and 400 for an unknown item', async () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9,
    ])
    const form = (itemId: string) => {
      const data = new FormData()
      data.set('frame', new Blob([jpeg], { type: 'image/jpeg' }), 'frame.jpg')
      data.set('itemId', itemId)
      data.set('colorId', 'sage')
      return data
    }
    const ok = await fetch(`${base}/tryon/renders`, { method: 'POST', body: form('wrap-dress') })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('content-type')).toBe('image/jpeg')
    expect(new Uint8Array(await ok.arrayBuffer())).toEqual(jpeg)
    const bad = await fetch(`${base}/tryon/renders`, { method: 'POST', body: form('nope') })
    expect(bad.status).toBe(400)
    const problem = validator(
      specFor('tryon'),
      '/renders',
      'post',
      '400',
      'application/problem+json',
    )
    expect(problem(await bad.json())).toBe(true)
  })

  it('tryon: 400 for each case its spec lists: a missing field, a frame not a JPEG, an unknown item or color', async () => {
    const problem = validator(
      specFor('tryon'),
      '/renders',
      'post',
      '400',
      'application/problem+json',
    )
    const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' })
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/jpeg' })
    const form = (fields: Record<string, string | Blob>) => {
      const data = new FormData()
      for (const [name, value] of Object.entries(fields)) data.set(name, value)
      return data
    }
    const cases: Array<[string, BodyInit]> = [
      ['not multipart', 'frame=1'],
      ['no frame', form({ itemId: 'wrap-dress', colorId: 'sage' })],
      ['no itemId', form({ frame: jpeg, colorId: 'sage' })],
      ['no colorId', form({ frame: jpeg, itemId: 'wrap-dress' })],
      ['a frame that is not a JPEG', form({ frame: png, itemId: 'wrap-dress', colorId: 'sage' })],
      ['an unknown color', form({ frame: jpeg, itemId: 'wrap-dress', colorId: 'nope' })],
    ]
    for (const [name, body] of cases) {
      const response = await fetch(`${base}/tryon/renders`, { method: 'POST', body })
      expect(response.status, name).toBe(400)
      expect(response.headers.get('content-type'), name).toBe('application/problem+json')
      expect(problem(await response.json()), name).toBe(true)
    }
  })

  it('answers an unknown route with a 404 problem, and adds no CORS header of its own', async () => {
    const response = await fetch(`${base}/catalog/nope`)
    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toBe('application/problem+json')
    expect(await response.json()).toMatchObject({ status: 404 })
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
  })
})

describe('mock services, edge cases', () => {
  it.each([
    ['latitude=39.7456&longitude=200', 'longitude out of range'],
    ['latitude=91&longitude=-97.0892', 'latitude out of range'],
    ['latitude=north&longitude=-97.0892', 'latitude not a number'],
    ['latitude=39.7456&longitude=', 'longitude empty'],
  ])('weather-proxy: 400 for %s (%s)', async (query) => {
    const response = await fetch(`${base}/weather-proxy/forecast?${query}`)
    expect(response.status).toBe(400)
    expect(response.headers.get('content-type')).toBe('application/problem+json')
  })

  it("weather-proxy: 200 at the spec's inclusive bounds", async () => {
    for (const query of ['latitude=90&longitude=-180', 'latitude=-90&longitude=180']) {
      expect((await fetch(`${base}/weather-proxy/forecast?${query}`)).status, query).toBe(200)
    }
  })

  it('serves a request whose target is in absolute form', async () => {
    const { port } = server.address() as AddressInfo
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const outgoing = httpRequest(
        { host: '127.0.0.1', port, path: `http://127.0.0.1:${port}/api/catalog/categories` },
        (response) => {
          response.resume()
          resolve(response.statusCode)
        },
      )
      outgoing.on('error', reject)
      outgoing.end()
    })
    expect(status).toBe(200)
  })

  it.each(['//', '//x/api/catalog/categories', 'http://[::1/x'])(
    'passes the request target %s, which names no /api/ path, to the next handler',
    (target) => {
      let passed = false
      servicesMiddleware()({ url: target } as IncomingMessage, {} as ServerResponse, () => {
        passed = true
      })
      expect(passed).toBe(true)
    },
  )
})
