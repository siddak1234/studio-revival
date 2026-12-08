import { expect, type Locator, type Page, test } from '@playwright/test'
import { openApp, type StandIn, settled } from './glass.ts'

/**
 * The Apple-style apps (owner's decisions, 2026-12-08), each state at the panel's 1080x1920.
 * Every one shows live data, here from recorded answers, the sample calendar at a frozen time and
 * the sample photos, and Camera a still picture in place of the camera (glass.ts). Each state the
 * phone remote reaches is reached through the remote's input, as on the glass, and each screen
 * waits for its data.
 */
interface Screen {
  name: string
  app: string
  window: string
  /** What shows once the app's data is in. */
  ready?: (page: Page) => Locator
  steps?: Parameters<typeof openApp>[3]
  /** What the stand-in host holds, where not its calendar link and sample photos. */
  standIn?: Partial<StandIn>
}

const screens: Screen[] = [
  {
    name: 'clock-time',
    app: 'clock',
    window: 'Clock',
    ready: (page) => page.getByText('Cupertino'),
  },
  {
    name: 'clock-timer',
    app: 'clock',
    window: 'Clock',
    steps: [{ input: 'down', after: (page) => page.getByText('Presets') }],
  },
  {
    name: 'clock-timer-running',
    app: 'clock',
    window: 'Clock',
    steps: [
      { input: 'down', after: (page) => page.getByText('Presets') },
      { input: 'right', after: (page) => page.getByText('hours') },
      { input: 'right', after: (page) => page.getByText('min', { exact: true }) },
      { input: 'right', after: (page) => page.getByText('sec', { exact: true }) },
      { input: 'right', after: (page) => page.getByRole('button', { name: 'Start' }) },
      { input: 'select', after: (page) => page.getByRole('button', { name: 'Pause' }) },
    ],
  },
  {
    name: 'weather',
    app: 'weather',
    window: 'Weather',
    ready: (page) => page.getByText('MY LOCATION'),
  },
  {
    name: 'calendar-month',
    app: 'calendar',
    window: 'Calendar',
    ready: (page) => page.getByText('Lunch with Sam'),
  },
  {
    name: 'calendar-no-link',
    app: 'calendar',
    window: 'Calendar',
    standIn: { calendarLink: null },
    ready: (page) => page.getByText('No calendar yet.', { exact: false }),
  },
  {
    name: 'calendar-day',
    app: 'calendar',
    window: 'Calendar',
    steps: [{ input: 'down', after: (page) => page.getByText('Standup · 9 AM') }],
  },
  {
    name: 'photos-library',
    app: 'photos',
    window: 'Photos',
    // Thumbnails load one at a time, in order: the last means all have.
    ready: (page) => page.locator('[data-photo="18"] img'),
  },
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
    ready: (page) => page.locator('section[aria-label="Photos"] img'),
  },
  {
    name: 'photos-empty',
    app: 'photos',
    window: 'Photos',
    standIn: { photos: [] },
    ready: (page) => page.getByText('No Photos'),
  },
  {
    name: 'camera',
    app: 'camera',
    window: 'Camera',
    ready: (page) => page.locator('[aria-label="Last photo"] img'),
  },
]

for (const screen of screens) {
  test(`${screen.name} matches its baseline`, async ({ page }) => {
    await openApp(page, screen.app, screen.window, screen.steps, screen.standIn)
    if (screen.ready) await expect(screen.ready(page)).toBeVisible()
    await settled(page)
    await expect(page).toHaveScreenshot(`${screen.name}.png`)
  })
}
