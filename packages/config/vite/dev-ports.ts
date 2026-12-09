/**
 * The dev servers' ports, in one place (plan p. 9: a value that appears twice moves into a
 * package). The preview harness frames the home view from the other port.
 */
export const devPorts = {
  /** apps/home: the home view. */
  home: 5173,
  /** tooling/preview: the harness and the mock host. */
  preview: 5174,
  /** remote: the phone remote's dev server, which the mock host's pairing link opens. */
  remote: 5175,
  /**
   * device/glass-host: its core run on this Mac as a dev host, in place of the mock host
   * (`:core:runDevHost`), serving the Capability API at /ui on 127.0.0.1.
   */
  glassHostUi: 5176,
  /** The same dev host's Control protocol, at /remote on 127.0.0.1. */
  glassHostRemote: 5177,
} as const
