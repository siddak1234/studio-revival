import '@studio/ui/fonts.css'
import { apps } from 'virtual:app-registry'
import { CapabilityClient, connectWebSocket } from '@studio/bridge'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Shell from './Shell.tsx'

/**
 * The host gives its Capability API address as ?bridge=ws://.../ui: the preview harness on the
 * Mac, glass-host on the mirror (decision 12). Without it the shell renders but gets no input.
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
  connectWebSocket(bridge)
    .then((transport) => CapabilityClient.connect(transport, 'home'))
    .then(render, (error: unknown) => console.error('No Capability API host:', error))
}
