import { color, glass, Icon, pt } from '@studio/ui'

/**
 * The speaker's level, as visionOS shows it while the volume changes: a capsule of glass at the top
 * of the view, with the speaker and how full the level is. Drawn over everything, and never focused.
 */
export function VolumeHud({ level }: { level: number }) {
  return (
    <div
      role="status"
      aria-label={`Volume ${Math.round(level * 100)}%`}
      style={{
        ...glass.control,
        position: 'absolute',
        top: 64,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 440,
        height: pt(36),
        borderRadius: pt(18),
        boxSizing: 'border-box',
        padding: `0 ${pt(16)}px`,
        display: 'flex',
        alignItems: 'center',
        gap: pt(12),
        color: color.label,
      }}
    >
      <Icon name="speaker" size={pt(22)} />
      <div
        style={{
          flex: 1,
          height: pt(6),
          borderRadius: pt(3),
          background: color.tertiaryFill,
          overflow: 'hidden',
        }}
      >
        <div style={{ width: `${level * 100}%`, height: '100%', background: color.label }} />
      </div>
    </div>
  )
}
