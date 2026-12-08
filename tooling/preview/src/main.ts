import { ControlClient, ControlDeniedError, connectWebSocket, type Input } from '@studio/bridge'
import { devPorts } from '@studio/config/dev-ports'
import { screen } from '@studio/ui/tokens'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { inputForKey, remoteButtons } from './remote-keys.ts'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = element<HTMLDivElement>('stage')
const glass = element<HTMLIFrameElement>('glass')
const status = element<HTMLSpanElement>('status')
const scaleLabel = element<HTMLSpanElement>('scale')
const buttons = element<HTMLDivElement>('buttons')

/** How long the dev remote waits before it tries the mock host again. */
const RETRY_MS = 1000

// The home view, at the panel's native size, talking to this server's mock host.
const bridge = `ws://${location.host}/ui`
glass.style.width = `${screen.width}px`
glass.style.height = `${screen.height}px`
glass.src = `${location.protocol}//${location.hostname}:${devPorts.home}/?bridge=${encodeURIComponent(bridge)}`

function fit() {
  const scale = Math.min(stage.clientWidth / screen.width, stage.clientHeight / screen.height)
  glass.style.transform = `translateX(-50%) scale(${scale})`
  scaleLabel.textContent = `${Math.round(scale * 100)}% of ${screen.width}x${screen.height}`
}
new ResizeObserver(fit).observe(stage)

function showStatus(text: string, connected: boolean) {
  status.textContent = text
  status.dataset.connected = String(connected)
}

let remote: ControlClient | null = null
let reported = false

/** Pairs with the mock host, and again whenever the connection ends. */
function connectRemote() {
  connectWebSocket(`ws://${location.host}/remote`)
    .then((transport) => ControlClient.connect(transport, DEV_PAIRING_TOKEN))
    .then(
      (client) => {
        remote = client
        reported = false
        showStatus('Connected', true)
        client.onClose((reason) => {
          remote = null
          if (reason !== null) return showStatus(`Refused: ${reason}`, false)
          showStatus('Not connected', false)
          setTimeout(connectRemote, RETRY_MS)
        })
      },
      (error: unknown) => {
        if (error instanceof ControlDeniedError)
          return showStatus(`Refused: ${error.reason}`, false)
        showStatus('Not connected', false)
        // One report per outage; the retries stay quiet.
        if (!reported) console.error('No mock host:', error)
        reported = true
        setTimeout(connectRemote, RETRY_MS)
      },
    )
}
connectRemote()

const send = (input: Input) => remote?.send(input)

for (const { label, keyLabel, input } of remoteButtons) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.title = `Key: ${keyLabel}`
  button.addEventListener('click', () => send(input))
  buttons.append(button)
}

document.addEventListener('keydown', (event) => {
  const input = inputForKey(event.key)
  if (!input || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  send(input)
})
