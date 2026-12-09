import '@studio/ui/fonts.css'
import { apps } from 'virtual:app-registry'
import type { CapabilityClient } from '@studio/bridge'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { connectAs, connectShell } from './connect.ts'
import Shell from './Shell.tsx'

/**
 * The host gives the page its Capability API address in ?bridge=: ws://127.0.0.1:<port>/ui from
 * glass-host on the mirror in Phase 2, and the preview harness's own address on the Mac.
 * Decision 12 fixes the /ui path on 127.0.0.1; passing the address this way is a Phase 0 choice
 * (glass.schema.json). Without it the shell renders but gets no input.
 */
const bridge = new URLSearchParams(location.search).get('bridge')

/** An app to open at start, by id: `?open=closet` is how the Closet visual test opens Closet. */
const initialApp = new URLSearchParams(location.search).get('open')

const container = document.getElementById('root')
if (!container) throw new Error('index.html has no #root element')
const root = createRoot(container)

/** Joins the host as the open app, at the same address as the shell (Shell's connectApp). */
const connectApp = bridge
  ? (app: string, render: (client: CapabilityClient | null) => void) =>
      connectAs(app, { address: bridge, render })
  : undefined

function render(client: CapabilityClient | null) {
  root.render(
    <StrictMode>
      <Shell
        apps={apps}
        onInput={client ? (listener) => client.onControl(listener) : undefined}
        initialApp={initialApp}
        connectApp={connectApp}
        host={client}
      />
    </StrictMode>,
  )
}

render(null)
if (bridge) connectShell({ address: bridge, render })
