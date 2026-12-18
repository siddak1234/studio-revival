# Build plan, section by section

Each section is one gated unit of work, in the order of the plan's own roadmap (Engineering Build Plan v2: [build-plan.md](../build-plan.md), [build-plan.pdf](../build-plan.pdf)). A section gathers everything the plan says about that unit, from every part of the plan, as quotes with page numbers (pages of build-plan.pdf), and ends with its gate, word for word, and what the plan leaves open.

Nothing here adds scope. Where the plan is silent or contradicts itself, the section says so under "Not settled by the plan". Where research ([docs/research/](../research/README.md)) disagrees with the plan, the section says so under "Research that bears on this section". The plan's text and CLAUDE.md stay as they are until the owner decides.

## Sections

| # | Section | Where | Starts after | Gate, as the plan words it (p. 21) |
|---|---|---|---|---|
| 0 | [Phase 0 — Groundwork](phase-0-groundwork.md) | Mac | — | contracts frozen, mocks in place, pnpm dev runs the shell on the Mac (the owner dropped "contracts frozen", 2026-12-08) |
| 1 | [Phase 1 — Identify and access](phase-1-identify-and-access.md) | Mirror | — (in parallel with Phase 0, or first: [not settled](phase-1-identify-and-access.md#not-settled-by-the-plan)) | real specs read off the device; nothing flashed |
| 2 | [Phase 2 — Glass host](phase-2-glass-host.md) | Mirror | Phase 1 | our engine renders full-screen at 1080x1920 and survives reboot |
| — | [AirPlay test (optional)](airplay-test.md) | Mirror | Phase 1 | all five pass on the unit; the home view then gains an AirPlay tile in Phase 3 |
| 3 | [Phase 3 — Home view and preloaded apps](phase-3-home-view-and-apps.md) | Mac side after Phase 0; glass after Phase 2 | Phases 0 and 2 | usable home view driven entirely from the phone |
| 4 | [Phase 4 — Closet and Tier 1 try-on](phase-4-closet-tier-1.md) | Mac side after Phase 0; glass after Phase 3 | Phases 0 and 3 | overlay tracks acceptably on the 410E |
| 5 | [Phase 5 — Photoreal hybrid and order](phase-5-photoreal-and-order.md) | Mac side after Phase 0; glass after Phase 4 | Phases 0 and 4 | end-to-end from pick to order |
| 6 | [Phase 6 — Harden](phase-6-harden.md) | Mac and Mirror | Phase 5 | a bad build cannot brick the unit |
| — | Try-on (added by the owner, 2026-12-08) | Mac side first, then the glass | Phase 3 on the glass | to be planned: it takes Phase 4's live overlay and Phase 5's photoreal render |

"Phases 0, plus the Mac side of 3-5, run in parallel with Phase 1-2 on the device. Phases 0-3 are the achievable core; 4-5 are the frontier, and Phase 1's reading tells you how far the frontier really is" (p. 21).

### Where each section stands

*2026-12-17.* Everything the Mac can do before the Mirror is connected is done, so the next step is Phase 1: the Mirror connected to the Mac by micro-USB and read, with nothing written to it. Each section's own status has the detail.

- **Phase 0:** done; the gate passed on 2026-12-08.
- **Phase 1:** ready on the Mac: adb, fastboot and scrcpy, the upstream read-only tool, and the read-out, tested. Waiting on the Mirror, its back and board labels, and a micro-USB cable.
- **Phase 2:** work items 1 to 5 built, and run on an Android 6 emulator shaped as a Mirror (240 dpi, 1 GB of RAM, a 128 MB app heap), with GeckoView 143 one build property away and the steps for taking the app off the unit again. Installing on the unit (6), measuring there (7) and the gate wait on Phase 1; the install that is kept waits on the owner's signing key, not made yet.
- **AirPlay test:** approved by the owner on 2026-12-09; it runs after Phase 1, with an Apple device not picked yet.
- **Phase 3:** the Mac side built: the home view; Clock, Weather, Calendar, Photos and Camera, on live data; and the phone remote, which the mirror serves and a phone pairs with by the QR code on the glass. Camera's video waits on the owner's answer ([2026-12-09](#decisions-for-the-owner)); the board's seven other icons stay placeholders until the owner picks their apps; the glass side waits on Phase 2.
- **Phase 4:** the Closet screen built on the Mac, driven from the phone. Feature flags wait on the owner's answer (2026-12-09). The overlay moved to Try-on; the gate, which measures it, is not passed.
- **Phase 5:** Order and Bring It to Me sending the item's link to the phone (decision 21) is not built, as the board's items carry no link yet. The photoreal render moved to Try-on.
- **Phase 6:** the visual tests run on the Mac; the performance budget, OTA with rollback and the gate need the unit (decisions 9 and 20).
- **Try-on:** not planned yet.

## Rules every section follows

This is their one home in the build sections; the sections link here.

- The plan's guiding rule: "start from the hardware we actually own, confirm its real limits on the device, and only then decide what to add" (p. 1).
- CLAUDE.md: its opening boundaries, "This is right-to-repair on hardware the owner possesses. Do not attempt to reach any lululemon/Peloton service. Device-level unlock/flash steps are the upstream projects' responsibility and the owner's to run; do not vendor or author exploit code here"; then the architecture lines, the tracks and their folders, the conventions and the definition of done.
- "Four rules the glass imposes on every board" (p. 13):
  - "Black is mirror. The panel adds light and cannot darken the reflection, so backgrounds are pure black and nothing is drawn as an overlay on the reflected room. The Closet camera view is a framed video area for that reason."
  - "No touch. The glass has no touchscreen, so every action on a board must be reachable from the phone remote."
  - "Native pixels. Boards are drawn at 1080 x 1920, so a built screen can be compared with its board pixel for pixel."
  - "Original artwork only. Icons and layouts on the device are original; no Apple icons or screens ship in the build."
- The plan's [Engineering principles](../build-plan.md#engineering-principles) (p. 9) and [Testing and audit strategy](../build-plan.md#testing-and-audit-strategy) (pp. 21-22).
- "Before each phase closes, a reviewer who did not write the code checks it against the contracts and the gate" (p. 22). The plan does not say who the reviewer is; this repository's `reviewer` agent in [.claude/agents/](../../.claude/agents/) is written for that role.

## Decisions for the owner

**Open in the plan** (p. 2): the first-page app lineup ("Your pick, before Phase 3"); the store behind Closet ("Your pick, before Phase 5"); the Apple device for the AirPlay test ("Your pick, before the test"). **Decided 2026-12-08 (owner):** Clock, Weather, Photos (the board's Gallery), Calendar and a Camera app come first; Camera's icon takes the place of the board's Tools, and the other icons stay placeholders. No store yet (decision 21). The AirPlay device is picked before that test.

**Also decided 2026-12-08 (owner):**

- **Design.** The home view and the system's own screens follow Apple's visionOS (Vision Pro); inside each app, iPhone-style layouts. Backgrounds stay black so the mirror stays a mirror: the home view shows only its icons, and an open app lights only what it needs. Each screen is rendered and compared with reference images, which stay out of this repository. Apple's own files (its fonts, SF Symbols, app icons and images) are not used, since their licences cover Apple devices only: Inter and our own icons stand in. This replaces the plan's rule "Original artwork only" (p. 13) for layouts, not for artwork.
- **Phase 0's gate.** No contract is frozen; a contract changes like any other code. Phase 0's gate therefore passes ([Phase 0](phase-0-groundwork.md#gate-evidence)).
- **Personal use.** Closet is for the owner's own use for now.
- **Try-on is a phase of its own,** planned later: the live overlay (Phase 4) and the photoreal render (Phase 5), with where the clothes come from and how they are ordered.
- **Removed:** `services/` (weather-proxy, catalog and the try-on placeholder spec), `packages/vision` and the preview's mock services.

**Decided 2026-12-09 (owner):** build four things the plan or the builder had left to the owner.

- **Hook tests in a browser-like DOM** (jsdom): built ([Phase 0](phase-0-groundwork.md#what-phase-0-built), Tests).
- **Video recording in Camera** ([Phase 3](phase-3-home-view-and-apps.md#mac-side-no-device), item 3): not built. GeckoView's recorder writes WebM only, so one question waits on the owner: whether a video may stay on the mirror, to be watched there or saved to a phone's Files, since an iPhone's Photos is reported not to import WebM.
- **Feature flags** ([Phase 4](phase-4-closet-tier-1.md#mac-side-no-device), item 2): not built. The mechanism proposed, a flag in each app's manifest that leaves the app out of the build while it is off, waits on the owner's OK.
- **The AirPlay test** ([airplay-test.md](airplay-test.md#status)): after Phase 1's gate; the Apple device is not picked yet.

**Raised by research.** Each conflicts with something the plan decided or assumed; the evidence is in [docs/research/](../research/README.md).

1. **What engine the glass runs** (Phase 2). The last published GeckoView builds that declare Android 6 support are from October 2025 (144, untested on Android 7 and earlier, or 143), with no fixes since; the only Mozilla line still patched with Android 5-6 support in its source is ESR 115, until about March 2027, and it would have to be self-built. An updated system WebView is not available either: Chrome's last release for Android 6 was M106, and a replacement must carry the unit's own signature. The plan's decision, "A web UI in a bundled engine (GeckoView)" as "a long-lived, predictable target" (pp. 2, 5), needs revisiting. ([AND-09](../research/findings.md#and-09), [AND-10](../research/findings.md#and-10), [AND-11](../research/findings.md#and-11), [AND-17](../research/findings.md#and-17), [AND-20](../research/findings.md#and-20)) **Decided 2026-12-08 (owner):** GeckoView 144, falling back to 143 if 144 fails on the unit. The Android app may start on an Android 6 emulator before the Mirror is connected. *Status 2026-12-08:* GeckoView 144 runs the home view on an Android 6 (API 23) ARM64 emulator ([Phase 2](phase-2-glass-host.md#status)); the unit is still to say. *2026-12-09:* 143 builds with `-PglassHostGeckoView=143` and runs the home view, the pairing, Closet, Photos and Camera on the same emulator, now at the Mirror's 240 dpi and 1 GB.
2. **How to get ADB** (Phase 1). On almost every stock unit the authorization dialog never appears. lululemon-mirror-repurpose answers the dialog with scrcpy's OTG keyboard, which works only where the dialog appears. The other documented routes write to the device: lulu-mirror-software-only reflashes system and userdata, and a newer, experimental probe opened ADB on one stock unit by overwriting part of `/system` through an exploit. Those conflict with the gate "nothing flashed" (p. 21) and the "sanctioned path" (p. 6), and the second bears on CLAUDE.md's rule on exploit code. ([DEV-20](../research/findings.md#dev-20), [DEV-14](../research/findings.md#dev-14)) *Status 2026-12-08:* open until Phase 1's read-only check on the Mirror.
3. **How to make the host the default HOME** (Phase 2). Android 6 has no `set-home-activity`; upstream uses the HOME settings screen or chooser through scrcpy, and its only fallback is a helper installed through a signature-verification flaw. ([AND-24](../research/findings.md#and-24), [DEV-23](../research/findings.md#dev-23)) *Status 2026-12-08:* open until the Mirror is connected.
4. **What the home view's grid and paging start from** (Phase 3). ios-homescreen's code cannot be copied without a license from its author, and it ships Apple artwork; iOS26 does not exist at the cited address. ([WEB-05](../research/findings.md#web-05), [WEB-09](../research/findings.md#web-09), [WEB-02](../research/findings.md#web-02)) **Closed 2026-12-08 (owner):** the home view is built from the owner's board, with no outside code.
5. **The Tier 2 provider and its consent** (Phase 5). Decart's try-on models take video, not one frame; its single-image route, lucy-image-2, is an image-editing model whose docs name clothing changes as its best edit, and the verifier concludes the capture-one-frame step can use it, though its garment fidelity is undocumented. Decart's terms allow training on inputs and limit use to business and professional purposes. ([VIS-06](../research/findings.md#vis-06), [VIS-23](../research/findings.md#vis-23), with their verifier notes) **Decided 2026-12-08 (owner):** moved to the try-on phase, planned later as a phase of its own; nothing is chosen until then.
6. **MediaPipe's usage metrics** (Phase 4). They go to Google and may need user consent, against the plan's local-first principle. ([VIS-02](../research/findings.md#vis-02)) **Decided 2026-12-08 (owner):** moved to the try-on phase, with the live overlay.
7. **How built screens are compared with the boards** (Phases 0 and 6). The plan names no visual-regression tool. Playwright, the tool researched, makes its own baselines and renders in a desktop browser, not the glass's engine. ([WEB-22](../research/findings.md#web-22), [WEB-24](../research/findings.md#web-24)) *Status 2026-12-08:* open. Under item 19, Phase 0's Mac screenshot test uses Playwright, with a baseline taken from our own render; "The first baselines are the design boards, exported at 1080x1920" (p. 21) waits for the boards' export to `docs/design/` ([Phase 0](phase-0-groundwork.md#not-settled-by-the-plan)). *Status 2026-12-08:* the boards are exported to [docs/design/](../design/README.md), and the home view's baseline is byte-identical to the Home view board's export. *Status 2026-12-08:* Closet's baseline differs from the Closet board's export in its text only, because the board's Google Fonts Inter is a variable font and the bundled Inter is static; given the same font file, they are byte-identical ([Phase 4](phase-4-closet-tier-1.md#what-the-mac-side-built)). *Status 2026-12-08:* the phone remote's baseline, at 390x844, differs from the Remote board's export in its text only, for the same reason; given the same font file, they are byte-identical ([Phase 3](phase-3-home-view-and-apps.md#the-remotes-visual-baseline)). **Closed 2026-12-08 (owner), as built:** the Mac screenshot tests compare our own renders, each checked against its board; the snapshots that pass a gate are taken on the unit (decision 19).
8. **Where the mirror is** (Phase 3). The NWS API covers only the United States and its territories. ([BAK-09](../research/findings.md#bak-09)) **Decided 2026-12-08 (owner):** the mirror is in the US. The glass finds its location only from its own internet address, by a lookup made from the mirror, with no fallback, and no address is stored in this repository. The lookup service is chosen after research.
9. **Whose OTA** (Phase 6). Upstream's supervisor needs device-owner enrollment, which the firmware may refuse, with USB updates as the fallback. ([DEV-32](../research/findings.md#dev-32)) *Status 2026-12-08:* open until the Mirror is connected.
10. **Which file is the service contract** (Phase 0). CLAUDE.md asks for `services/<name>/openapi.yaml`; FastAPI generates its OpenAPI from code. ([BAK-12](../research/findings.md#bak-12)) **Decided 2026-12-07 (owner):** the hand-written `services/<name>/openapi.yaml` is the contract; once a FastAPI service exists, a test checks that the OpenAPI it generates matches the file.
11. **Whether to correct the plan's text.** Research found statements in the plan that its sources do not support: Apple's weather and NWS (p. 14, [BAK-02](../research/findings.md#bak-02)); Drape as a MediaPipe build (p. 14, [VIS-04](../research/findings.md#vis-04)); HMLauncherView "archived" (p. 14, [WEB-04](../research/findings.md#web-04)); the Arduino reason (p. 15, [VIS-07](../research/findings.md#vis-07)); "without sending data to Google" (p. 26, [VIS-02](../research/findings.md#vis-02)); Qualcomm "now shipping" an AI mirror (p. 15, [VIS-09](../research/findings.md#vis-09)); the software-only project's "confirmed working Android 6.0.1 unit with ADB, Wi-Fi, speakers, mic, camera" (p. 25, [DEV-14](../research/findings.md#dev-14), [DEV-15](../research/findings.md#dev-15)); RAM and storage as unknown (p. 27, [DEV-25](../research/findings.md#dev-25)); the iOS26 source (pp. 14, 25, [WEB-02](../research/findings.md#web-02)). One more is out of date rather than unsupported: the jqssun receiver's "7.0+" (p. 17) matches its README, but its current build and F-Droid listing require Android 6.0 ([APL-12](../research/findings.md#apl-12)). **Decided 2026-12-08 (owner):** the plan's text stays as it is; the corrections are in [Corrections to the plan's text](#corrections-to-the-plans-text).

**Raised by the follow-up round.** Each is detailed in the section named, with its findings.

12. **How the UI reaches the host** (Phase 0). GeckoView talks to its host through a bundled WebExtension with JSON messages; a channel both engines share keeps an engine swap cheap; camera frames should stay inside the engine. ([FUP1-01](../research/findings.md#fup1-01), [FUP1-02](../research/findings.md#fup1-02), [FUP1-03](../research/findings.md#fup1-03)) **Decided 2026-12-07 (owner):** one local WebSocket server in glass-host carries both contracts, the Capability API at `/ui` on 127.0.0.1 and the Control protocol at `/remote` on the LAN. Every message is defined once, in `packages/bridge/contracts/glass.schema.json`; TypeScript types are generated from it now, Kotlin types in Phase 2. Camera and mic frames stay inside the engine; the API carries permission and state. *Status 2026-12-08:* on the Mac, the UI's end-to-end scenarios pass against glass-host's Kotlin core as they do against the mock host ([Phase 2](phase-2-glass-host.md#status)).
13. **Where the phone remote is served from** (Phase 3). A plain-http LAN page cannot install in Chrome or use the phone's mic, Safari needs `wss://` with a trusted certificate, and the remote's WebSocket must end in native code on the glass. ([FUP2-01](../research/findings.md#fup2-01), [FUP2-03](../research/findings.md#fup2-03), [FUP2-05](../research/findings.md#fup2-05), [FUP2-12](../research/findings.md#fup2-12)) **Decided 2026-12-08 (owner):** the mirror serves the remote on the home Wi-Fi, and the phone pairs by scanning a QR code on the glass. Voice uses the mirror's own microphones (decision 18).
14. **One web bundle or one per app** (Phase 0). ([FUP2-15](../research/findings.md#fup2-15)) **Decided 2026-12-07 (owner):** one web bundle. Each app carries `apps/<name>/app.manifest.json`, and the home view's app list is generated from those at build time (`packages/config/vite/app-registry.ts`), so adding an app touches no other app; pnpm records the new folder in the root lockfile.
15. **Sources for photos and calendar, and what photos does** (Phase 3). ([FUP2-18](../research/findings.md#fup2-18), [FUP2-19](../research/findings.md#fup2-19), [FUP2-20](../research/findings.md#fup2-20), [FUP2-21](../research/findings.md#fup2-21)) **Decided 2026-12-08 (owner):** the calendar comes from a private calendar link (Google's or iCloud's). Photos come from the phone, uploaded through the remote, and from the mirror's camera through a Camera app; they stay on the mirror.
16. **HTTPS trust and the weather proxy** (Phases 2, 3 and 6). Android 6 does not trust the root api.weather.gov chains to; NWS allows direct browser calls, which makes the proxy optional. ([FUP2-29](../research/findings.md#fup2-29), [FUP2-31](../research/findings.md#fup2-31), [FUP1-24](../research/findings.md#fup1-24)) **Decided 2026-12-08 (owner):** no proxy: the web app calls api.weather.gov directly (FUP1-24), and `services/weather-proxy` is removed. Android 6.0.1's own store does not trust the chain NWS serves (FUP2-29, FUP2-31), so the calls go through GeckoView, which carries its own; that is checked on the unit in Phase 2. *Status 2026-12-08:* on an Android 6 emulator, Weather's calls reach api.weather.gov through GeckoView ([Phase 2](phase-2-glass-host.md#status)).
17. **Which app holds the single device-owner slot** (Phases 2 and 6). ([FUP1-32](../research/findings.md#fup1-32), [FUP1-34](../research/findings.md#fup1-34), [FUP1-35](../research/findings.md#fup1-35)) *Status 2026-12-08:* open until the Mirror is connected.
18. **What the Voice button does, which mic it uses, and which recognizer** (Phase 3 and later). ([FUP1-39](../research/findings.md#fup1-39), [FUP1-40](../research/findings.md#fup1-40), [FUP1-45](../research/findings.md#fup1-45)) **Decided 2026-12-08 (owner):** the Voice button uses the mirror's own microphones; the recognizer is chosen once the Mirror is connected.
19. **The engine behind the Mac preview and visual tests, and the tools that measure the glass** (Phases 0 and 6). ([FUP3-16](../research/findings.md#fup3-16), [FUP3-17](../research/findings.md#fup3-17), [FUP3-18](../research/findings.md#fup3-18), [FUP3-10](../research/findings.md#fup3-10)) **Decided 2026-12-07 (owner), the engine only:** Mac screenshot tests run in a Firefox 143 build, the snapshots that pass a gate are taken on the unit, and `packages/ui` ships static Inter weights only. The decision left two builds open: desktop Firefox 143.0.4, the release build of the same Gecko line as GeckoView 143 ([FUP3-20](../research/findings.md#fup3-20)), and Playwright 1.56's patched Firefox 143.0b10 beta ([FUP3-18](../research/findings.md#fup3-18), verifier note). The builder picked Playwright's for Phase 0, for the reason given in [Phase 0's choices](phase-0-groundwork.md#what-phase-0-built). The tools that measure the glass are still open.
20. **Gate numbers** (Phases 2, 3 and 4): a Phase 2 speed check, a response to a missed 60fps, Phase 4's fps and the memory ceiling. ([FUP3-22](../research/findings.md#fup3-22), [FUP3-23](../research/findings.md#fup3-23), [FUP3-24](../research/findings.md#fup3-24)) *Status 2026-12-08:* set from the unit's own measurements once the Mirror is connected.
21. **The store, the checkout handoff, "Bring It to Me" and a single-frame Tier 2 provider** (Phases 0 and 5). ([FUP3-28](../research/findings.md#fup3-28), [FUP3-29](../research/findings.md#fup3-29), [FUP3-33](../research/findings.md#fup3-33), [FUP3-35](../research/findings.md#fup3-35), [FUP3-53](../research/findings.md#fup3-53)) **Decided 2026-12-08 (owner):** no store yet: Order and Bring It to Me send the item's link to the phone. The single-frame provider moves to the try-on phase (decision 5). *Status 2026-12-17:* not built: the board's items carry no link (`apps/closet/src/board.ts`), so what each item's link is waits on the owner.
22. **Undistortion, calibration and Rust** (Phases 0 and 4). ([FUP3-39](../research/findings.md#fup3-39), [FUP3-42](../research/findings.md#fup3-42), [FUP3-46](../research/findings.md#fup3-46), [FUP3-47](../research/findings.md#fup3-47)) **Decided 2026-12-08 (owner):** moved to the try-on phase. The approach to start from: measure on the unit first; calibrate once per unit only if the overlay needs it; correct on the GPU; Rust only where a profiler on the unit shows the processor cannot keep up.
23. **Where the services run once the mirror is in use** (Phases 3 to 5). ([FUP1-29](../research/findings.md#fup1-29)) **Closed 2026-12-08 (owner):** no services. The glass calls the weather service itself and the clothing list ships inside the app, so `services/` is removed; a later phase that needs a server says where it runs.

## Gaps in the plan

Items that belong to one section are listed in that section. These belong to none:

- **Folders in no track.** CLAUDE.md maps the tracks to `apps/`, `packages/ui`, `packages/bridge`, `device/`, `packages/vision`, `native/rust` and `services/`, and tells each track to "Stay inside its folders". `remote/` (the phone remote, p. 7), `tooling/preview` and `tooling/visual-regression` (p. 7), `packages/config` ("shared tsconfig, lint, formatting", p. 7) and `docs/design` ("exported boards (PNG, 1080x1920): the visual spec", p. 7) are in no track's list. *Status 2026-12-08:* `services/` and `packages/vision` are removed (owner).
- **The render proxy's track.** See [Phase 5](phase-5-photoreal-and-order.md#not-settled-by-the-plan).
- **Where the services run once the mirror is in use.** The plan runs them on the Mac while developing: "Services run locally via Docker" (p. 18). It names no host for catalog, tryon and weather-proxy (p. 7) once the mirror is in use, though Phase 3's gate needs weather "live" (p. 21). *Status 2026-12-08:* closed by the owner: no services (decision 23).
- **Work the plan names but gives no phase:**
  - contract tests: "The Capability API, Control protocol, and service specs each get conformance tests, so a change on one side that breaks the contract fails CI, not the device" (p. 22), and `pnpm test` (CLAUDE.md); no phase or track sets up the CI this assumes. *Status 2026-12-08:* [.github/workflows/checks.yml](../../.github/workflows/checks.yml) runs `pnpm lint`, `typecheck`, `test`, `build`, `test:e2e` and `test:e2e:glass-host`, and glass-host's Gradle tests, on every pull request and on main; `pnpm test:visual` runs on the Mac, where its baseline was rendered;
  - the "local device agent" in Rust: "a small, robust local device agent" (p. 10), listed in `native/rust` (p. 7);
  - the provisioning wrappers: `device/provisioning` holds "thin wrappers over upstream tools; vendors no exploits" (p. 7). *Status 2026-12-08:* the Phase 1 read-out and its steps are there ([Phase 1](phase-1-identify-and-access.md#status));
  - the speaker and mic uses: "UI feedback, media, voice responses" and "wake + voice commands on the home view" (p. 11).

## Corrections to the plan's text

The plan's text (build-plan.md and build-plan.pdf) stays as written (decision 11). Where research found that its sources say otherwise, the correction is here, with the finding in [docs/research/](../research/findings.md).

- **Apple's weather and NWS** (p. 14). Apple's Weather app does use NWS/NOAA data: Apple's support and WeatherKit pages list it among the sources ([BAK-02](../research/findings.md#bak-02)).
- **Drape** (p. 14). Drape is not a MediaPipe build: it estimates measurements with TensorFlow.js MoveNet from one still photo and shows a Three.js mannequin ([VIS-04](../research/findings.md#vis-04)).
- **HMLauncherView** (p. 14). It is abandoned (last pushed in 2014), not archived ([WEB-04](../research/findings.md#web-04)).
- **Arduino** (p. 15). Some Arduino boards do run vision models, such as the UNO Q and the Nicla Vision; the classic microcontroller boards do not ([VIS-07](../research/findings.md#vis-07)).
- **MediaPipe and Google** (p. 26). MediaPipe Tasks keeps images and video on the device, but sends performance and usage metrics to Google ([VIS-02](../research/findings.md#vis-02)).
- **Qualcomm's AI mirror** (p. 15). The one Qualcomm source shows a smart mirror as a trade-show demo; nothing says Qualcomm ships one, or mentions modular third-party agents ([VIS-09](../research/findings.md#vis-09)).
- **lulu-mirror-software-only's working unit** (p. 25). That unit runs the project's rebuilt Android 6.0.1, flashed over system and userdata, not the stock firmware; its camera is rated usable with limits, not confirmed ([DEV-14](../research/findings.md#dev-14), [DEV-15](../research/findings.md#dev-15)).
- **RAM and storage** (p. 27). Upstream gives 1 GB of RAM and 8 GB of eMMC, with about 930 MB of memory visible on a first-generation unit ([DEV-25](../research/findings.md#dev-25)).
- **iOS26** (pp. 14, 25). The cited repository does not exist at the cited address, and no project matching it was found ([WEB-02](../research/findings.md#web-02)).
- **jqssun's AirPlay receiver** (p. 17). Its README still says Android 7.0+, but its current build and F-Droid listing require Android 6.0 ([APL-12](../research/findings.md#apl-12)).

## Where each part of the plan lands

| Plan section (pages) | Build sections that use it |
|---|---|
| Executive summary (1) | All: the guiding rule above |
| Decisions and open questions (2) | 0, 1, 2, 3, 4, 5, AirPlay test; open items above |
| Apple HomeView and what it changes (3) | None: context, no build work |
| Hardware we're working with (4) | 1 (identify the unit; confirm the table) |
| The Android-6 WebView problem (5) | 2 |
| Device access and the ownership frame (5-6) | 1, 2, 6 |
| System architecture (6) | 0 (contracts), 2 (host), 3 (remote), 4 (camera through the Capability API) |
| Repository scaffold (6-8) | 0 (committed), 3 (app registry), 4 and 5 (folder purposes) |
| Parallel work tracks (8) | All (tracks per section) |
| Engineering principles (9) | All; 0 (pinned toolchains), 2 and 6 (keys), 4 (flags), 6 (OTA) |
| Languages and the lean stack (9-10) | 0 (toolchains), 2, 3, 4, 5 |
| Using the on-device hardware (10-11) | 0 (Capability API), 2 (rotate), 3 (SoC, GPU, Wi-Fi, camera, voice, speakers), 4 (camera, GPU, SoC) |
| Designs (11-13) | 0 (design system, export), 3, 4, 5, AirPlay test; the four rules above |
| Home view and preloaded apps (13-14) | 3 |
| The Closet try-on (14-15) | 4, 5 |
| Add-on compute (15) | 4 (if Tier 1 is too slow) |
| AirPlay route (15-18) | AirPlay test |
| End-to-end run and deploy flow (18-19) | 0 (dev), 1 (identify), 2 (build, install), 3 (connect, run), 6 (update) |
| Phased roadmap (19-21) | The order of this list |
| Testing and audit strategy (21-22) | 6; 0 to 4 (baselines and budgets); all (fresh-eyes audit) |
| CLAUDE.md bootstrap (22-23) | 0 (committed); its boundaries above |
| Risks and unverified items (23-24) | 1, 2, 3, 4, 5, AirPlay test; "Apple HomeView facts" is context only |
| Sources (25-26) | [docs/research/](../research/README.md) |
| Build audit (26-27) | 1 (what to read off the unit), [docs/research/](../research/README.md) |
