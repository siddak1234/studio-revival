import { calendarFeedUrl } from '@studio/bridge'

/** What the remote last sent for the calendar link: a link, its removal, or nothing yet. */
export type LinkSent = 'link' | 'removal' | null

/**
 * The calendar link field: the link in its text, whether Save and Remove can be pressed, and what
 * the line under it says. A link must be one the mirror takes, by the hosts' own rule
 * (calendarFeedUrl). The mirror answers a setting with nothing, so the line says what was sent.
 */
export function linkForm(text: string, connected: boolean, sent: LinkSent) {
  const link = text.trim()
  const valid = calendarFeedUrl(link) !== null
  const status =
    link !== '' && !valid
      ? 'That is not a calendar link: it starts with https:// or webcal://.'
      : sent === 'link'
        ? "Sent to the mirror. Its Calendar shows this calendar's events now."
        : sent === 'removal'
          ? 'The mirror no longer has a calendar link.'
          : null
  return { link, canSave: connected && valid, canRemove: connected, status }
}
