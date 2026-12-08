// The 13 icon glyphs and 3 rail glyphs, copied attribute for attribute from the SVG on the Studio
// Mirror design canvas's Home view board (Main.dc.html, read 2026-12-07). Update them from the
// board when it changes, never from memory. Original artwork from the owner's board; never replace
// it with Apple artwork (CLAUDE.md).
import type { CSSProperties, ReactElement } from 'react'

export interface BoardIcon {
  label: string
  /** CSS background of the 100px circle, as drawn on the board. */
  background: string
  /** Light tile: the board drops the glyph shadow on these. */
  light: boolean
  /** The glyph's <svg>, with `style` on it, as the board styles `.ic svg`. */
  glyph: (style?: CSSProperties) => ReactElement
}

export const boardIcons: readonly BoardIcon[] = [
  {
    label: 'Gallery',
    background: 'linear-gradient(180deg,#ffa24a,#f2711c)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={76} height={76} viewBox="0 0 24 24" aria-hidden="true">
        <g transform="translate(.5 .4)">
          <rect
            x="3"
            y="4"
            width="12.8"
            height="12.8"
            rx="3.1"
            fill="#fff"
            fillOpacity=".5"
            transform="rotate(-12 9.4 10.4)"
          />
          <rect x="7.6" y="7.6" width="13.6" height="12.8" rx="3.1" fill="#fff" />
          <circle cx="17.3" cy="11.4" r="1.45" fill="#f6842a" />
          <path
            d="M9.9 18.3l3.3-4.3 2 2.4 1.5-1.6 2.5 3.5Z"
            fill="#f6842a"
            stroke="#f6842a"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    ),
  },
  {
    label: 'Music',
    background: 'linear-gradient(180deg,#f36fc6,#d23c9f)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.5" y="8.5" width="2.6" height="7" rx="1.3" fill="#fff" fillOpacity=".55" />
        <rect x="6.6" y="5.5" width="2.6" height="13" rx="1.3" fill="#fff" fillOpacity="1" />
        <rect x="10.7" y="3" width="2.6" height="18" rx="1.3" fill="#fff" fillOpacity="1" />
        <rect x="14.8" y="7" width="2.6" height="10" rx="1.3" fill="#fff" fillOpacity="1" />
        <rect x="18.9" y="5" width="2.6" height="14" rx="1.3" fill="#fff" fillOpacity=".55" />
      </svg>
    ),
  },
  {
    label: 'Weather',
    background: 'linear-gradient(180deg,#5cbcff,#2a8ff0)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={74} height={74} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="11.2" y="1.8" width="1.6" height="2.4" rx=".8" fill="#fff" />
        <path
          d="M3 12.6A9 9 0 0 1 21 12.6A3 2.6 0 0 0 15 12.6A3 2.6 0 0 0 9 12.6A3 2.6 0 0 0 3 12.6Z"
          fill="#fff"
        />
        <path
          d="M12 9.8V18.6a2.3 2.3 0 0 1-4.6 0"
          fill="none"
          stroke="#fff"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: 'Widgets',
    background: 'linear-gradient(180deg,#ffdc5c,#f8bb12)',
    light: true,
    glyph: (style) => (
      <svg style={style} width={68} height={68} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.2" y="3.2" width="9.4" height="9.4" rx="2.5" fill="#4d3600" />
        <rect x="14.4" y="3.2" width="6.4" height="9.4" rx="2.5" fill="#4d3600" fillOpacity=".55" />
        <rect x="3.2" y="14.4" width="6.4" height="6.4" rx="2.3" fill="#4d3600" fillOpacity=".55" />
        <rect x="11.4" y="14.4" width="9.4" height="6.4" rx="2.5" fill="#4d3600" />
      </svg>
    ),
  },
  {
    label: 'Clock',
    background: 'linear-gradient(180deg,#fdf6e9,#ecdfc6)',
    light: true,
    glyph: (style) => (
      <svg style={style} width={86} height={86} viewBox="0 0 24 24" aria-hidden="true">
        <g fill="#232c45">
          <rect x="11.25" y="2.2" width="1.5" height="2.6" rx=".75" />
          <rect x="11.25" y="19.2" width="1.5" height="2.6" rx=".75" />
          <rect x="2.2" y="11.25" width="2.6" height="1.5" rx=".75" />
          <rect x="19.2" y="11.25" width="2.6" height="1.5" rx=".75" />
          <circle cx="12" cy="12" r="1.5" />
        </g>
        <path
          d="M8.2 9.8 12 12l5.5-3.2"
          fill="none"
          stroke="#232c45"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    label: 'Fitness',
    background: 'linear-gradient(180deg,#c1ec62,#8fce24)',
    light: true,
    glyph: (style) => (
      <svg style={style} width={78} height={78} viewBox="0 0 24 24" aria-hidden="true">
        <g transform="rotate(-35 12 12)" fill="#21400c">
          <rect x="6.5" y="10.9" width="11" height="2.2" rx="1.1" />
          <rect x="4.9" y="7.2" width="2.9" height="9.6" rx="1.3" />
          <rect x="16.2" y="7.2" width="2.9" height="9.6" rx="1.3" />
          <rect x="2.2" y="9" width="2.2" height="6" rx="1.1" fillOpacity=".6" />
          <rect x="19.6" y="9" width="2.2" height="6" rx="1.1" fillOpacity=".6" />
        </g>
      </svg>
    ),
  },
  {
    label: 'Closet',
    background: 'linear-gradient(180deg,#f58a6a,#df4f33)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={74} height={74} viewBox="0 0 24 24" aria-hidden="true">
        <g transform="translate(0 .5)">
          <path d="M6.5 9.5 12 8l5.5 1.5 2 9.5h-15Z" fill="#fff" fillOpacity=".3" />
          <path
            d="M12 4a2.1 2.1 0 0 0-2.1 2.1h1.6a.5.5 0 1 1 .9.3l-1.2 1.1V9L3.6 15.1a1.1 1.1 0 0 0 .7 2h15.4a1.1 1.1 0 0 0 .7-2L12.8 9V8.1l.8-.8A2.1 2.1 0 0 0 12 4Zm0 6.7 6 4.8H6Z"
            fill="#fff"
          />
        </g>
      </svg>
    ),
  },
  {
    label: 'Mindful',
    background: 'linear-gradient(180deg,#a981ff,#7a4de6)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <ellipse
          cx="11.5"
          cy="6.6"
          rx="3.7"
          ry="2.3"
          fill="#fff"
          fillOpacity=".7"
          transform="rotate(7 11.5 6.6)"
        />
        <ellipse
          cx="12.7"
          cy="11.7"
          rx="5.7"
          ry="2.7"
          fill="#fff"
          fillOpacity=".85"
          transform="rotate(-4 12.7 11.7)"
        />
        <ellipse cx="12" cy="17.7" rx="8" ry="3.3" fill="#fff" />
      </svg>
    ),
  },
  {
    label: 'Podcasts',
    background: 'linear-gradient(180deg,#ff7699,#e43f6e)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={70} height={70} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="8.8" y="2.4" width="6.4" height="11.2" rx="3.2" fill="#fff" />
        <path
          d="M5.8 10.6v.8a6.2 6.2 0 0 0 12.4 0v-.8M12 17.6v3M8.6 20.8h6.8"
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: 'Notes',
    background: 'linear-gradient(180deg,#3ecbbb,#0f9686)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 3h7.4L19 7.6V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="#fff" />
        <path d="M14.4 3v3.2a1.4 1.4 0 0 0 1.4 1.4H19Z" fill="#0c8576" fillOpacity=".45" />
        <g fill="#1aa595">
          <rect x="7.8" y="10.4" width="8.4" height="1.6" rx=".8" />
          <rect x="7.8" y="13.6" width="8.4" height="1.6" rx=".8" />
          <rect x="7.8" y="16.8" width="5.2" height="1.6" rx=".8" />
        </g>
      </svg>
    ),
  },
  {
    label: 'Calendar',
    background: 'linear-gradient(180deg,#7687ff,#4a57e0)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <g transform="translate(0 .4)">
          <rect x="7.2" y="2.6" width="1.9" height="4.4" rx=".95" fill="#fff" />
          <rect x="14.9" y="2.6" width="1.9" height="4.4" rx=".95" fill="#fff" />
          <path
            d="M3.4 8.2A3.2 3.2 0 0 1 6.6 5h10.8a3.2 3.2 0 0 1 3.2 3.2v1.4H3.4Z"
            fill="#fff"
            fillOpacity=".55"
          />
          <path
            d="M3.4 9.6h17.2v7.8a3.2 3.2 0 0 1-3.2 3.2H6.6a3.2 3.2 0 0 1-3.2-3.2Z"
            fill="#fff"
          />
          <g fill="#5563ea">
            <rect x="6.5" y="12" width="2.3" height="2.3" rx=".7" />
            <rect x="10.85" y="12" width="2.3" height="2.3" rx=".7" />
            <rect x="15.2" y="12" width="2.3" height="2.3" rx=".7" />
            <rect x="6.5" y="16" width="2.3" height="2.3" rx=".7" />
            <rect x="10.85" y="16" width="2.3" height="2.3" rx=".7" />
          </g>
        </g>
      </svg>
    ),
  },
  {
    label: 'Home',
    background: 'linear-gradient(180deg,#45cf73,#17984a)',
    light: false,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12.9 3.3a1.4 1.4 0 0 0-1.8 0L2.9 10.2a.9.9 0 0 0 .58 1.6H5v7.4A1.8 1.8 0 0 0 6.8 21h10.4a1.8 1.8 0 0 0 1.8-1.8v-7.4h1.52a.9.9 0 0 0 .58-1.6Z"
          fill="#fff"
        />
        <rect x="10.1" y="14" width="3.8" height="7" rx="1" fill="#24a955" />
      </svg>
    ),
  },
  {
    label: 'Tools',
    background: 'rgba(255,255,255,.2)',
    light: true,
    glyph: (style) => (
      <svg style={style} width={72} height={72} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="6.2" cy="6.2" r="2.3" fill="#f8852c" />
        <circle cx="12" cy="6.2" r="2.3" fill="#e24eb0" />
        <circle cx="17.8" cy="6.2" r="2.3" fill="#41a3f7" />
        <circle cx="6.2" cy="12" r="2.3" fill="#fbc93a" />
        <circle cx="12" cy="12" r="2.3" fill="#f3ead6" />
        <circle cx="17.8" cy="12" r="2.3" fill="#a6da42" />
        <circle cx="6.2" cy="17.8" r="2.3" fill="#9064f4" />
        <circle cx="12" cy="17.8" r="2.3" fill="#f25781" />
        <circle cx="17.8" cy="17.8" r="2.3" fill="#22ac9c" />
      </svg>
    ),
  },
]

