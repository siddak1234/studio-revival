import type { CapabilityClient, PairingStatus } from '@studio/bridge'
import { useEffect, useState } from 'react'

/**
 * How a phone pairs with the mirror (pairing.status), through the shell's own connection, followed
 * as the host tells of each change (the pairing event); null until the host answers, and while the
 * shell has no connection.
 */
export function usePairing(host: CapabilityClient | null): PairingStatus | null {
  // Kept with the connection it came from, so a reconnection starts from nothing.
  const [status, setStatus] = useState<{ host: CapabilityClient; status: PairingStatus } | null>(
    null,
  )
  useEffect(() => {
    if (host === null) return
    let live = true
    // Listening before asking: an event after the answer is newer, and one before it is not.
    const off = host.on('pairing', (next) => setStatus({ host, status: next }))
    host.pairing.status().then(
      (next) => {
        if (live) setStatus({ host, status: next })
      },
      (error: unknown) => console.error('The pairing status could not be read:', error),
    )
    return () => {
      live = false
      off()
    }
  }, [host])
  return status !== null && status.host === host ? status.status : null
}
