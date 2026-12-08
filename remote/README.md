# Phone remote

`remote/` is the phone remote (plan p. 7): "A small web app (PWA) the phone opens after pairing by QR. It sends navigation and input over a Control protocol (a typed WebSocket message set) to the glass. Because there is no touchscreen, this is the primary input, not an accessory" (p. 6). It is built to the Remote board on the Studio Mirror design canvas, "Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume" (p. 13), drawn at 390 x 844. It is item 5 of Phase 3's Mac side ([phase-3-home-view-and-apps.md](../docs/plan/phase-3-home-view-and-apps.md#mac-side-no-device)).

It talks to glass-host's WebSocket server at `/remote` (decision 12 in [docs/plan/README.md](../docs/plan/README.md#decisions-for-the-owner)) through `@studio/bridge`'s `connectWebSocket` and `ControlClient`, so every message is the Control protocol's `ControlMessage` in [glass.schema.json](../packages/bridge/contracts/glass.schema.json).

| File | What it holds |
|---|---|
| `src/Remote.tsx` | The board, as a pure function of `connected` and `send` |
| `src/board.ts` | The board's values: paddings, sizes, radii, colours |
| `src/icons.tsx` | The board's artwork: the chevron, Back, Home, Play or pause, Voice, minus and plus |
| `src/gesture.ts` | The gesture classifier and the touch surface's pointer handling |
| `src/link.ts` | Reads the mirror's address and the pairing token from the remote's own URL |
| `src/pair.ts` | Opens the socket and pairs |
| `src/start.ts` | Connects the remote: reads the link, pairs, and says what to draw |
| `src/main.tsx` | Starts the remote and draws it in `index.html`'s `#root` |

## Run it on a Mac

```sh
pnpm --filter @studio/remote dev      # http://localhost:5175, on this Mac only
pnpm --filter @studio/remote build    # the static bundle, in remote/dist
```

The remote finds the mirror in its own address: `?mirror=<the mirror's /remote WebSocket URL>&token=<pairing token>`. With `pnpm dev` running, the preview's mock host serves `/remote` on port 5174 and pairs with the token `dev` ([tooling/preview/shared.ts](../tooling/preview/shared.ts)), so <http://localhost:5175/?mirror=ws://localhost:5174/remote&token=dev> drives the home view in the preview. Use the browser's device mode at 390 x 844, the board's size; with a mouse, drag to swipe and click to tap.

The root `pnpm dev` and `pnpm build` do not include the remote: the root `package.json` is outside this folder.

## What it sends

| On the board | Input (glass.schema.json) |
|---|---|
| A swipe on the touch surface | `up`, `down`, `left` or `right`, by the swipe's dominant axis |
| A tap on the touch surface | `select` |
| Back, Home, Play or pause, Voice | `back`, `home`, `playPause`, `voice` |
| Open Closet | `openApp` with app `closet` |
| Volume minus and plus | `volumeDown`, `volumeUp` |
| Studio Mirror | nothing: it opens the sheet below |

What each input does is up to the glass; on the Mac, the home view's `apps/home/src/navigation.ts`.

## Choices

Made where the plan, the board, the owner's decisions and the contract are silent. Each is the smallest that keeps the open decisions open, and each can change.

