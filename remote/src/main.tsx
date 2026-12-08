import '@studio/ui/fonts.css'
import type { Input } from '@studio/bridge'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { readLink } from './link.ts'
import { pair } from './pair.ts'
import Remote from './Remote.tsx'

const container = document.getElementById('root')
if (!container) throw new Error('index.html has no #root element')
const root = createRoot(container)

function render(connected: boolean, send: (input: Input) => void) {
  root.render(
    <StrictMode>
      <Remote connected={connected} send={send} />
    </StrictMode>,
  )
}

// "Not connected" until the mirror welcomes the remote; input goes nowhere until then.
render(false, () => undefined)
const link = readLink(location.search)
if (link) {
  pair(link).then(
    (client) => render(true, (input) => client.send(input)),
    (error: unknown) => console.error('Not connected to the mirror:', error),
  )
} else {
  console.error(
    "Not connected: the remote's address needs ?mirror=<the mirror's /remote WebSocket URL>&token=<pairing token>",
  )
}
