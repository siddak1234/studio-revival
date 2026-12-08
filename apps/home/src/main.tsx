import '@studio/ui/fonts.css'
import { apps } from 'virtual:app-registry'
import {
  CapabilityClient,
  CapabilityDeniedError,
  connectWebSocket,
  keepConnected,
} from '@studio/bridge'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Shell from './Shell.tsx'

/**
 * The host gives the page its Capability API address in ?bridge=: ws://127.0.0.1:<port>/ui from
 * glass-host on the mirror in Phase 2, and the preview harness's own address on the Mac.
 * Decision 12 fixes the /ui path on 127.0.0.1; passing the address this way is a Phase 0 choice
 * (glass.schema.json). Without it the shell renders but gets no input.
 */
const bridge = new URLSearchParams(location.search).get('bridge')

const container = document.getElementById('root')
if (!container) throw new Error('index.html has no #root element')
const root = createRoot(container)

function render(client: CapabilityClient | null) {
  root.render(
    <StrictMode>
      <Shell apps={apps} onInput={client ? (listener) => client.onControl(listener) : undefined} />
    </StrictMode>,
  )
}

render(null)
if (bridge) {
  // Joins the host as the shell, and again whenever the connection ends; a refused hello stops it.
  keepConnected({
    connect: async () => CapabilityClient.connect(await connectWebSocket(bridge), 'home'),
    connected: render,
    disconnected: (error, report) => {
      render(null)
      if (error !== null && report) console.error('No Capability API host:', error)
    },
    isFinal: (error) => error instanceof CapabilityDeniedError,
  })
}
