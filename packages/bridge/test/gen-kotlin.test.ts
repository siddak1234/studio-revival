import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { generateKotlin, KOTLIN_OUTPUT } from '../scripts/gen-kotlin.ts'

/** A schema with the given definitions, in the dialect glass.schema.json uses. */
const schema = (defs: Record<string, unknown>) => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $defs: defs,
})

/** An object definition with one required property. */
const objectWith = (property: Record<string, unknown>) => ({
  type: 'object',
  additionalProperties: false,
  required: ['a'],
  properties: { a: property },
})

describe('gen-kotlin', () => {
  it('generated Kotlin is up to date (run `pnpm gen:kotlin` after editing the schema)', () => {
    expect(readFileSync(KOTLIN_OUTPUT, 'utf8')).toBe(generateKotlin())
  })

  it('tells oneOf variants apart by kind, capability and op, ok, topic and action', () => {
    const kotlin = generateKotlin()
    expect(kotlin).toContain('return when (o["kind"]) {')
    expect(kotlin).toContain('return when (listOf(o["capability"], o["op"])) {')
    expect(kotlin).toContain('return when (o["ok"]) {')
    expect(kotlin).toContain('return when (o["topic"]) {')
    expect(kotlin).toContain('return when (o["action"]) {')
  })

  it('keeps comment delimiters in a description from opening or closing a Kotlin comment', () => {
    // Kotlin block comments nest: an unsplit `/*` comments out the rest of the file.
    const description = 'Read from apps/*/app.manifest.json; /* a note */, **/ and */* too.'
    const described = schema({ A: { ...objectWith({ type: 'string' }), description } })
    const doc = generateKotlin(described)
      .split('\n')
      .find((line) => line.startsWith('/** Read from apps/'))
    expect(doc).toBeDefined()
    const text = (doc as string).slice('/**'.length, -'*/'.length)
    expect(text).not.toContain('/*')
    expect(text).not.toContain('*/')
    expect(doc).toBe(
      '/** Read from apps/ * /app.manifest.json; / * a note * /, ** / and * / * too. */',
    )
  })

  it('stops on a keyword it does not translate, rather than drop the rule', () => {
    const withFormat = schema({ A: objectWith({ type: 'string', format: 'email' }) })
    expect(() => generateKotlin(withFormat)).toThrow(/"format"/)
  })

  it('stops on an optional property', () => {
    const optional = schema({ A: { ...objectWith({ type: 'string' }), required: [] } })
    expect(() => generateKotlin(optional)).toThrow(/optional/)
  })

  it('stops on an object that allows other properties', () => {
    const open = schema({ A: { ...objectWith({ type: 'string' }), additionalProperties: true } })
    expect(() => generateKotlin(open)).toThrow(/additionalProperties/)
  })

  it('stops on a pattern that could mean something else in java.util.regex', () => {
    const alternation = schema({ A: objectWith({ type: 'string', pattern: '^a|b$' }) })
    expect(() => generateKotlin(alternation)).toThrow(/pattern/)
    const unanchored = schema({ A: objectWith({ type: 'string', pattern: '[a-z]+' }) })
    expect(() => generateKotlin(unanchored)).toThrow(/pattern/)
  })

  it('stops on a oneOf whose variants no const or enum tells apart', () => {
    const variant = (op: string) => ({
      type: 'object',
      additionalProperties: false,
      required: ['kind', 'op'],
      properties: { kind: { const: 'request' }, op: { type: 'string', pattern: `^${op}$` } },
    })
    const ambiguous = schema({
      A: variant('a'),
      B: variant('b'),
      U: { oneOf: [{ $ref: '#/$defs/A' }, { $ref: '#/$defs/B' }] },
    })
    expect(() => generateKotlin(ambiguous)).toThrow(/tell its oneOf variants apart/)
  })
})
