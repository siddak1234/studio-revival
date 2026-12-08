import { expect, test } from '@playwright/test'
import { openApp } from './glass.ts'

/**
 * The Apple-style apps (owner's decisions, 2026-12-08), each state at the panel's 1080x1920, against
 * baselines rendered from them: the screens show sample data until their data is wired. Each state
 * the phone remote reaches is reached through the remote's input, as on the glass.
 */
const screens = [
  { name: 'clock-time', app: 'clock', window: 'Clock' },
  {
    name: 'clock-timer',
    app: 'clock',
    window: 'Clock',
    steps: [{ input: 'down', after: (page) => page.getByText('Presets') }],
  },
  { name: 'weather', app: 'weather', window: 'Weather' },
  { name: 'calendar-month', app: 'calendar', window: 'Calendar' },
  {
    name: 'calendar-day',
    app: 'calendar',
    window: 'Calendar',
    steps: [{ input: 'down', after: (page) => page.getByText('Standup · 9 AM') }],
  },
  { name: 'photos-library', app: 'photos', window: 'Photos' },
  {
    name: 'photos-viewer',
    app: 'photos',
    window: 'Photos',
    steps: [
      {
        input: 'select',
        after: (page) => page.getByRole('button', { name: 'Back to the library' }),
      },
    ],
  },
  { name: 'camera', app: 'camera', window: 'Camera' },
] satisfies ReadonlyArray<{
  name: string
  app: string
  window: string
  steps?: Parameters<typeof openApp>[3]
}>

for (const screen of screens) {
  test(`${screen.name} matches its baseline`, async ({ page }) => {
    await openApp(page, screen.app, screen.window, screen.steps)
    await expect(page).toHaveScreenshot(`${screen.name}.png`)
  })
}
