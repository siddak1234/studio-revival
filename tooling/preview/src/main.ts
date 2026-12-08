import type { ControlClient, Input } from '@studio/bridge'
import { devPorts } from '@studio/config/dev-ports'
import { screen } from '@studio/ui/tokens'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { describeHost, hostAddresses } from './host.ts'
import { inputForKey, remoteButtons } from './remote-keys.ts'
import { linkRemote } from './remote-link.ts'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = element<HTMLDivElement>('stage')
const glass = element<HTMLIFrameElement>('glass')
const status = element<HTMLSpanElement>('status')
const scaleLabel = element<HTMLSpanElement>('scale')
const buttons = element<HTMLDivElement>('buttons')

// The host the glass and the dev remote join: this server's mock host, or the one ?ui= and ?remote= name.
const host = hostAddresses(location.search, location.host)
element<HTMLSpanElement>('host').textContent = describeHost(host, location.host)

// The home view, at the panel's native size, given the host's Capability API.
glass.style.width = `${screen.width}px`
glass.style.height = `${screen.height}px`
glass.src = `${location.protocol}//${location.hostname}:${devPorts.home}/?bridge=${encodeURIComponent(host.ui)}`

function fit() {
  const scale = Math.min(stage.clientWidth / screen.width, stage.clientHeight / screen.height)
  glass.style.transform = `translateX(-50%) scale(${scale})`
  scaleLabel.textContent = `${Math.round(scale * 100)}% of ${screen.width}x${screen.height}`
}
new ResizeObserver(fit).observe(stage)

let remote: ControlClient | null = null
linkRemote({
  url: host.remote,
  pairingToken: DEV_PAIRING_TOKEN,
  show: ({ text, connected }) => {
    status.textContent = text
    status.dataset.connected = String(connected)
  },
  use: (client) => {
    remote = client
  },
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
