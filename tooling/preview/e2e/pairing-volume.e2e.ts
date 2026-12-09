import { expect } from '@playwright/test'
import {
  CapabilityClient,
  ControlClient,
  connectWebSocket,
  type PairingStatus,
} from '@studio/bridge'
import { DEV_PAIRING_TOKEN } from '../shared.ts'
import { hostAddresses } from '../src/host.ts'
import { test } from './harness.ts'

test("the remote's volume buttons move the host's speaker, with the shell showing each step", async ({
  page,
  harness,
  host,
  baseURL,
}) => {
  await page.goto(harness)
  await expect(page.locator('#status')).toHaveText('Connected')
  const glass = page.frameLocator('#glass')
  await expect(glass.getByRole('main', { name: 'Home view' })).toBeVisible()
  // The dev remote is paired, so the shell shows no way to pair.
  await expect(glass.getByRole('dialog', { name: 'Connect your phone' })).toHaveCount(0)

  // From the host's half, as the dev remote's = and - keys press the board's volume buttons.
  await expect(async () => {
    await page.keyboard.press('=')
    await expect(glass.getByRole('status', { name: /^Volume / })).toBeVisible({ timeout: 300 })
  }).toPass({ timeout: 15_000 })
  await expect(glass.getByRole('status', { name: 'Volume 56%' })).toBeVisible()
  await page.keyboard.press('-')
  await page.keyboard.press('-')
  await expect(glass.getByRole('status', { name: 'Volume 44%' })).toBeVisible()

  // The host holds the level the shell set: read it as the shell, on a socket of its own.
  const ui = (host ?? hostAddresses('', new URL(baseURL ?? '').host)).ui
  const shell = await CapabilityClient.connect(await connectWebSocket(ui), 'home')
  try {
    await expect.poll(() => shell.speaker.getVolume()).toBe(7 / 16)
  } finally {
    shell.close()
  }
})

test('the host tells the shell how a phone pairs, and of each phone that pairs or leaves', async ({
  page,
  harness,
  host,
  baseURL,
}) => {
  await page.goto(harness)
  await expect(page.locator('#status')).toHaveText('Connected')
  const { ui, remote } = host ?? hostAddresses('', new URL(baseURL ?? '').host)
  const shell = await CapabilityClient.connect(await connectWebSocket(ui), 'home')
  const heard: PairingStatus[] = []
  shell.on('pairing', (status) => heard.push(status))
  try {
    const before = await shell.pairing.status()
    // The link opens the remote's dev server, paired with this host's /remote and the dev token.
    const link = new URL(before.link ?? '')
    expect(link.origin).toBe('http://localhost:5175')
    expect(link.searchParams.get('token')).toBe(DEV_PAIRING_TOKEN)
    expect(new URL(link.searchParams.get('mirror') ?? '').pathname).toBe('/remote')
    expect(before.phones).toBeGreaterThanOrEqual(1)

    const phone = await ControlClient.connect(await connectWebSocket(remote), DEV_PAIRING_TOKEN)
    await expect.poll(() => heard.at(-1)?.phones).toBe(before.phones + 1)
    phone.close()
    await expect.poll(() => heard.at(-1)?.phones).toBe(before.phones)
  } finally {
    shell.close()
  }
})
