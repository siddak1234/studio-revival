import { color, Icon, type IconName } from '@studio/ui'
import { type CSSProperties, useState } from 'react'
import { type LinkSent, linkForm } from './calendar-link.ts'
import type { SetSetting } from './start.ts'

/**
 * What the remote's "Studio Mirror" button opens: an iOS sheet with the two things that can only
 * come in from the phone (owner's decisions, 2026-12-08): photos to keep on the mirror, and the
 * private link of a calendar. Drawn at the phone's own size, in iOS's dark grouped style.
 */
const style = {
  dim: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)' },
  sheet: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    background: '#1c1c1e',
    borderRadius: '34px 34px 0 0',
    padding: '8px 16px 34px',
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
    background: 'rgba(255,255,255,.3)',
    margin: '0 auto 8px',
  },
  header: { position: 'relative', height: 44, display: 'grid', placeItems: 'center' },
  title: { fontSize: 17, fontWeight: 600, margin: 0 },
  close: {
    position: 'absolute',
    right: 0,
    top: 7,
    width: 30,
    height: 30,
    borderRadius: '50%',
    border: 'none',
    padding: 0,
    background: color.tertiaryFill,
    color: color.secondaryLabel,
    display: 'grid',
    placeItems: 'center',
  },
  section: {
    fontSize: 13,
    color: color.secondaryLabel,
    margin: '22px 16px 7px',
    letterSpacing: '0.02em',
  },
  group: { background: '#2c2c2e', borderRadius: 14, overflow: 'hidden' },
  row: {
    width: '100%',
    height: 52,
    border: 'none',
    padding: '0 16px',
    background: 'none',
    color: color.label,
    font: 'inherit',
    fontSize: 17,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  footer: { fontSize: 13, lineHeight: '18px', color: color.secondaryLabel, margin: '8px 16px 0' },
  /**
   * iOS's hairline between two rows of a group, inset from its leading edge: a border, which the
   * browser draws at least a device pixel wide wherever it falls, where a box half a pixel high
   * can round away.
   */
  divider: { marginLeft: 16, borderTop: `0.5px solid ${color.separator}` },
  field: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    border: 'none',
    padding: 0,
    background: 'none',
    color: color.label,
    font: 'inherit',
    fontSize: 17,
    outline: 'none',
  },
} satisfies Record<string, CSSProperties>

function SheetRow({ icon, label }: { icon: IconName; label: string }) {
  return (
    <button type="button" style={style.row}>
      <Icon name={icon} size={24} style={{ color: color.blue }} />
      <span style={{ flex: 1, textAlign: 'left' }}>{label}</span>
      <Icon name="chevronRight" size={17} style={{ color: color.tertiaryLabel }} />
    </button>
  )
}

/**
 * The calendar link: pasted into its field and sent to the mirror with Save, or taken off the
 * mirror with Remove. The field empties once its link is sent, so the private address does not
 * stay on the phone's screen.
 */
function CalendarLink({ connected, setSetting }: { connected: boolean; setSetting: SetSetting }) {
  const [text, setText] = useState('')
  const [sent, setSent] = useState<LinkSent>(null)
  const form = linkForm(text, connected, sent)
  const send = (link: string | null) => {
    setSetting('calendarLink', link)
    setText('')
    setSent(link === null ? 'removal' : 'link')
  }
  const action = (enabled: boolean, tint: string): CSSProperties => ({
    ...style.row,
    color: enabled ? tint : color.tertiaryLabel,
  })
  return (
    <>
      <div style={style.group}>
        <div style={style.row}>
          <Icon name="link" size={24} style={{ color: color.blue }} />
          <input
            aria-label="Calendar link"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="Paste your calendar link"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setSent(null)
            }}
            style={style.field}
          />
        </div>
        <div style={style.divider} />
        <button
          type="button"
          disabled={!form.canSave}
          style={action(form.canSave, color.blue)}
          onClick={() => send(form.link)}
        >
          Save Link
        </button>
        <div style={style.divider} />
        <button
          type="button"
          disabled={!form.canRemove}
          style={action(form.canRemove, color.red)}
          onClick={() => send(null)}
        >
          Remove Link
        </button>
      </div>
      {form.status === null ? null : <p style={style.footer}>{form.status}</p>}
    </>
  )
}

export function Sheet({
  onClose,
  connected = false,
  setSetting = () => undefined,
}: {
  onClose: () => void
  /** Whether the mirror has welcomed the remote: only then can the calendar link be sent. */
  connected?: boolean
  setSetting?: SetSetting
}) {
  return (
    <>
      <div style={style.dim} />
      <section aria-label="Studio Mirror" style={style.sheet}>
        <div style={style.grabber} />
        <div style={style.header}>
          <h2 style={style.title}>Studio Mirror</h2>
          <button type="button" aria-label="Close" style={style.close} onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>
        <div style={style.section}>PHOTOS</div>
        <div style={style.group}>
          <SheetRow icon="upload" label="Upload Photos" />
        </div>
        <div style={style.section}>CALENDAR</div>
        <CalendarLink connected={connected} setSetting={setSetting} />
        <p style={style.footer}>
          Photos stay on the mirror. The calendar link is your calendar's private address, from
          Google Calendar or iCloud.
        </p>
      </section>
    </>
  )
}
