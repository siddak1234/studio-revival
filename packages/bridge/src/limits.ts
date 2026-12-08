/**
 * The largest message each contract allows, in bytes of UTF-8 (glass.schema.json's description).
 * The largest message the schema's string limits allow, written compactly, is about 786,500 bytes
 * on /ui (a 65,536-character storage value whose every character JSON escapes as a surrogate pair)
 * and 3,354 bytes on /remote (a hello with a 256-character token); JSON's whitespace is unbounded,
 * so the contract caps the bytes themselves. A host closes a socket that sends more, with 1009.
 */
export const MESSAGE_LIMITS = {
  ui: 1_048_576,
  remote: 4_096,
} as const
