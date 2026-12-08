import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CALENDAR_FEED_LIMIT } from '../src/limits.ts'
import { calendarFeedUrl } from '../src/settings.ts'

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const table: { links: Array<[string, string | null]> } = read('./calendar-links.json')
const schema: { $defs: { CalendarFeed: { properties: { text: { maxLength: number } } } } } = read(
  '../contracts/glass.schema.json',
)

describe('calendarFeedUrl', () => {
  it.each(table.links)('reads %j as %j', (link, address) => {
    expect(calendarFeedUrl(link)).toBe(address)
  })
})

describe('CALENDAR_FEED_LIMIT', () => {
  it("is the contract's limit on a calendar feed", () => {
    expect(schema.$defs.CalendarFeed.properties.text.maxLength).toBe(CALENDAR_FEED_LIMIT)
  })
})
