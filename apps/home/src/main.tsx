import '@studio/ui/fonts.css'
import { apps } from 'virtual:app-registry'
import { CapabilityClient, CapabilityDeniedError, connectWebSocket } from '@studio/bridge'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Shell from './Shell.tsx'

/**
 * The host gives the page its Capability API address as ?bridge=ws://<host>:<port>/ui: the
 * preview harness on the Mac now, glass-host on the mirror in Phase 2. Decision 12 fixes the /ui
 * path on 127.0.0.1; passing the address this way is a Phase 0 choice (glass.schema.json).
 * Without it the shell renders but gets no input.
 */
const bridge = new URLSearchParams(location.search).get('bridge')

/** How long the shell waits before it tries the host again. */
const RETRY_MS = 1000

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

let reported = false

/** Joins the host as the shell, and again whenever the connection ends. */
function connect(address: string) {
  connectWebSocket(address)
    .then((transport) => CapabilityClient.connect(transport, 'home'))
    .then(
      (client) => {
        reported = false
        render(client)
        client.onClose(() => {
          render(null)
          setTimeout(() => connect(address), RETRY_MS)
        })
      },
      (error: unknown) => {
        // A host that refuses the hello will refuse it again: stop.
        if (error instanceof CapabilityDeniedError) return console.error(error)
        // One report per outage; the retries stay quiet.
        if (!reported) console.error('No Capability API host:', error)
        reported = true
        setTimeout(() => connect(address), RETRY_MS)
      },
    )
}

render(null)
if (bridge) connect(bridge)
