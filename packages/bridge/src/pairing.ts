/**
 * The link a mirror's QR code carries (glass.schema.json, PairingStatus.link; decision 13): the
 * remote's `page`, with the mirror's /remote address and the pairing token in its query, which the
 * remote reads (remote/src/link.ts). glass-host writes the same link (Pairing.kt), and the mock
 * host gives the preview's.
 */
export function pairingLink(page: string, mirror: string, token: string): string {
  const url = new URL(page)
  url.search = new URLSearchParams({ mirror, token }).toString()
  return url.toString()
}
