/**
 * The largest message each contract allows, in bytes of UTF-8 (glass.schema.json's description).
 * Written compactly, with every string at its longest and every character escaped (a character
 * outside the Basic Multilingual Plane as two \u escapes), the largest message the schema's string
 * limits allow is about 788,700 bytes on /ui (a storage.set request) and 3,354 bytes on /remote (a
 * hello with a 256-character token). JSON's whitespace is unbounded, so the contract caps the bytes
 * themselves. A host closes a socket that sends more, with 1009.
 */
export const MESSAGE_LIMITS = {
  ui: 1_048_576,
  remote: 4_096,
} as const
