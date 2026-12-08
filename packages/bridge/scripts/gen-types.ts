// Generates src/generated/glass.ts from contracts/glass.schema.json.
// Run with `pnpm gen`; a contract test fails if the committed file is out of date.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from 'json-schema-to-typescript'

export const OUTPUT = new URL('../src/generated/glass.ts', import.meta.url)

export async function generate(): Promise<string> {
  const schema = JSON.parse(
    readFileSync(new URL('../contracts/glass.schema.json', import.meta.url), 'utf8'),
  )
  return compile(schema, 'GlassContracts', {
    bannerComment:
      '/* Generated from contracts/glass.schema.json by `pnpm gen`. Do not edit by hand. */',
    unreachableDefinitions: true,
    additionalProperties: false,
    style: { singleQuote: true, semi: false, printWidth: 100 },
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(new URL('.', OUTPUT), { recursive: true })
  writeFileSync(OUTPUT, await generate())
  console.log('wrote src/generated/glass.ts')
}
