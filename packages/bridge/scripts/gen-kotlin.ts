// Generates glass-host's Kotlin contract types from contracts/glass.schema.json, the one schema the
// TypeScript types also come from (decision 12, docs/plan/README.md). Run with `pnpm gen:kotlin`;
// a test fails if the committed file is out of date.
//
// The generator reads only the JSON Schema keywords glass.schema.json uses and stops on any other,
// so no rule in the schema can be left out of the Kotlin side unnoticed. Each oneOf becomes a sealed
// interface whose variants are told apart by their const (or enum) properties: "kind", then
// "capability" and "op", "ok", "topic" or "action", whichever separate that oneOf's variants. Each
// scalar definition, such as RequestId, is checked inline where a property refers to it, and also
// becomes an object whose fromJson checks a value on its own, as the mock host checks one with ajv.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const KOTLIN_OUTPUT = new URL(
  '../../../device/glass-host/core/src/main/kotlin/studio/glasshost/contract/Glass.kt',
  import.meta.url,
)
const SCHEMA_FILE = new URL('../contracts/glass.schema.json', import.meta.url)
const PACKAGE = 'studio.glasshost.contract'
const DIALECT = 'https://json-schema.org/draft/2020-12/schema'

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
type Node = { [key: string]: Json }
type Literal = string | number | boolean
type Scalar = 'string' | 'number' | 'integer' | 'boolean'

interface Checks {
  minLength?: number
  maxLength?: number
  /** The name of the Kotlin Regex value that holds the pattern. */
  pattern?: string
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
}

interface ScalarRule {
  kind: 'scalar'
  scalar: Scalar
  nullable: boolean
  checks: Checks
}

type Field =
  | { name: string; kind: 'const'; value: Literal }
  | ({ name: string; doc: string[] } & ScalarRule)
  | { name: string; kind: 'enum'; type: string }
  | { name: string; kind: 'ref'; type: string }
  /** An array of one object type, with at most maxItems of them. */
  | { name: string; kind: 'list'; type: string; maxItems: number; doc: string[] }

interface ObjectType {
  kind: 'object'
  name: string
  doc: string[]
  fields: Field[]
  parents: string[]
}
interface UnionType {
  kind: 'union'
  name: string
  doc: string[]
  variants: string[]
  parents: string[]
}
interface EnumType {
  kind: 'enum'
  name: string
  doc: string[]
  values: string[]
}
/** A scalar definition such as AppId. */
interface AliasType {
  kind: 'alias'
  name: string
  doc: string[]
  field: Extract<Field, { kind: 'scalar' }>
}
type Decl = ObjectType | UnionType | EnumType | AliasType

const ROOT_KEYWORDS = ['$schema', '$id', 'title', 'description', '$defs']
const KEYWORDS = new Set([
  'title',
  'description',
  'type',
  'properties',
  'required',
  'additionalProperties',
  'const',
  'enum',
  'pattern',
  'minLength',
  'maxLength',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  '$ref',
  'oneOf',
  'items',
  'maxItems',
])
const SCALAR_TYPES: Record<Scalar, string> = {
  string: 'String',
  number: 'Double',
  integer: 'Int',
  boolean: 'Boolean',
}
const KOTLIN_KEYWORDS = new Set(
  'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while'.split(
    ' ',
  ),
)
// Only these regular expressions are copied into Kotlin: anchored, no alternation, literal
// characters and ASCII classes with quantifiers. They mean the same in ECMA-262 (which JSON Schema
// and ajv use), in the JVM's java.util.regex and in Android's, which is ICU's, so Kotlin's full
// match gives JSON Schema's answer on the Mac and on the Mirror. Inside a class, `+`, `/`, `=`, `.`
// and `:` are literal in all three, as base64's alphabet needs, but a class may not open with `:`,
// `.` or `=`: ICU reads `[:` as a POSIX class (`[:alpha:]`), and Android 6 throws on `[:]` as the
// generated class loads. Outside a class, `:` and `=` are literal, as a timestamp needs.
const ATOM = String.raw`(?:\[(?![:.=])[A-Za-z0-9._+/=:-]+\]|[A-Za-z0-9_=:-])`
const QUANTIFIER = String.raw`(?:[*+?]|\{[0-9]+(?:,[0-9]*)?\})`
const PORTABLE_PATTERN = new RegExp(String.raw`^\^(?:${ATOM}${QUANTIFIER}?)+\$$`)

function fail(where: string, message: string): never {
  throw new Error(`glass.schema.json ${where}: ${message}`)
}

