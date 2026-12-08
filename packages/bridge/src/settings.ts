/** An http, https or webcal address's scheme and host, up to its path, query or fragment. */
const FEED_ADDRESS = /^(https?|webcal):\/\/([^/?#]*)/i

/**
 * The address a host fetches for a calendar link the phone remote sets (glass.schema.json,
 * ControlSetting): an http or https address as it is, and a webcal address (iCloud's) read as
 * https; null for anything else. A link must be printable ASCII, as Google's and iCloud's are, so
 * the rule needs no URL parser and reads the same here as `calendarFeedUrl` in glass-host.
 */
export function calendarFeedUrl(link: string): string | null {
  if (!/^[!-~]+$/.test(link)) return null
  const address = FEED_ADDRESS.exec(link)
  if (address === null || address[2] === '') return null
  return address[1]?.toLowerCase() === 'webcal' ? `https://${link.slice('webcal://'.length)}` : link
}
