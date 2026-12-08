/**
 * The largest message each contract allows, in bytes of UTF-8 (glass.schema.json's description).
 * Written compactly, with every string at its longest and every character escaped (a character
 * outside the Basic Multilingual Plane as two \u escapes), the largest message the schema's string
 * limits allow is about 788,700 bytes on /ui (a storage.set request) and 98,993 bytes on /remote (a
 * piece of a photo the phone sends, ControlPhotoPut, with 16,384 characters of base64). JSON's
 * whitespace is unbounded, so the contract caps the bytes themselves. A host closes a socket that
 * sends more, with 1009. The limits are on what a host reads: what it sends is bounded by the
 * schema's string limits alone (a photo and a calendar feed are the longest).
 */
export const MESSAGE_LIMITS = {
  ui: 1_048_576,
  remote: 131_072,
} as const

/**
 * The longest calendar feed a host takes, in characters (glass.schema.json, CalendarFeed). Hosts
 * refuse a longer feed as unavailable rather than hold it.
 */
export const CALENDAR_FEED_LIMIT = 4_194_304
