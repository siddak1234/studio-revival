/** The two addresses of a host: its Capability API, which the glass joins, and its Control protocol. */
export interface HostAddresses {
  /** The WebSocket URL of the host's /ui. */
  ui: string
  /** The WebSocket URL of the host's /remote. */
  remote: string
}

/**
 * The host the harness points its glass and its dev remote at: its own mock host, on `server`,
 * the host and port the harness was loaded from, unless its query string names another with
 * `?ui=<the host's /ui>&remote=<the host's /remote>`, as for glass-host's core run on this Mac
 * (device/glass-host/README.md). Each is read on its own; one left out or empty is the mock host's.
 */
export function hostAddresses(search: string, server: string): HostAddresses {
  const query = new URLSearchParams(search)
  return {
    ui: query.get('ui') || `ws://${server}/ui`,
    remote: query.get('remote') || `ws://${server}/remote`,
  }
}

/** What the dev remote panel says of `host`: as before for the mock host, the addresses otherwise. */
export function describeHost(host: HostAddresses, server: string): string {
  const mock = hostAddresses('', server)
  return host.ui === mock.ui && host.remote === mock.remote
    ? 'Mock host: /ui and /remote.'
    : `Host: ${host.ui} and ${host.remote}.`
}
