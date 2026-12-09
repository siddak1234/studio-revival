import type { CSSProperties, ReactElement } from 'react'

/**
 * Our own icons for the Apple-style screens, drawn for this project on a 24-unit grid: Apple's SF
 * Symbols are licensed for Apple devices only. Each draws in `currentColor` unless it carries a
 * colour of its own (the weather icons, as iOS colours them).
 */
const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const sun = '#ffd60a'

const cloudPath = 'M7.5 18.5h9.2a3.8 3.8 0 0 0 .6-7.55A5.6 5.6 0 0 0 6.6 12.3a3.1 3.1 0 0 0 .9 6.2Z'

const icons = {
  sun: (
    <g>
      <circle cx="12" cy="12" r="4.2" fill={sun} />
      <g stroke={sun} strokeWidth="1.9" strokeLinecap="round">
        <path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.35 5.35l1.5 1.5M17.15 17.15l1.5 1.5M5.35 18.65l1.5-1.5M17.15 6.85l1.5-1.5" />
      </g>
    </g>
  ),
  cloudSun: (
    <g>
      <circle cx="15.2" cy="8.4" r="3.2" fill={sun} />
      <g stroke={sun} strokeWidth="1.6" strokeLinecap="round">
        <path d="M15.2 2.6v1.3M20.9 8.4h-1.3M19.25 4.35l-.9.9M11.15 4.35l.9.9" />
      </g>
      <path d={cloudPath} fill="#fff" transform="translate(-1.5 1)" />
    </g>
  ),
  cloud: <path d={cloudPath} fill="#fff" transform="translate(0 -1)" />,
  moon: <path d="M15.6 3.6a8.6 8.6 0 1 0 4.8 13.3A7 7 0 0 1 15.6 3.6Z" fill="#fff" />,
  cloudMoon: (
    <g>
      <path d="M15.4 2.8a5 5 0 1 0 5.6 6.9 4.1 4.1 0 0 1-5.6-6.9Z" fill="#fff" opacity=".85" />
      <path d={cloudPath} fill="#fff" transform="translate(-1.5 1)" />
    </g>
  ),
  snow: (
    <g>
      <path d={cloudPath} fill="#fff" transform="translate(0 -4)" />
      <g fill="#fff">
        <circle cx="8.2" cy="18.4" r="1.15" />
        <circle cx="12" cy="20.2" r="1.15" />
        <circle cx="15.8" cy="18.4" r="1.15" />
      </g>
    </g>
  ),
  rain: (
    <g>
      <path d={cloudPath} fill="#fff" transform="translate(0 -4)" />
      <path d="M8.6 17.4l-1 2.6M12.6 17.4l-1 2.6M16.6 17.4l-1 2.6" {...line} stroke="#64d2ff" />
    </g>
  ),
  drop: (
    <path
      d="M12 3.5c3 3.9 5.2 7.1 5.2 9.9a5.2 5.2 0 0 1-10.4 0c0-2.8 2.2-6 5.2-9.9Z"
      fill="currentColor"
    />
  ),
  wind: (
    <path
      d="M3.5 9h11a2.6 2.6 0 1 0-2.6-2.6M3.5 13.5h15a2.6 2.6 0 1 1-2.6 2.6M3.5 18h7"
      {...line}
    />
  ),
  location: <path d="M20 4.2 4.6 10.6l7 1.8 1.8 7Z" fill="currentColor" />,
  play: (
    <path
      d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7Z"
      fill="currentColor"
    />
  ),
  pause: (
    <g fill="currentColor">
      <rect x="6.5" y="5" width="3.6" height="14" rx="1.2" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1.2" />
    </g>
  ),
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...line} />,
  plus: <path d="M12 5v14M5 12h14" {...line} />,
  chevronLeft: <path d="M14.8 5.5 8.3 12l6.5 6.5" {...line} strokeWidth={2.4} />,
  chevronRight: <path d="M9.2 5.5 15.7 12l-6.5 6.5" {...line} />,
  search: (
    <g {...line}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l4.8 4.8" />
    </g>
  ),
  clock: (
    <g {...line}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.2V12l3.2 2" />
    </g>
  ),
  timer: (
    <g {...line}>
      <circle cx="12" cy="13" r="7.6" />
      <path d="M12 13V9.2M10 2.8h4M18.4 6.3l1.2-1.2" />
    </g>
  ),
  month: (
    <g {...line}>
      <rect x="3.8" y="5" width="16.4" height="15" rx="3" />
      <path d="M3.8 9.8h16.4M8.2 3.2v3.4M15.8 3.2v3.4" />
      <path d="M8 13.4h.01M12 13.4h.01M16 13.4h.01M8 16.8h.01M12 16.8h.01" strokeWidth={2.6} />
    </g>
  ),
  day: (
    <g {...line}>
      <path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11" />
      <path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth={2.8} />
    </g>
  ),
  photo: (
    <g {...line}>
      <rect x="3.5" y="5" width="17" height="14" rx="3" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M20.5 15.5l-4.6-4.6-8.4 8.1" />
    </g>
  ),
  camera: (
    <g {...line}>
      <path d="M4.5 8.2h3l1.6-2.4h5.8l1.6 2.4h3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.7v-8a1.5 1.5 0 0 1 1.5-1.5Z" />
      <circle cx="12" cy="13.2" r="3.5" />
    </g>
  ),
  upload: (
    <g {...line}>
      <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" />
      <path d="M5 13.5v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
    </g>
  ),
  link: (
    <g {...line}>
      <path d="M10.2 13.8a3.6 3.6 0 0 0 5.1 0l3.1-3.1a3.6 3.6 0 0 0-5.1-5.1l-1 1" />
      <path d="M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-3.1 3.1a3.6 3.6 0 0 0 5.1 5.1l1-1" />
    </g>
  ),
  speaker: (
    <g>
      <path
        d="M4 9.4h3.1l4.3-3.5a.6.6 0 0 1 1 .46v11.28a.6.6 0 0 1-1 .46L7.1 14.6H4a1 1 0 0 1-1-1V10.4a1 1 0 0 1 1-1Z"
        fill="currentColor"
      />
      <path d="M15.4 9.3a3.8 3.8 0 0 1 0 5.4M18 6.8a7.4 7.4 0 0 1 0 10.4" {...line} />
    </g>
  ),
} satisfies Record<string, ReactElement>

export type IconName = keyof typeof icons

/** One icon, `size` pixels square. */
export function Icon({
  name,
  size,
  style,
}: {
  name: IconName
  size: number
  style?: CSSProperties
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={style}>
      {icons[name]}
    </svg>
  )
}
