import { jpegUrl } from '@studio/media'
import { useEffect, useState } from 'react'
import { Received, type ReceivedPhoto } from './Received.tsx'
import Remote from './Remote.tsx'
import type { Mirror } from './start.ts'

/**
 * The remote with the state it does not take from the connection: whether its "Studio Mirror"
 * sheet is open, and a photo the mirror has sent, until it is closed. Remote itself stays a pure
 * function of its props.
 */
export default function App({ mirror }: { mirror: Mirror }) {
  const [sheet, setSheet] = useState(false)
  const [received, setReceived] = useState<ReceivedPhoto | null>(null)
  useEffect(
    () => mirror.onPhoto((photo, jpeg) => setReceived({ photo, jpeg, url: jpegUrl(jpeg) })),
    [mirror],
  )
  return (
    <>
      <Remote
        connected={mirror.connected}
        send={mirror.send}
        sheet={sheet}
        onSheet={setSheet}
        setSetting={mirror.setSetting}
        sendPhoto={mirror.sendPhoto}
      />
      {received === null ? null : (
        <Received received={received} onClose={() => setReceived(null)} />
      )}
    </>
  )
}
