import {
  ControlClient,
  ControlDeniedError,
  connectWebSocket,
  type Input,
  keepConnected,
} from '@studio/bridge'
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

// Pairs with the mock host, and again whenever the connection ends; a refused hello stops it.
keepConnected({
  connect: async () =>
    ControlClient.connect(
      await connectWebSocket(`ws://${location.host}/remote`),
      DEV_PAIRING_TOKEN,
    ),
  connected: (client) => {
    remote = client
    showStatus('Connected', true)
  },
  disconnected: (error, report) => {
    remote = null
    if (error instanceof ControlDeniedError) showStatus(`Refused: ${error.reason}`, false)
    else showStatus('Not connected', false)
    if (error !== null && report) console.error('No mock host:', error)
  },
  isFinal: (error) => error instanceof ControlDeniedError,
})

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