function isNode(value: Json | undefined): value is Node {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asNode(value: Json | undefined, where: string): Node {
  if (!isNode(value)) fail(where, 'must be an object')
  return value
}

function only(node: Node, where: string, allowed: readonly string[]): void {
  for (const key of Object.keys(node)) {
    if (!KEYWORDS.has(key))
      fail(where, `uses "${key}", which the Kotlin generator does not support`)
    if (!allowed.includes(key)) fail(where, `"${key}" is not supported here`)
  }
}

/** The values of a string enum, each a string, at least one, none twice. */
function enumValues(node: Node, where: string): string[] {
  only(node, where, ['enum', 'type', 'title', 'description'])
  if (node.type !== undefined && node.type !== 'string') fail(where, 'enums must be of strings')
  const values = node.enum
  if (!Array.isArray(values) || values.length === 0) fail(where, 'enum must list values')
  const strings = values.map((v) =>
    typeof v === 'string' ? v : fail(where, 'enums must be of strings'),
  )
  if (new Set(strings).size !== strings.length) fail(where, 'enum values must be unique')
  return strings
}

function docOf(node: Node): string[] {
  return typeof node.description === 'string' ? [node.description] : []
}

function pascal(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function upperSnake(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .toUpperCase()
}

function identifier(name: string, where: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) fail(where, `"${name}" is not a plain identifier`)
  return KOTLIN_KEYWORDS.has(name) ? `\`${name}\`` : name
}

/** A Kotlin string literal. `$` is escaped so that nothing is read as a template. */
function str(value: string): string {
  let out = '"'
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    if (char === '\\' || char === '"' || char === '$') out += `\\${char}`
    else if (char === '\n') out += '\\n'
    else if (char === '\r') out += '\\r'
    else if (char === '\t') out += '\\t'
    else if (code < 0x20) out += `\\u${code.toString(16).padStart(4, '0')}`
    else out += char
  }
  return `${out}"`
}

function literal(value: Literal): string {
  return typeof value === 'string' ? str(value) : String(value)
}

function jsonLiteral(value: Literal): string {
  return `JsonPrimitive(${literal(value)})`
}

function doubleLiteral(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : String(value)
}

/**
 * A KDoc line. Kotlin block comments nest, so a description's `/*` would open a comment that never
 * closes, and its `*` + `/` would end the KDoc early: both are split with a space. Splitting every
 * `*` + `/` first leaves no `*` before a `/`, so splitting `/*` next cannot make a new one.
 */
function kdoc(lines: readonly string[], indent: string): string[] {
  if (lines.length === 0) return []
  const text = lines.join(' ').replaceAll('*/', '* /').replaceAll('/*', '/ *')
  return [`${indent}/** ${text} */`]
}

function kotlinType(field: Field): string {
  switch (field.kind) {
    case 'const':
      if (typeof field.value === 'string') return 'String'
      return typeof field.value === 'boolean' ? 'Boolean' : 'Int'
    case 'scalar':
      return SCALAR_TYPES[field.scalar] + (field.nullable ? '?' : '')
    case 'enum':
    case 'ref':
      return field.type
    case 'list':
      return `List<${field.type}>`
  }
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]]
  return items.flatMap((item, i) =>
    combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]),
  )
}

function product(lists: readonly Literal[][]): Literal[][] {
  return lists.reduce<Literal[][]>(
    (acc, list) => acc.flatMap((prefix) => list.map((value) => [...prefix, value])),
    [[]],
  )
}

class Model {
  readonly types = new Map<string, Decl>()
  /** The order in which types are written: each schema definition, then the types it introduced. */
  readonly order: string[] = []
  /** Regular expression source to the name of its Kotlin value. */
  readonly patterns = new Map<string, string>()
  readonly #defs: Node

