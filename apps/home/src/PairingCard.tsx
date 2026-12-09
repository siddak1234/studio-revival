import { appWindow, color, font, pt, type } from '@studio/ui'
import { encode } from 'uqr'

/** The QR code's quiet zone, in modules: the four the QR standard asks for. */
const QUIET_ZONE = 4

/** The code's side on the glass, in pixels. */
const CODE_SIDE = 440

/** The code's dark modules as one SVG path, a unit square each. */
export function qrPath(link: string): { size: number; path: string } {
  const { size, data } = encode(link, { ecc: 'M', border: QUIET_ZONE })
  let path = ''
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    })
  })
  return { size, path }
}

/**
 * What the mirror shows while no phone is paired (decision 13): the remote is the mirror's only
 * input, so the way to it is on the glass. The QR code carries `link` (PairingStatus.link), which
 * opens the remote, paired, in the phone's browser. Drawn as a visionOS alert over the board, which
 * it dims: its surface hides what is behind, so the code reads cleanly.
 */
export function PairingCard({ link }: { link: string }) {
  const { size, path } = qrPath(link)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0,0,0,.8)',
        display: 'grid',
        placeItems: 'center',
        color: color.label,
        fontFamily: font.family,
      }}
    >
      <section
        role="dialog"
        aria-label="Connect your phone"
        style={{
          width: 840,
          boxSizing: 'border-box',
          padding: `${pt(26)}px ${pt(24)}px`,
          borderRadius: appWindow.radius,
          background: 'rgba(44,44,46,.96)',
          boxShadow: `inset 0 0 0 2px ${appWindow.edge}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <h1 style={{ ...type.title2, fontWeight: font.weights.bold, margin: 0 }}>
          Connect Your Phone
        </h1>
        <p
          style={{ ...type.body, color: color.secondaryLabel, margin: `${pt(8)}px 0 ${pt(22)}px` }}
        >
          Scan this code with your phone’s camera to open the remote.
        </p>
        <svg
          role="img"
          aria-label="The remote’s QR code"
          width={CODE_SIDE}
          height={CODE_SIDE}
          viewBox={`0 0 ${size} ${size}`}
          shapeRendering="crispEdges"
          style={{ display: 'block', borderRadius: pt(14), background: '#fff' }}
        >
          <path d={path} fill="#000" />
        </svg>
        <p style={{ ...type.footnote, color: color.tertiaryLabel, margin: `${pt(18)}px 0 0` }}>
          Your phone needs to be on the same Wi-Fi network as the mirror.
        </p>
      </section>
    </div>
  )
}
