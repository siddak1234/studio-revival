/** What a request target names (RFC 9112, 3.2): a path and its query. */
export interface RequestTarget {
  path: string
  query: URLSearchParams
}

/**
 * Reads a request target. In origin form (/ui?x=1, 3.2.1) the path is the target up to its query,
 * taken as written, so //x/ui is the path //x/ui and not host x and path /ui. In absolute form
 * (http://host/ui, 3.2.2) they are the URL's. Null for any other target.
 */
export function requestTarget(target: string | undefined): RequestTarget | null {
  if (target === undefined) return null
  if (target.startsWith('/')) {
    const at = target.indexOf('?')
    return at === -1
      ? { path: target, query: new URLSearchParams() }
      : { path: target.slice(0, at), query: new URLSearchParams(target.slice(at + 1)) }
  }
  try {
    const url = new URL(target)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return { path: url.pathname, query: url.searchParams }
  } catch {
    return null
  }
}