  constructor(schema: Json) {
    const root = asNode(schema, '#')
    for (const key of Object.keys(root)) {
      if (!ROOT_KEYWORDS.includes(key))
        fail('#', `uses "${key}", which the generator does not support`)
    }
    if (root.$schema !== DIALECT) fail('#', `$schema must be ${DIALECT}`)
    this.#defs = asNode(root.$defs, '#/$defs')
    // Objects and oneOfs become Kotlin types. Declare them all first, so a $ref can point forward.
    for (const [key, value] of Object.entries(this.#defs)) {
      const where = `#/$defs/${key}`
      const node = asNode(value, where)
      if (node.title !== undefined && node.title !== key) fail(where, 'title must equal its key')
      if (node.oneOf !== undefined) {
        this.#declare(
          { kind: 'union', name: key, doc: docOf(node), variants: [], parents: [] },
          where,
        )
      } else if (node.type === 'object') {
        this.#declare(
          { kind: 'object', name: key, doc: docOf(node), fields: [], parents: [] },
          where,
        )
      } else if (node.enum !== undefined) {
        // A string enum of its own, such as SettingKey: one Kotlin enum, shared by every property
        // that refers to it.
        this.#declare(
          { kind: 'enum', name: key, doc: docOf(node), values: enumValues(node, where) },
          where,
        )
      }
    }
    for (const [key, value] of Object.entries(this.#defs)) {
      const where = `#/$defs/${key}`
      const node = asNode(value, where)
      const decl = this.types.get(key)
      this.order.push(key)
      if (decl === undefined) {
        // A scalar definition such as AppId: applied inline where it is referenced, and written
        // as an object of its own, so a value can be checked against it alone.
        const field = { name: key, doc: [], ...this.#scalar(node, where, key) }
        this.#declare({ kind: 'alias', name: key, doc: docOf(node), field }, where)
      } else if (decl.kind === 'object') this.#fillObject(decl, node, where)
      else if (decl.kind === 'union') this.#fillUnion(decl, node, where)
    }
  }

  get(name: string): Decl {
    return this.types.get(name) ?? fail(name, 'is not a declared type')
  }

  /** The objects a type stands for: itself, or every variant of a oneOf, recursively. */
  leaves(name: string, seen: readonly string[] = []): ObjectType[] {
    if (seen.includes(name)) fail(name, 'is a oneOf that contains itself')
    const decl = this.get(name)
    if (decl.kind === 'object') return [decl]
    if (decl.kind === 'union') return decl.variants.flatMap((v) => this.leaves(v, [...seen, name]))
    return fail(name, `an ${decl.kind} cannot be a oneOf variant`)
  }

  ancestors(name: string): string[] {
    const decl = this.get(name)
    const parents = decl.kind === 'object' || decl.kind === 'union' ? decl.parents : []
    const all = parents.flatMap((parent) => [parent, ...this.ancestors(parent)])
    return [...new Set(all)]
  }

  /** Properties every variant of a oneOf has with the same Kotlin type; the sealed interface declares them. */
  shared(union: UnionType): Field[] {
    const leaves = this.leaves(union.name)
    const first = leaves[0] ?? fail(union.name, 'has no variants')
    return first.fields.filter((field) =>
      leaves.every((leaf) => {
        const same = leaf.fields.find((f) => f.name === field.name)
        return same !== undefined && kotlinType(same) === kotlinType(field)
      }),
    )
  }

  /** Names of the properties some ancestor oneOf already declares, which a type must override. */
  inherited(name: string): Set<string> {
    const names = this.ancestors(name).flatMap((ancestor) => {
      const decl = this.get(ancestor)
      return decl.kind === 'union' ? this.shared(decl).map((f) => f.name) : []
    })
    return new Set(names)
  }

  /** The values a leaf allows for one property, if a string or boolean const or a string enum fixes them. */
  allowed(leaf: ObjectType, property: string): Literal[] | undefined {
    const field = leaf.fields.find((f) => f.name === property)
    if (field?.kind === 'const' && typeof field.value !== 'number') return [field.value]
    if (field?.kind === 'enum') {
      const decl = this.get(field.type)
      if (decl.kind === 'enum') return decl.values
    }
    return undefined
  }

  /**
   * The fewest properties whose values tell a oneOf's variants apart, and the values that pick each
   * variant. Because the value sets never overlap, at most one variant can match a message, as oneOf
   * requires.
   */
  discriminator(union: UnionType): { properties: string[]; branches: Map<string, Literal[][]> } {
    const groups = union.variants.map((variant) => ({ variant, leaves: this.leaves(variant) }))
    const all = groups.flatMap((g) => g.leaves)
    const first = all[0] ?? fail(union.name, 'has no variants')
    const candidates = first.fields
      .map((f) => f.name)
      .filter((p) => all.every((leaf) => this.allowed(leaf, p) !== undefined))
    for (let size = 1; size <= candidates.length; size++) {
      for (const properties of combinations(candidates, size)) {
        const branches = new Map<string, Literal[][]>()
        const owner = new Map<string, string>()
        let separates = true
        for (const { variant, leaves } of groups) {
          const keys = new Map<string, Literal[]>()
          for (const leaf of leaves) {
            const values = properties.map((p) => this.allowed(leaf, p) ?? [])
            for (const key of product(values)) keys.set(JSON.stringify(key), key)
          }
          for (const id of keys.keys()) {
            const taken = owner.get(id)
            if (taken !== undefined && taken !== variant) separates = false
            owner.set(id, variant)
          }
          branches.set(variant, [...keys.values()])
        }
        if (separates) return { properties, branches }
      }
    }
    return fail(union.name, 'no const or enum properties tell its oneOf variants apart')
  }

  #declare(decl: Decl, where: string): void {
    if (this.types.has(decl.name)) fail(where, `defines ${decl.name} a second time`)
    this.types.set(decl.name, decl)
  }

  #fillObject(decl: ObjectType, node: Node, where: string): void {
    only(node, where, [
      'type',
      'title',
      'description',
      'properties',
      'required',
      'additionalProperties',
    ])
    if (node.additionalProperties !== false) fail(where, 'must set additionalProperties: false')
    const properties = node.properties === undefined ? {} : asNode(node.properties, where)
    const required = node.required ?? []
    if (!Array.isArray(required)) fail(where, 'required must be a list')
    for (const name of required) {
      if (typeof name !== 'string' || !(name in properties)) {
        fail(where, `requires ${JSON.stringify(name)}, which it does not define`)
      }
    }
    for (const [name, value] of Object.entries(properties)) {
      const at = `${where}/properties/${name}`
      identifier(name, at)
      if (!required.includes(name))
        fail(at, 'is optional; the generator supports required properties only')
      decl.fields.push(this.#field(decl.name, name, asNode(value, at), at))
    }
  }

  #fillUnion(decl: UnionType, node: Node, where: string): void {
    only(node, where, ['oneOf', 'title', 'description'])
    const variants = node.oneOf
    if (!Array.isArray(variants) || variants.length === 0) fail(where, 'oneOf must list variants')
    for (const [i, value] of variants.entries()) {
      const at = `${where}/oneOf/${i}`
      const item = asNode(value, at)
      let variant: Decl
      if (item.$ref !== undefined) {
        only(item, at, ['$ref'])
        variant = this.get(this.#ref(item.$ref, at))
      } else if (item.type === 'object' && typeof item.title === 'string') {
        variant = { kind: 'object', name: item.title, doc: docOf(item), fields: [], parents: [] }
        this.#declare(variant, at)
        this.order.push(variant.name)
        this.#fillObject(variant, item, at)
      } else {
        fail(at, 'a variant must be a $ref or an object with a title')
      }
      if (variant.kind === 'enum' || variant.kind === 'alias') {
        fail(at, `an ${variant.kind} cannot be a variant`)
      }
      variant.parents.push(decl.name)
      decl.variants.push(variant.name)
    }
  }

  #ref(value: Json | undefined, where: string): string {
    const match = typeof value === 'string' ? /^#\/\$defs\/([A-Za-z0-9]+)$/.exec(value) : null
    const key = match?.[1]
    if (key === undefined || this.#defs[key] === undefined)
      fail(where, `cannot resolve $ref ${value}`)
    return key
  }

  #field(parent: string, name: string, node: Node, where: string): Field {
    if (node.const !== undefined) {
      only(node, where, ['const', 'title', 'description'])
      const value = node.const
      if (
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        (typeof value === 'number' && Number.isSafeInteger(value))
      ) {
        return { name, kind: 'const', value }
      }
      return fail(where, 'const must be a string, a boolean or an integer')
    }
    if (node.$ref !== undefined) {
      only(node, where, ['$ref'])
      const key = this.#ref(node.$ref, where)
      const decl = this.types.get(key)
      if (decl?.kind === 'enum') return { name, kind: 'enum', type: decl.name }
      if (decl !== undefined && decl.kind !== 'alias') return { name, kind: 'ref', type: decl.name }
      // A scalar definition is checked inline, so the property keeps its Kotlin scalar type, and
      // the definition's description with it.
      const definition = asNode(this.#defs[key], key)
      return { name, doc: docOf(definition), ...this.#scalar(definition, `#/$defs/${key}`, key) }
    }
    if (node.enum !== undefined) {
      const type = parent + pascal(name)
      this.#declare(
        { kind: 'enum', name: type, doc: docOf(node), values: enumValues(node, where) },
        where,
      )
      this.order.push(type)
      return { name, kind: 'enum', type }
    }
    if (node.type === 'array') {
      only(node, where, ['type', 'items', 'maxItems', 'description'])
      const items = asNode(node.items, `${where}/items`)
      only(items, `${where}/items`, ['$ref'])
      const decl = this.types.get(this.#ref(items.$ref, `${where}/items`))
      if (decl?.kind !== 'object') fail(where, 'items must be a $ref to an object definition')
      const { maxItems } = node
      if (typeof maxItems !== 'number' || !Number.isSafeInteger(maxItems) || maxItems < 0) {
        fail(where, 'an array needs maxItems, so that no message can grow without bound')
      }
      return { name, kind: 'list', type: decl.name, maxItems, doc: docOf(node) }
    }
    if (node.type === 'object') {
      const type = typeof node.title === 'string' ? node.title : parent + pascal(name)
      const decl: ObjectType = {
        kind: 'object',
        name: type,
        doc: docOf(node),
        fields: [],
        parents: [],
      }
      this.#declare(decl, where)
      this.order.push(type)
      this.#fillObject(decl, node, where)
      return { name, kind: 'ref', type }
    }
    return { name, doc: docOf(node), ...this.#scalar(node, where, parent + pascal(name)) }
  }

  #scalar(node: Node, where: string, nameHint: string): ScalarRule {
    only(node, where, [
      'type',
      'title',
      'description',
      'pattern',
      'minLength',
      'maxLength',
      'minimum',
      'maximum',
      'exclusiveMinimum',
    ])
    const declared = Array.isArray(node.type) ? node.type : [node.type]
    const nullable = declared.includes('null')
    const rest = declared.filter((t) => t !== 'null')
    const scalar = rest[0]
    if (
      rest.length !== 1 ||
      declared.length !== (nullable ? 2 : 1) ||
      (scalar !== 'string' && scalar !== 'number' && scalar !== 'integer' && scalar !== 'boolean')
    ) {
      return fail(
        where,
        'type must be one of string, number, integer or boolean, or that and "null"',
      )
    }
    const checks: Checks = {}
    const count = (key: 'minLength' | 'maxLength'): number => {
      const value = node[key]
      if (scalar !== 'string') fail(where, `${key} applies to strings only`)
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
        fail(where, `${key} must be a non-negative integer`)
      }
      return value
    }
    const bound = (key: 'minimum' | 'maximum' | 'exclusiveMinimum'): number => {
      const value = node[key]
      if (scalar !== 'number' && scalar !== 'integer') fail(where, `${key} applies to numbers only`)
      if (typeof value !== 'number' || !Number.isFinite(value))
        fail(where, `${key} must be a number`)
      if (scalar === 'integer' && !(Number.isInteger(value) && Math.abs(value) <= 2 ** 31 - 1)) {
        fail(where, `${key} of an integer must be a 32-bit integer`)
      }
      return value
    }
    if (node.minLength !== undefined) checks.minLength = count('minLength')
    if (node.maxLength !== undefined) checks.maxLength = count('maxLength')
    if (node.minimum !== undefined) checks.minimum = bound('minimum')
    if (node.maximum !== undefined) checks.maximum = bound('maximum')
    if (node.exclusiveMinimum !== undefined) {
      // The one use in glass.schema.json is on a number; the Kotlin check exists for numbers only.
      if (scalar !== 'number') fail(where, 'exclusiveMinimum is supported on numbers only')
      checks.exclusiveMinimum = bound('exclusiveMinimum')
    }
    if (node.pattern !== undefined) {
      if (scalar !== 'string') fail(where, 'pattern applies to strings only')
      const source = node.pattern
      if (typeof source !== 'string' || !PORTABLE_PATTERN.test(source)) {
        fail(
          where,
          `pattern ${JSON.stringify(source)} is outside the subset the generator copies to Kotlin`,
        )
      }
      const existing = this.patterns.get(source)
      const patternName = existing ?? `${upperSnake(nameHint)}_PATTERN`
      if (existing === undefined) this.patterns.set(source, patternName)
      checks.pattern = patternName
    }
    return { kind: 'scalar', scalar, nullable, checks }
  }
}

