import { expect, type Locator, type Page, test } from '@playwright/test'
import { openApp, type StandIn } from './glass.ts'

/**
 * The Apple-style apps (owner's decisions, 2026-12-08), each state at the panel's 1080x1920.
 * Clock, Weather and Calendar show live data, here from recorded answers and the sample calendar
 * at a frozen time (glass.ts); the others show their sample data until theirs is wired. Each state
 * the phone remote reaches is reached through the remote's input, as on the glass, and each screen
 * waits for its data.
 */
interface Screen {
  name: string
  app: string
  window: string
  /** What shows once the app's data is in. */
  ready?: (page: Page) => Locator
  steps?: Parameters<typeof openApp>[3]
  /** What the stand-in host holds, if not its calendar link. */
  standIn?: StandIn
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
]

for (const screen of screens) {
  test(`${screen.name} matches its baseline`, async ({ page }) => {
    await openApp(page, screen.app, screen.window, screen.steps, screen.standIn)
    if (screen.ready) await expect(screen.ready(page)).toBeVisible()
    await expect(page).toHaveScreenshot(`${screen.name}.png`)
  })
}
