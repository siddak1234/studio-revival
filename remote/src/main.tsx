import '@studio/ui/fonts.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { start } from './start.ts'

const container = document.getElementById('root')
if (!container) throw new Error('index.html has no #root element')
const root = createRoot(container)

// start.ts connects the remote and says what to draw; this file draws it in index.html's #root.
start(location.search, (connected, send, setSetting) => {
  root.render(
    <StrictMode>
      <App connected={connected} send={send} setSetting={setSetting} />
    </StrictMode>,
  )
})
