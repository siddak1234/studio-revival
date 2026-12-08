import type { Photo } from '@studio/bridge'
import { color, font } from '@studio/ui'
import { useState } from 'react'

/** A photo the mirror sent the phone (photos.send), to save to the phone's own Photos. */
export interface ReceivedPhoto {
  photo: Photo
  jpeg: Uint8Array
  url: string
}

/**
 * An iOS sheet over the remote with a photo the mirror sent. Save opens the phone's share sheet,
 * whose Save Image keeps it in Photos, where the browser can share files (iOS 15 and later); else
 * the photo can be kept by touching and holding it, as any image in Safari.
 */
export function Received({ received, onClose }: { received: ReceivedPhoto; onClose: () => void }) {
  const [failed, setFailed] = useState(false)
  // A copy on its own buffer, as a Blob takes no view of shared memory.
  const file = new File([new Uint8Array(received.jpeg)], `mirror-${received.photo.id}.jpg`, {
    type: 'image/jpeg',
  })
  const canShare =
    typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] }) === true
  const save = () =>
    navigator.share({ files: [file] }).catch((error: unknown) => {
      // The owner closing the share sheet is no failure.
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('The photo could not be shared:', error)
      setFailed(true)
    })
  return (
    <section
      aria-label="Photo from the mirror"
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
        // Drawn over the board, outside its frame: the board's own type, as the frame sets it.
        fontFamily: font.family,
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 16px 34px',
      }}
    >
      <div style={{ position: 'relative', height: 44, display: 'grid', placeItems: 'center' }}>
        <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>From the Mirror</h2>
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            right: 0,
            border: 'none',
            background: 'none',
            padding: 0,
            font: 'inherit',
            fontSize: 17,
            fontWeight: 600,
            color: color.blue,
          }}
        >
          Done
        </button>
      </div>
      <img
        src={received.url}
        alt="Sent from the mirror"
        style={{ flex: 1, minHeight: 0, width: '100%', objectFit: 'contain', margin: '12px 0' }}
      />
      {canShare ? (
        <button
          type="button"
          onClick={() => void save()}
          style={{
            height: 50,
            border: 'none',
            borderRadius: 14,
            background: color.blue,
            color: '#fff',
            font: 'inherit',
            fontSize: 17,
            fontWeight: 600,
          }}
        >
          Save Photo
        </button>
      ) : null}
      <p
        style={{
          fontSize: 13,
          lineHeight: '18px',
          color: color.secondaryLabel,
          textAlign: 'center',
        }}
      >
        {failed
          ? 'The photo could not be shared. Touch and hold it to save it.'
          : canShare
            ? 'Save Image in the share sheet keeps it in Photos.'
            : 'Touch and hold the photo to save it.'}
      </p>
    </section>
  )
}
