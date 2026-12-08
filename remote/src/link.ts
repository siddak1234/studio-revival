/**
 * What the remote needs to reach the mirror, read from its own address: what a QR code shown on the
 * mirror would carry (plan p. 18). Where the remote is served from and how pairing works are open
 * (decision 13, docs/plan/README.md), so the remote takes both from its query string for now.
 */
export interface Link {
  /** The WebSocket URL of glass-host's Control protocol endpoint, /remote on the LAN (decision 12). */
  mirror: string
  /** The pairing token from the QR code. Its format is set in Phase 3 (glass.schema.json, ControlHello). */
  token: string
}

/** ControlHello.pairingToken's bounds in glass.schema.json, in characters. */
const TOKEN_LENGTH = { min: 1, max: 256 }

/**
 * Reads `?mirror=<ws: or wss: URL>&token=<pairing token>` from the remote's query string. Returns
 * null when either is missing, the mirror's address is not a ws: or wss: URL, or the token is
 * outside the schema's bounds; the remote then shows "Not connected".
 */
export function readLink(search: string): Link | null {
  const query = new URLSearchParams(search)
  const mirror = query.get('mirror')
  const token = query.get('token')
  if (mirror === null || token === null) return null
  // JSON Schema counts a string's length in code points, not UTF-16 units.
  const length = Array.from(token).length
  if (length < TOKEN_LENGTH.min || length > TOKEN_LENGTH.max) return null
  let url: URL
  try {
    url = new URL(mirror)
  } catch {
    return null
  }
  if (url.protocol !== 'ws:' && url.protocol !== 'wss:') return null
  return { mirror: url.href, token }
}
