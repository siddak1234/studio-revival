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

/** The lines of one top-level Kotlin declaration, from the line that starts it to its closing brace. */
function declaration(kotlin: string, start: string): string[] {
  const lines = kotlin.split('\n')
  const first = lines.indexOf(start)
  expect(first, `no line "${start}"`).toBeGreaterThanOrEqual(0)
  return lines.slice(first, lines.indexOf('}', first) + 1)
}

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
    // Each message set reads its own refusal: both are kind "denied", with different reasons.
    const branches = (union: string) =>
      declaration(kotlin, `sealed interface ${union} {`)
        .map((line) => line.trim())
        .filter((line) => line.startsWith('JsonPrimitive('))
    expect(branches('CapabilityMessage')).toEqual([
      'JsonPrimitive("hello") -> CapabilityHello.fromJson(o, at)',
      'JsonPrimitive("welcome") -> Welcome.fromJson(o, at)',
      'JsonPrimitive("denied") -> CapabilityDenied.fromJson(o, at)',
      'JsonPrimitive("request") -> CapabilityRequest.fromJson(o, at)',
      'JsonPrimitive("response") -> CapabilityResponse.fromJson(o, at)',
      'JsonPrimitive("event") -> CapabilityEvent.fromJson(o, at)',
    ])
    expect(branches('ControlMessage')).toEqual([
      'JsonPrimitive("hello") -> ControlHello.fromJson(o, at)',
      'JsonPrimitive("input") -> ControlInputMessage.fromJson(o, at)',
      'JsonPrimitive("welcome") -> Welcome.fromJson(o, at)',
      'JsonPrimitive("denied") -> ControlDenied.fromJson(o, at)',
      'JsonPrimitive("setting") -> ControlSetting.fromJson(o, at)',
      'JsonPrimitive("photoBegin") -> ControlPhotoBegin.fromJson(o, at)',
      'JsonPrimitive("photoPut") -> ControlPhotoPut.fromJson(o, at)',
      'JsonPrimitive("photoFinish") -> ControlPhotoFinish.fromJson(o, at)',
      'JsonPrimitive("photoSaved") -> ControlPhotoSaved.fromJson(o, at)',
      'JsonPrimitive("photoRefused") -> ControlPhotoRefused.fromJson(o, at)',
      'JsonPrimitive("photo") -> ControlPhoto.fromJson(o, at)',
    ])
  })

  it('checks exclusiveMinimum on a number, where a value equal to the bound fails', () => {
    const positive = schema({ A: objectWith({ type: ['number', 'null'], exclusiveMinimum: 0 }) })
    const kotlin = generateKotlin(positive)
    expect(kotlin).toContain('if (a != null) checkNumber(a, "/a", exclusiveMinimum = 0.0)')
    expect(kotlin).toContain('if (value <= exclusiveMinimum) throw ContractViolation(')
    const onInteger = schema({ A: objectWith({ type: 'integer', exclusiveMinimum: 0 }) })
    expect(() => generateKotlin(onInteger)).toThrow(/exclusiveMinimum/)
  })

  it('makes each scalar definition checkable on its own, and still checks it inline', () => {
    const tokens = schema({
      Token: { type: 'string', minLength: 1, maxLength: 8, description: 'From the QR code.' },
      A: objectWith({ $ref: '#/$defs/Token' }),
    })
    const kotlin = generateKotlin(tokens)
    expect(declaration(kotlin, 'object Token {')).toEqual([
      'object Token {',
      '    /** The most characters a value may have, counted as JSON Schema counts them. */',
      '    const val MAX_LENGTH = 8',
      '',
      '    fun fromJson(element: JsonElement, at: String = ""): String =',
      '        checkString(element.string(at), at, minLength = 1, maxLength = 8)',
      '}',
    ])
    expect(kotlin).toContain('/** From the QR code. */\nobject Token {')
    // The property keeps a String, checked inline, and the definition's description.
    expect(kotlin).toContain('    /** From the QR code. */\n    val a: String,')
    expect(kotlin).toContain('checkString(a, "/a", minLength = 1, maxLength = 8)')
    const asVariant = schema({
      Token: { type: 'string' },
      U: { oneOf: [{ $ref: '#/$defs/Token' }] },
    })
    expect(() => generateKotlin(asVariant)).toThrow(/cannot be a variant/)
  })

  it("writes a scalar property's description as its KDoc", () => {
    const described = schema({
      A: objectWith({ type: 'number', description: 'In dots per inch.' }),
    })
    expect(generateKotlin(described)).toContain('    /** In dots per inch. */\n    val a: Double,')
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

  it.each(['^[:]$', '^[:a]$', '^[.a]$', '^[=a]$'])(
    "stops on %s, a class Android's regular expressions, ICU's, read as a POSIX class",
    (pattern) => {
      expect(() => generateKotlin(schema({ A: objectWith({ type: 'string', pattern }) }))).toThrow(
        /pattern/,
      )
    },
  )

  it('reads a bounded list of objects item by item, and checks its bound when one is made', () => {
    const item = { ...objectWith({ type: 'string' }), title: 'Item' }
    const list = { type: 'array', items: { $ref: '#/$defs/Item' }, maxItems: 3 }
    const kotlin = generateKotlin(
      schema({ Item: item, Box: { ...objectWith(list), title: 'Box' } }),
    )
    expect(declaration(kotlin, 'data class Box(')).toEqual(
      expect.arrayContaining([
        '    val a: List<Item>,',
        '        checkItems(a, "/a", maxItems = 3)',
        '        put("a", JsonArray(a.map { it.toJson() }))',
        '                a = o.field(at, "a").listAt("$at/a", 3) { item, itemAt -> Item.fromJson(item, itemAt) },',
      ]),
    )
  })

  it('stops on a list with no bound, or of anything but objects defined once', () => {
    const item = { ...objectWith({ type: 'string' }), title: 'Item' }
    const unbounded = { type: 'array', items: { $ref: '#/$defs/Item' } }
    expect(() => generateKotlin(schema({ Item: item, Box: objectWith(unbounded) }))).toThrow(
      /maxItems/,
    )
    const strings = { type: 'array', items: { type: 'string' }, maxItems: 3 }
    expect(() => generateKotlin(schema({ Box: objectWith(strings) }))).toThrow(/items/)
  })

  it("copies base64's and a timestamp's patterns, whose classes mean the same in both engines", () => {
    const base64 = schema({ A: objectWith({ type: 'string', pattern: '^[A-Za-z0-9+/]*={0,2}$' }) })
    // Kotlin's strings take $ as a template, so the generator writes it as \$.
    expect(generateKotlin(base64)).toContain('Regex("^[A-Za-z0-9+/]*={0,2}\\$")')
    const time = '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$'
    expect(generateKotlin(schema({ A: objectWith({ type: 'string', pattern: time }) }))).toContain(
      `Regex("${time.replace('$', '\\$')}")`,
    )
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
