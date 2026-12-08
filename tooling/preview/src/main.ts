import { ControlClient, connectWebSocket, type Input } from '@studio/bridge'
import { DEV_PAIRING_TOKEN, HOME_PORT } from '../shared.ts'
import { keyInputs, remoteButtons } from './remote-keys.ts'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = element<HTMLDivElement>('stage')
const glass = element<HTMLIFrameElement>('glass')
const status = element<HTMLSpanElement>('status')
const scaleLabel = element<HTMLSpanElement>('scale')
const buttons = element<HTMLDivElement>('buttons')

// The home view, at the panel's native 1080x1920, talking to this server's mock host.
const bridge = `ws://${location.host}/ui`
glass.src = `${location.protocol}//${location.hostname}:${HOME_PORT}/?bridge=${encodeURIComponent(bridge)}`

function fit() {
  const scale = Math.min(stage.clientWidth / 1080, stage.clientHeight / 1920)
  glass.style.transform = `translateX(-50%) scale(${scale})`
  scaleLabel.textContent = `${Math.round(scale * 100)}% of 1080x1920`
}
new ResizeObserver(fit).observe(stage)

let remote: ControlClient | null = null
connectWebSocket(`ws://${location.host}/remote`)
  .then((transport) => ControlClient.connect(transport, DEV_PAIRING_TOKEN))
  .then(
    (client) => {
      remote = client
      status.textContent = 'Connected'
      status.dataset.connected = 'true'
    },
    (error: unknown) => {
      status.textContent = 'Not connected'
      console.error(error)
    },
  )

const send = (input: Input) => remote?.send(input)

for (const { label, key, input } of remoteButtons) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.title = `Key: ${key}`
  button.addEventListener('click', () => send(input))
  buttons.append(button)
}

document.addEventListener('keydown', (event) => {
  const input = keyInputs[event.key]
  if (!input || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  send(input)
})