- **Tap or swipe.** A press that ends less than 16 CSS px from where it started, in a straight line, is a tap; any other press is a swipe, sent by its dominant axis, and an exact diagonal counts as horizontal. Only where the press starts and ends counts, not the path between or how long it lasts, and each press sends one input, when it ends. Only the primary pointer's main button counts, so a second finger is ignored; the surface captures the pointer, so a swipe may end off the surface; a press the browser cancels sends nothing. The 16 px is our pick (`TAP_RADIUS` in `src/gesture.ts`): smaller lets a shaky tap move the focus, larger turns a short flick into a select.
- **Not connected.** The board draws only "Connected". Until the mirror welcomes the remote, and when the address has no usable link, the socket fails, or the mirror refuses or does not answer, the same label reads "Not connected" in the board's muted text colour (the touch surface label's `rgba(255,255,255,.6)`), and input goes nowhere. There is no separate connecting state, no reason on screen (the console logs it) and no automatic retry: reloading the page tries again. A connection that drops after pairing shows "Not connected" again in the same way.
- **The "Studio Mirror" button** is drawn as on the board. Since 2026-12-08 it opens a sheet (`src/Sheet.tsx`, iOS's dark grouped style) with the two things only the phone can bring in, by the owner's decisions: photos to keep on the mirror, and the private link of a calendar. The sheet's open state lives in `src/App.tsx`, so `Remote` stays a function of its props; the remote's main screen is unchanged.
- **Upload Photos** (since 2026-12-08) opens the phone's photo picker, then sends the photos chosen one at a time (ControlClient.sendPhoto), with a line saying how the batch stands. Each is made ready on the phone (`src/upload.ts`): dated when it was taken, from its EXIF data (`@studio/media`'s `takenAt`, which reads the offset an iPhone writes beside the date), else when the file was last changed; drawn upright and re-encoded at most 2,560 pixels a side, with a square thumbnail, which also leaves the original's metadata, its place among it, on the phone.
- **A photo from the mirror** (photos.send) opens a sheet over the remote (`src/Received.tsx`): Save Photo opens the phone's share sheet, whose Save Image keeps it in Photos, where the browser can share files; else it says to touch and hold the photo. `start.ts` now draws the remote with one `Mirror`: whether it is connected, and where input, settings and photos go.
- **The calendar link** (since 2026-12-08) is pasted into a field and sent with Save Link as a setting (glass.schema.json, `ControlSetting`); Remove Link sends its removal. Save works only for a link the mirror takes, by the hosts' own rule (`calendarFeedUrl` in packages/bridge), so the line under the field says what is wrong with any other; spaces around a pasted link are trimmed. The mirror answers a setting with nothing, so the remote cannot show whether a link is set: the line says what was sent, and the field empties once its link is sent, so the private address does not stay on the phone's screen. Both work only while connected. The field's text and what was last sent are the sheet's own state (`CalendarLink` in `src/Sheet.tsx`); its rules are `linkForm` in `src/calendar-link.ts`.
- **The link.** The mirror will serve the remote on the home Wi-Fi, and the phone will pair by scanning a QR code on the glass (decision 13, 2026-12-08); neither is built yet, and the pairing token's format is set in Phase 3 (glass.schema.json, `ControlHello`). Until then the remote reads both from its own query string, as the QR code would carry them: `mirror`, a `ws:` or `wss:` URL, and `token`, 1 to 256 characters, the schema's bounds. The parameter names are ours. The token stays in the address, so a reload pairs again.
- **No PWA manifest or service worker yet.** Both wait for decision 13, where the remote is served from. Chrome offers to install a web app only over HTTPS ([FUP2-01](../docs/research/findings.md#fup2-01)), and a service worker needs a secure context ([FUP2-02](../docs/research/findings.md#fup2-02)); on iOS 26, any page, an http one included, can be added to the Home Screen as a web app without a manifest ([FUP2-14](../docs/research/findings.md#fup2-14)).
- **Voice, Play or pause and volume** send their inputs and nothing else. The remote opens no microphone: Voice uses the mirror's own microphones, and its recognizer is chosen once the Mirror is connected (decision 18).
- **The viewport.** The board is a fixed 390 x 844. The remote fills the phone's viewport instead, and the board's own flex and grid layout take up the difference: at 390 x 844 it is the board, and on a shorter screen only the touch surface is shorter. A screen narrower than the board is not settled ([Not settled here](#not-settled-here)).
- **Two properties the board cannot draw, on the touch surface.** Without `touch-action: none` the browser takes a finger's swipe as a pan and cancels the press (seen on 2026-12-08 in Chromium's touch emulation, where both test swipes were lost). Without `user-select: none` a mouse swipe across the label selects it, and in Firefox the next swipe that starts on the selection drags the text and cancels the press (seen the same day in Playwright's Firefox 143 beta). WebKit (Safari, and other browsers on iPhone) ignores the unprefixed `user-select`, so the surface also sets `-webkit-user-select: none`. Without it, in Playwright's WebKit 26.0 a mouse swipe across the label selected it, and a swipe that started on the selection after a 400 ms hold dragged the text and sent nothing; with it, nothing was selected and the swipe was sent (2026-12-08). Whether a long press on a phone starts a selection was not checked: there was no phone.
- **Fonts and tokens.** `@studio/ui/fonts.css` (static Inter) and `@studio/ui`'s font family and weights, which match the board's Inter 500 and 600. The board's other values are the remote's own, in `src/board.ts`.
- **Build target.** Vite 8's default: the remote runs in the phone's browser, not on the glass.
- **The visual baseline shows the board's state.** The board draws the remote connected, with nothing pressed, so `pnpm test:visual` screenshots it in that state ([Tests](#tests)). A stand-in for the mirror inside the page, Playwright's `page.routeWebSocket`, answers the remote's hello with welcome. Its address, `ws://mirror.invalid/remote`, is a name that never resolves, so no mirror runs and no port is bound for it; the one server is the built remote's, `vite preview` on port 4174, beside the home view's 4173.
- **The remote's own Playwright project.** In `tooling/visual-regression`, the remote's test runs in a project of its own, `gecko-143-phone`, which sets the board's 390 x 844 viewport and the remote's server address; the glass's project, `gecko-143`, leaves the test out. So each port is written once, in `playwright.config.ts`, beside the server that uses it, and the engine and its scale factor are written once there for both projects. The project's name is part of the baseline's file name, `remote-gecko-143-phone-darwin.png`. The two projects share the config's two servers: Playwright starts every server a config lists before any test, whichever project or tests a run selects, and a project cannot list a server of its own. So a run of one project still builds and serves both the home view and the remote, and needs both 4173 and 4174 free; with either taken, it stops before any test (seen on 2026-12-08, for `--project gecko-143-phone` with 4173 taken and for `--project gecko-143` with 4174 taken). Starting only the selected project's server would take a second config, or a switch in this one that picks the servers; nothing asks for either.
- **The visual baseline's engine.** Playwright's Firefox 143 beta, the build of the glass's baselines (decision 19), with deviceScaleFactor 1 and threshold 0 as theirs. A phone draws the remote in its own browser (WebKit on iPhone), so this baseline catches the remote's regressions on the Mac, not how a phone draws it. In this build the scale factor does not change the screenshot the test compares: at deviceScaleFactor 2, Playwright's CSS-scale screenshot of the remote was byte-identical (2026-12-08). It stays 1, as for the glass's screens and the board's export.
- **The baseline is our own render,** as the home view's and Closet's are, not `docs/design/Remote.png`, which differs from it in its text alone because of the font files ([Phase 3](../docs/plan/phase-3-home-view-and-apps.md#the-remotes-visual-baseline)). Whether the boards become the baselines is decision 7.

## Not settled here

- **A screen narrower than the board.** The board draws no layout narrower than its 390 CSS px. Below 377 px wide, the Volume pill is narrower than its content (its padding, the two 44 px buttons and "Volume"), so the minus and plus get narrower while staying 44 px tall, 39.8 px wide at 360 and 29.8 px at 320, and "Volume" touches them (measured on 2026-12-08 in WebKit 26.0, Chromium 151 and Firefox 143 beta). Keeping them 44 px wide instead would push the plus into the pill's padding, and past its edge at 360 px (by 2.3 px) and 320 px (by 22.3 px; measured in Firefox 143 beta). The layout is the board's; how it adapts to narrower phones is for the owner.
- **What the remote's look is checked against.** The remote's board needed its own baseline and viewport ([FUP1-20](../docs/research/findings.md#fup1-20)); since 2026-12-08 `pnpm test:visual` compares the built remote at 390 x 844 with a baseline of its own, in Firefox 143 beta ([Choices](#choices)). No decision says whether the remote, which a phone draws in its own browser, is also checked in WebKit or Chromium, or whether its board becomes its baseline (decision 7, open).
- **Not drawn on the board:** the pairing screen ("Pairing screen is not drawn", p. 13), a pressed state for the buttons, and any connection state but "Connected".

## Tests

`pnpm --filter @studio/remote test`, which `pnpm test` runs too:

- `test/gesture.test.ts`: the classifier (the threshold, straight-line distance, dominant axis, diagonals) and the surface's pointer handling (one input per press, capture, cancel, a second finger, other buttons).
- `test/link.test.ts`: reading the link, and refusing a missing or malformed one.
- `test/pair.test.ts`: the hello with the token, input after the welcome, and the socket closed on a refusal; every message is checked against glass.schema.json by the mirror's stand-in in `test/mirror.ts`.
- `test/start.test.ts`: "Not connected" at once, with input going nowhere; "Connected" after the welcome, with each input reaching the mirror as a Control protocol input message; "Not connected", logged and not retried, with no usable link, a socket that will not open, a refusal or no answer, the socket closed after the last two; and "Not connected" again, with input going nowhere, when the connection drops.
- `test/entry.test.tsx`: `index.html` gives `html`, `body` and `#root` the viewport's height, sets the viewport to the phone's CSS px and runs `main.tsx`; `main.tsx`, run with stand-ins for the page, React's root and `start.ts`, starts the remote from `location.search` and draws it in `#root`. The stylesheet is read as text, since no browser runs in `pnpm test`; the layout it gives (a 516 px touch surface at 390 x 844) was checked by hand in WebKit 26.0, Chromium 151 and Firefox 143 beta on 2026-12-08, and in Firefox 143 beta the visual test below now holds it, pixel for pixel.
- `test/remote.test.tsx`: a static render (react-dom/server) checked against the board's elements, texts, labels, CSS and artwork, connected and not; and each control pressed, its Input checked against glass.schema.json.

`pnpm test:visual`, which `pnpm test` does not run, also checks the built remote: `tooling/visual-regression/tests/remote.spec.ts` opens it at the board's 390 x 844 in Playwright's Firefox 143 beta, with the stand-in mirror's welcome ([Choices](#choices)), waits for "Connected" and the fonts, checks that the remote fills the viewport, and compares the screen with its baseline beside it, `remote.spec.ts-snapshots/remote-gecko-143-phone-darwin.png`. A changed pixel fails, except one Playwright judges to be anti-aliasing. How the baseline compares with the board is in [Phase 3](../docs/plan/phase-3-home-view-and-apps.md#the-remotes-visual-baseline).
