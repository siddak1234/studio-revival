/**
 * Helpers for tests that compare a screen's static markup with its design board (CLAUDE.md:
 * "Compare against them; do not restyle from memory"). Shared, not copied, by the apps' and the
 * remote's tests (plan p. 9: "No copy-paste between apps").
 */

/** An inline style as a map, so two styles compare whatever their order. */
export function parseStyle(css: string): Record<string, string> {
  const style: Record<string, string> = {}
  for (const declaration of css.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon > 0) style[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim()
  }
  return style
}

export const unescapeHtml = (text: string) =>
  text
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')

export interface Line {
  /** An element's tag, role and aria-label, or a text run, indented two spaces per level. */
  outline: string
  /** An element's inline style. */
  style?: Record<string, string>
}

/** Static markup as an outline, one line per element or text run. SVG contents are left out. */
export function outline(html: string): Line[] {
  const lines: Line[] = []
  let depth = 0
  let insideSvg = 0
  for (const [, closing, tag, attributes = '', text] of html.matchAll(
    /<\/(\w+)>|<(\w+)([^>]*?)\/?>|([^<]+)/g,
  )) {
    const indent = '  '.repeat(depth)
    if (closing !== undefined) {
      depth--
      if (closing === 'svg') insideSvg--
    } else if (tag !== undefined) {
      if (insideSvg === 0) {
        const role = /role="([^"]*)"/.exec(attributes)?.[1]
        const label = /aria-label="([^"]*)"/.exec(attributes)?.[1]
        const style = /style="([^"]*)"/.exec(attributes)?.[1]
        lines.push({
          outline: `${indent}${tag}${role === undefined ? '' : `[${role}]`}${label === undefined ? '' : ` "${unescapeHtml(label)}"`}`,
          ...(style === undefined ? {} : { style: parseStyle(unescapeHtml(style)) }),
        })
      }
      if (tag === 'svg') insideSvg++
      depth++
    } else if (text !== undefined && insideSvg === 0) {
      lines.push({ outline: `${indent}${unescapeHtml(text)}` })
    }
  }
  return lines
}