/** The arguments a check call passes after the value and its path. */
function checkArguments(field: Extract<Field, { kind: 'scalar' }>): string {
  const { checks } = field
  const args: string[] = []
  if (field.scalar === 'string') {
    if (checks.minLength !== undefined) args.push(`minLength = ${checks.minLength}`)
    if (checks.maxLength !== undefined) args.push(`maxLength = ${checks.maxLength}`)
    if (checks.pattern !== undefined) args.push(`pattern = ${checks.pattern}`)
  } else {
    const format = field.scalar === 'integer' ? String : doubleLiteral
    if (checks.minimum !== undefined) args.push(`minimum = ${format(checks.minimum)}`)
    if (checks.maximum !== undefined) args.push(`maximum = ${format(checks.maximum)}`)
    if (checks.exclusiveMinimum !== undefined) {
      args.push(`exclusiveMinimum = ${format(checks.exclusiveMinimum)}`)
    }
  }
  return args.map((a) => `, ${a}`).join('')
}

const CHECK_FUNCTION: Record<Scalar, string | undefined> = {
  string: 'checkString',
  number: 'checkNumber',
  integer: 'checkInteger',
  boolean: undefined,
}

/** Whether constructing a value of this field needs a check (numbers always: JSON has no NaN). */
function needsCheck(field: Extract<Field, { kind: 'scalar' }>): boolean {
  if (field.scalar === 'number') return true
  return CHECK_FUNCTION[field.scalar] !== undefined && checkArguments(field) !== ''
}

