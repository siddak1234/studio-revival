/**
 * The dev servers' ports, in one place (plan p. 9: a value that appears twice moves into a
 * package). The preview harness frames the home view from the other port.
 */
export const devPorts = {
  /** apps/home: the home view. */
  home: 5173,
  /** tooling/preview: the harness, the mock host and the mock services. */
  preview: 5174,
} as const