export interface RailItem {
  label: 'Apps' | 'Store' | 'Settings'
  /** The glyph, drawn in `color`: the board's active or inactive glyph colour (tokens.ts). */
  glyph: (color: string) => ReactElement
}

export const railItems: readonly RailItem[] = [
  {
    label: 'Apps',
    glyph: (color) => (
      <svg width={24} height={24} viewBox="0 0 24 24" fill={color} aria-hidden="true">
        <rect x="3.6" y="3.6" width="7.2" height="7.2" rx="2.2" />
        <rect x="13.2" y="3.6" width="7.2" height="7.2" rx="2.2" />
        <rect x="3.6" y="13.2" width="7.2" height="7.2" rx="2.2" />
        <rect x="13.2" y="13.2" width="7.2" height="7.2" rx="2.2" />
      </svg>
    ),
  },
  {
    label: 'Store',
    glyph: (color) => (
      <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5.4 8.6h13.2l.9 10a1.9 1.9 0 0 1-1.9 2.1H6.4a1.9 1.9 0 0 1-1.9-2.1Z"
          fill={color}
        />
        <path
          d="M8.6 8.6V7.4a3.4 3.4 0 0 1 6.8 0v1.2"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: 'Settings',
    glyph: (color) => (
      <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeOpacity=".55"
        />
        <circle cx="15.5" cy="6.5" r="2.5" fill={color} />
        <circle cx="8.5" cy="12" r="2.5" fill={color} />
        <circle cx="13.5" cy="17.5" r="2.5" fill={color} />
      </svg>
    ),
  },
]