/** A property's value read from its object `o`, whose path is `at`, and checked. */
function decodeExpression(field: Field, model: Model): string {
  const at = str(`/${field.name}`).replace(/^"/, '"$at')
  return readExpression(field, model, `o.field(at, ${str(field.name)})`, at)
}

/** The Kotlin expression that reads the JsonElement `value` as `field` and checks it; `at` is its path. */
function readExpression(field: Field, model: Model, value: string, at: string): string {
  switch (field.kind) {
    case 'const':
      return fail(field.name, 'consts are not decoded')
    case 'enum':
    case 'ref':
      return `${model.get(field.type).name}.fromJson(${value}, ${at})`
    case 'list':
      return `${value}.listAt(${at}, ${field.maxItems}) { item, itemAt -> ${model.get(field.type).name}.fromJson(item, itemAt) }`
    case 'scalar': {
      const read = `${value}.${field.scalar}${field.nullable ? 'OrNull' : ''}(${at})`
      const check = CHECK_FUNCTION[field.scalar]
      if (check === undefined || !needsCheck(field)) return read
      const args = checkArguments(field)
      return field.nullable
        ? `${read}?.let { ${check}(it, ${at}${args}) }`
        : `${check}(${read}, ${at}${args})`
    }
  }
}

function encodeStatement(field: Field): string {
  const key = str(field.name)
  const name = identifier(field.name, field.name)
  switch (field.kind) {
    case 'const':
      return `put(${key}, ${literal(field.value)})`
    case 'scalar':
      return `put(${key}, ${name})`
    case 'enum':
      return `put(${key}, ${name}.json)`
    case 'ref':
      return `put(${key}, ${name}.toJson())`
    case 'list':
      return `put(${key}, JsonArray(${name}.map { it.toJson() }))`
  }
}

/** Blocks of a class body, separated by blank lines. */
function body(blocks: readonly string[][]): string[] {
  return blocks.filter((b) => b.length > 0).flatMap((b, i) => (i === 0 ? b : ['', ...b]))
}

function emitObject(model: Model, decl: ObjectType): string[] {
  const inherited = model.inherited(decl.name)
  const override = (name: string) => (inherited.has(name) ? 'override ' : '')
  const values = decl.fields.filter((f) => f.kind !== 'const')
  const consts = decl.fields.filter(
    (f): f is Extract<Field, { kind: 'const' }> => f.kind === 'const',
  )
  const supertypes = decl.parents.length > 0 ? ` : ${decl.parents.join(', ')}` : ''
  const head = kdoc(decl.doc, '')
  if (values.length === 0) {
    head.push(`data object ${decl.name}${supertypes} {`)
  } else {
    head.push(`data class ${decl.name}(`)
    for (const field of values) {
      // A scalar's or list's description, such as a unit or an order, is the property's; an enum's
      // or object's is its type's.
      if (field.kind === 'scalar' || field.kind === 'list') head.push(...kdoc(field.doc, '    '))
      head.push(
        `    ${override(field.name)}val ${identifier(field.name, decl.name)}: ${kotlinType(field)},`,
      )
    }
    head.push(`)${supertypes} {`)
  }
  const constants = consts.map(
    (field) =>
      `    ${override(field.name)}val ${identifier(field.name, decl.name)}: ${kotlinType(field)} get() = ${literal(field.value)}`,
  )
  const checked = values.flatMap((field) =>
    (field.kind === 'scalar' && needsCheck(field)) || field.kind === 'list' ? [field] : [],
  )
  const init =
    checked.length === 0
      ? []
      : [
          '    init {',
          ...checked.map((field) => {
            const name = identifier(field.name, decl.name)
            if (field.kind === 'list') {
              return `        checkItems(${name}, ${str(`/${field.name}`)}, maxItems = ${field.maxItems})`
            }
            if (field.kind !== 'scalar')
              return fail(decl.name, 'only scalars and lists are checked')
            const call = `${CHECK_FUNCTION[field.scalar]}(${name}, ${str(`/${field.name}`)}${checkArguments(field)})`
            return field.nullable ? `        if (${name} != null) ${call}` : `        ${call}`
          }),
          '    }',
        ]
  const toJson = [
    `    ${decl.parents.length > 0 ? 'override ' : ''}fun toJson(): JsonObject = buildJsonObject {`,
    ...decl.fields.map((field) => `        ${encodeStatement(field)}`),
    '    }',
  ]
  const keys = decl.fields.map((f) => str(f.name)).join(', ')
  const decode = [
    `fun fromJson(element: JsonElement, at: String = ""): ${decl.name} {`,
    '    val o = element.objectAt(at)',
    `    o.onlyKeys(at${keys === '' ? '' : `, ${keys}`})`,
    ...consts.map((f) => `    o.constant(at, ${str(f.name)}, ${jsonLiteral(f.value)})`),
  ]
  let fromJson: string[]
  if (values.length === 0) {
    // A data object has no companion; fromJson is its own member.
    decode.push(`    return ${decl.name}`, '}')
    fromJson = decode.map((l) => `    ${l}`)
  } else {
    decode.push(`    return ${decl.name}(`)
    for (const field of values) {
      decode.push(
        `        ${identifier(field.name, decl.name)} = ${decodeExpression(field, model)},`,
      )
    }
    decode.push('    )', '}')
    fromJson = ['    companion object {', ...decode.map((l) => `        ${l}`), '    }']
  }
  return [...head, ...body([constants, init, toJson, fromJson]), '}']
}

function emitUnion(model: Model, decl: UnionType): string[] {
  const inherited = model.inherited(decl.name)
  const declared = model.shared(decl).filter((f) => !inherited.has(f.name))
  const supertypes = decl.parents.length > 0 ? ` : ${decl.parents.join(', ')}` : ''
  const head = [...kdoc(decl.doc, ''), `sealed interface ${decl.name}${supertypes} {`]
  const properties = declared.map(
    (field) => `    val ${identifier(field.name, decl.name)}: ${kotlinType(field)}`,
  )
  const toJson = decl.parents.length === 0 ? ['    fun toJson(): JsonObject'] : []
  const discriminator = model.discriminator(decl)
  const keyOf = (values: readonly Literal[]) =>
    values.length === 1
      ? jsonLiteral(values[0] as Literal)
      : `listOf(${values.map(jsonLiteral).join(', ')})`
  const subject =
    discriminator.properties.length === 1
      ? `o[${str(discriminator.properties[0] as string)}]`
      : `listOf(${discriminator.properties.map((p) => `o[${str(p)}]`).join(', ')})`
  const fromJson = [
    '    companion object {',
    `        fun fromJson(element: JsonElement, at: String = ""): ${decl.name} {`,
    '            val o = element.objectAt(at)',
    `            return when (${subject}) {`,
    ...decl.variants.map((variant) => {
      const keys = (discriminator.branches.get(variant) ?? []).map(keyOf)
      return `                ${keys.join(', ')} -> ${variant}.fromJson(o, at)`
    }),
    '                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")',
    '            }',
    '        }',
    '    }',
  ]
  return [...head, ...body([properties, toJson, fromJson]), '}']
}

/**
 * A scalar definition as an object whose fromJson checks one value against it, as ajv would. A
 * maxLength is also a constant, for a host that shortens a value to fit (ErrorMessage).
 */
function emitAlias(model: Model, decl: AliasType): string[] {
  const { maxLength } = decl.field.checks
  const constants =
    maxLength === undefined
      ? []
      : [
          '    /** The most characters a value may have, counted as JSON Schema counts them. */',
          `    const val MAX_LENGTH = ${maxLength}`,
        ]
  const fromJson = [
    `    fun fromJson(element: JsonElement, at: String = ""): ${kotlinType(decl.field)} =`,
    `        ${readExpression(decl.field, model, 'element', 'at')}`,
  ]
  return [...kdoc(decl.doc, ''), `object ${decl.name} {`, ...body([constants, fromJson]), '}']
}

function enumEntry(value: string, where: string): string {
  const name = upperSnake(value)
  if (!/^[A-Z][A-Z0-9_]*$/.test(name))
    fail(where, `cannot name an enum entry for ${JSON.stringify(value)}`)
  return name
}

function emitEnum(decl: EnumType): string[] {
  const names = decl.values.map((v) => enumEntry(v, decl.name))
  if (new Set(names).size !== names.length)
    fail(decl.name, 'two enum values map to one Kotlin name')
  return [
    ...kdoc(decl.doc, ''),
    `enum class ${decl.name}(val json: String) {`,
    ...decl.values.map((value, i) => `    ${names[i]}(${str(value)}),`),
    '    ;',
    '',
    '    companion object {',
    `        fun fromJson(element: JsonElement, at: String = ""): ${decl.name} {`,
    '            val value = element.string(at)',
    '            return entries.firstOrNull { it.json == value }',
    '                ?: throw ContractViolation(at, "must be equal to one of the allowed values")',
    '        }',
    '    }',
    '}',
  ]
}

const HEADER = `// Generated from packages/bridge/contracts/glass.schema.json by \`pnpm --filter @studio/bridge gen:kotlin\`.
// Do not edit by hand: packages/bridge's tests fail when this file is out of date.
package ${PACKAGE}

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/**
 * A message, or a value in one, that glass.schema.json does not allow. [path] is a JSON Pointer to
 * the value, empty for the whole message.
 */
class ContractViolation(val path: String, val reason: String) :
    IllegalArgumentException((if (path.isEmpty()) "the message" else path) + " " + reason)`

// Shared by every type above. Values are read as JSON.parse reads them (numbers become doubles), so
// a value passes here exactly when it passes the schema in ajv, the TypeScript side's validator,
// with one exception: an integer must also fit in 32 bits (Kotlin Int), which the schema does not
// require (device/glass-host/README.md, choice 6).
const HELPERS = `private val JSON_NUMBER = Regex("-?(?:0|[1-9][0-9]*)(?:\\\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?")

private fun JsonElement.objectAt(at: String): JsonObject =
    this as? JsonObject ?: throw ContractViolation(at, "must be object")

private fun JsonObject.field(at: String, key: String): JsonElement =
    this[key] ?: throw ContractViolation(at, "must have required property '$key'")

private fun JsonObject.onlyKeys(at: String, vararg allowed: String) {
    for (key in keys) {
        if (key !in allowed) throw ContractViolation(at, "must NOT have additional property '$key'")
    }
}

private fun JsonObject.constant(at: String, key: String, expected: JsonPrimitive) {
    val actual = field(at, key)
    val same = when {
        actual !is JsonPrimitive || actual is JsonNull -> false
        expected.isString || actual.isString ->
            actual.isString == expected.isString && actual.content == expected.content
        expected.content == "true" || expected.content == "false" -> actual.content == expected.content
        else -> JSON_NUMBER.matches(actual.content) && actual.content.toDouble() == expected.content.toDouble()
    }
    if (!same) throw ContractViolation("$at/$key", "must be equal to constant")
}

private fun JsonElement.string(at: String): String {
    if (this is JsonPrimitive && isString) return content
    throw ContractViolation(at, "must be string")
}

private fun JsonElement.stringOrNull(at: String): String? = if (this is JsonNull) null else string(at)

private fun JsonElement.number(at: String): Double {
    if (this is JsonPrimitive && this !is JsonNull && !isString && JSON_NUMBER.matches(content)) {
        val value = content.toDouble()
        if (!value.isInfinite()) return value
    }
    throw ContractViolation(at, "must be number")
}

private fun JsonElement.numberOrNull(at: String): Double? = if (this is JsonNull) null else number(at)

private fun JsonElement.integer(at: String): Int {
    val value = try {
        number(at)
    } catch (e: ContractViolation) {
        throw ContractViolation(at, "must be integer")
    }
    if (value != Math.floor(value)) throw ContractViolation(at, "must be integer")
    if (value < Int.MIN_VALUE || value > Int.MAX_VALUE) {
        throw ContractViolation(at, "must be an integer of at most 32 bits")
    }
    return value.toInt()
}

private fun JsonElement.integerOrNull(at: String): Int? = if (this is JsonNull) null else integer(at)

private fun JsonElement.boolean(at: String): Boolean {
    if (this is JsonPrimitive && this !is JsonNull && !isString) {
        if (content == "true") return true
        if (content == "false") return false
    }
    throw ContractViolation(at, "must be boolean")
}

private fun JsonElement.booleanOrNull(at: String): Boolean? = if (this is JsonNull) null else boolean(at)

/** An array of at most [maxItems] items, each read by [read] with its own path. */
private fun <T> JsonElement.listAt(at: String, maxItems: Int, read: (JsonElement, String) -> T): List<T> {
    val array = this as? JsonArray ?: throw ContractViolation(at, "must be array")
    checkItems(array, at, maxItems)
    return array.mapIndexed { index, item -> read(item, "$at/$index") }
}

private fun checkItems(value: List<*>, at: String, maxItems: Int) {
    if (value.size > maxItems) throw ContractViolation(at, "must NOT have more than $maxItems items")
}

/** Lengths count code points, as JSON Schema does. */
private fun checkString(
    value: String,
    at: String,
    minLength: Int = 0,
    maxLength: Int = Int.MAX_VALUE,
    pattern: Regex? = null,
): String {
    val length = value.codePointCount(0, value.length)
    if (length < minLength) throw ContractViolation(at, "must NOT have fewer than $minLength characters")
    if (length > maxLength) throw ContractViolation(at, "must NOT have more than $maxLength characters")
    if (pattern != null && !pattern.matches(value)) {
        throw ContractViolation(at, "must match pattern \\"\${pattern.pattern}\\"")
    }
    return value
}

private fun checkNumber(
    value: Double,
    at: String,
    minimum: Double = Double.NEGATIVE_INFINITY,
    maximum: Double = Double.POSITIVE_INFINITY,
    exclusiveMinimum: Double = Double.NEGATIVE_INFINITY,
): Double {
    if (value.isNaN() || value.isInfinite()) throw ContractViolation(at, "must be a finite number")
    if (value < minimum) throw ContractViolation(at, "must be >= $minimum")
    if (value > maximum) throw ContractViolation(at, "must be <= $maximum")
    if (value <= exclusiveMinimum) throw ContractViolation(at, "must be > $exclusiveMinimum")
    return value
}

private fun checkInteger(
    value: Int,
    at: String,
    minimum: Int = Int.MIN_VALUE,
    maximum: Int = Int.MAX_VALUE,
): Int {
    if (value < minimum) throw ContractViolation(at, "must be >= $minimum")
    if (value > maximum) throw ContractViolation(at, "must be <= $maximum")
    return value
}`

/** The Kotlin source for a schema; the schema defaults to contracts/glass.schema.json. */
export function generateKotlin(
  schema: unknown = JSON.parse(readFileSync(SCHEMA_FILE, 'utf8')),
): string {
  const model = new Model(schema as Json)
  const sections: string[][] = [[HEADER]]
  if (model.patterns.size > 0) {
    sections.push(
      [...model.patterns].map(([source, name]) => `private val ${name} = Regex(${str(source)})`),
    )
  }
  for (const name of model.order) {
    const decl = model.get(name)
    if (decl.kind === 'object') sections.push(emitObject(model, decl))
    else if (decl.kind === 'union') sections.push(emitUnion(model, decl))
    else if (decl.kind === 'alias') sections.push(emitAlias(model, decl))
    else sections.push(emitEnum(decl))
  }
  sections.push([HELPERS])
  return `${sections.map((lines) => lines.join('\n')).join('\n\n')}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(KOTLIN_OUTPUT, generateKotlin())
  console.log('wrote device/glass-host/core/src/main/kotlin/studio/glasshost/contract/Glass.kt')
}
