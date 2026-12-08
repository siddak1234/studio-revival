# Phase 3 — Home view and preloaded apps

> **The plan (p. 21):** "Home view and phone remote built to their boards: home view at 60fps, remote paired, clock/weather/photos/calendar live. Gate: usable home view driven entirely from the phone."

| | |
|---|---|
| Where | The Mac side first, then the glass. "Mac work and device work run side by side until Phase 3, where the built screens land on the glass" (p. 20). |
| Tracks | A (`apps/`, `packages/ui`, `packages/bridge`), D (`services/weather-proxy`), by folder, from CLAUDE.md. `remote/` is in no track's folder list (see [README](README.md#gaps-in-the-plan)). |
| Starts after | Mac side: Phase 0's gate. On the glass: Phase 2's gate (p. 20). |
| Unblocks | Phase 4 (p. 20). |

The rules every board follows, including "every action on a board must be reachable from the phone remote" (p. 13), are in [Rules every section follows](README.md#rules-every-section-follows).

## Mac side (no device)

The roadmap figure's Mac-side box lists "Home view, apps to the boards" and "Weather, catalog, order APIs" for Phases 3 to 5 (p. 20).

1. **Home view** (`apps/home`), built to its board: "13 round icons in rows of 4, 5 and 4; a rail with Apps, Store and Settings; page dots; black background" (p. 12). The stack: "Home view + apps | React + TypeScript" (p. 9). "The icons are original artwork" (p. 13). "A pixel-perfect clone of Apple's proprietary spring animations is an approximation, and we build our own motion in packages/ui rather than copy theirs. No Apple icons or screens ship on the device" (p. 14). "Code bases to borrow grid and paging mechanics from; the look comes from the board" (p. 13): ios-homescreen, the "primary fork candidate" (p. 25); iOS26, "a reference for structure and tokens, not a drop-in" (p. 14); HMLauncherView, "useful only as a behavior reference" (p. 14).
2. **App registry.** "each folder in apps/ builds to a static bundle. The home view is the shell; the other apps are routes/views it mounts" (p. 8). "They come preloaded because they ship inside the same bundle, not downloaded at runtime" (p. 8). "New apps are added by dropping a folder in apps/ and registering it with the home view's app registry: no edits to other apps" (p. 8).
3. **Preloaded apps.** "Preloaded apps ship inside the home bundle so they appear on boot: clock, weather, photos, calendar. The board's first page shows 13 sample apps; these four are built first, and the rest stay placeholders until the lineup is decided" (p. 14).
4. **Weather service.** "use the US National Weather Service API (api.weather.gov), the authoritative government feed, behind our weather-proxy service so we cache and normalize it" (p. 14). The service exposes an OpenAPI spec (CLAUDE.md). Backend services are "Python (FastAPI)": "Catalog, weather proxy, render proxy; quick to build, clean OpenAPI" (p. 10). FastAPI's version and Python floor, and whether `openapi.yaml` or the generated schema is the contract, are in [Phase 0](phase-0-groundwork.md).
5. **Phone remote** (`remote/`), built to its board: "Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume" (p. 13). The stack: "TypeScript PWA", "Same skills as the UI; installs to the phone home screen" (p. 10). "A small web app (PWA) the phone opens after pairing by QR. It sends navigation and input over a Control protocol (a typed WebSocket message set) to the glass. Because there is no touchscreen, this is the primary input, not an accessory" (p. 6).

## On the glass

6. **Install and run.** "Push the web bundle into the host's assets (or serve it from a device-local server)" (p. 18). "The prebuild happens entirely on the Mac; the device only receives signed artifacts" (p. 19); which route is used, and how a bundle served from a device-local server meets this, is open (see [Phase 2](phase-2-glass-host.md#not-settled-by-the-plan)). "The host boots full-screen into the home view on the glass" (p. 18).
7. **Connect and pair.** "bind the control channel to the trusted LAN so the phone can reach it" (p. 18). "The phone opens the remote PWA and pairs by scanning a QR shown on the mirror" (p. 18). Wi-Fi/BT carries "pairing, data feeds, LAN control, OTA": "the LAN is the control plane; design for offline too" (p. 11).
8. **Measure.** "Target 60fps for the home view" (p. 22), measured "on the 410E, not a fast laptop" (p. 22). Watch-outs from the hardware table: the SoC runs the "home view, app logic, orchestration" and is "weak; keep the main thread light, offload hot paths to Rust/WASM"; the GPU does "compositing the UI" and is "limited; measure fps" (p. 11). "GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question. Must be measured, not assumed" (p. 24).
9. **AirPlay tile, only if that test passed.** "the home view then gains an AirPlay tile in Phase 3" (p. 21). See [airplay-test.md](airplay-test.md).

## Gate

"usable home view driven entirely from the phone" (p. 21). The roadmap figure words it "usable home view, driven entirely from the phone" (p. 20).

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **ios-homescreen's code cannot be copied into this repo as it stands.** It has no license, so its code cannot be copied into this repo unless the author grants a license; GitHub users may still view and fork it. It also ships an iOS 14 wallpaper and Apple app icons, which CLAUDE.md forbids. ([WEB-05](../research/findings.md#web-05), [WEB-09](../research/findings.md#web-09))
- **iOS26 does not exist at the cited address.** The repository returns 404, has no archived copy, and no matching project was found. ([WEB-02](../research/findings.md#web-02))
- **HMLauncherView is abandoned, not archived.** Neither the cited fork nor its upstream is archived on GitHub; the upstream's own description says "[ABANDONED]", and its last push was in 2014. ([WEB-04](../research/findings.md#web-04))
- **Apple Weather does use NWS data.** Apple's own data-sources page lists the National Weather Service/NOAA, so "Apple's own weather does not run on NWS" (p. 14) is wrong. The choice of NWS is unaffected. ([BAK-02](../research/findings.md#bak-02))
- **NWS covers the United States only**, with its territories and adjacent waters; a London point returned 404. The plan states no location for the mirror. ([BAK-09](../research/findings.md#bak-09))

**Facts the build needs**

- ios-homescreen is Next.js 9 with React 16 and TypeScript 3.9, inactive since 2020, and its drag-and-drop library (react-beautiful-dnd) is archived and deprecated. ([WEB-06](../research/findings.md#web-06), [WEB-07](../research/findings.md#web-07), [WEB-08](../research/findings.md#web-08))
- HMLauncherView is Objective-C for iOS: a behaviour reference only. Its upstream is Apache-2.0; the cited fork has no license. ([WEB-11](../research/findings.md#web-11), [WEB-13](../research/findings.md#web-13))
- NWS API: every request needs a User-Agent that identifies the app; no key is required today, though an API-key scheme is being tested; the rate limit is unpublished and proxies hit it more often, so the proxy needs its cache and a retry path; the `/points` lookup should be re-queried periodically; the data is free to use, with conditions such as not implying NWS endorsement. ([BAK-03](../research/findings.md#bak-03), [BAK-04](../research/findings.md#bak-04), [BAK-05](../research/findings.md#bak-05), [BAK-06](../research/findings.md#bak-06), [BAK-07](../research/findings.md#bak-07), [BAK-08](../research/findings.md#bak-08))
- **Camera.** On stock firmware the only shown capture by an ordinary app made HOME is 160x120 through the legacy `android.hardware.Camera` API, with the CAMERA permission granted over ADB; neither upstream project reports capture at full resolution or 1080p on stock after the launcher is replaced. On lulu-mirror-software-only's rebuilt research image, software recording ran at about 23 fps, and image quality and startup still await acceptance. ([DEV-38](../research/findings.md#dev-38), [DEV-21](../research/findings.md#dev-21))
- For comparison, lululemon-mirror-repurpose controls the Mirror from a phone through an HTTP server on the device (port 8787), paired by a code shown on the glass. ([DEV-31](../research/findings.md#dev-31))
- The Mirror's Ethernet jack and its micro-USB port share one controller: plugging in USB drops the Ethernet link. ([DEV-09](../research/findings.md#dev-09))

**From the follow-up round**

- **Where the remote is served from.** Chrome offers to install a web app only over HTTPS, and the phone's microphone (`getUserMedia`) needs a secure context, so a plain-http page from the mirror's LAN address can do neither; on iOS 26 any site added to the Home Screen opens as a web app. Chrome's Local Network Access lets an HTTPS page open `ws://` to a private IP or `.local` name after the user grants a permission prompt, but Safari and Gecko still need `wss://` with a certificate the phone trusts. ([FUP2-01](../research/findings.md#fup2-01), [FUP2-03](../research/findings.md#fup2-03), [FUP2-05](../research/findings.md#fup2-05) with its verifier note, [FUP2-14](../research/findings.md#fup2-14))
- **Weather without a proxy.** api.weather.gov allows cross-origin requests from any origin and serves cacheable responses, so the web app can call NWS directly; the weather-proxy is optional today and stays the fallback if NWS moves to API keys. A direct call from the Kotlin host or the system WebView fails the certificate check on Android 6 (see [Phase 2](phase-2-glass-host.md#research-that-bears-on-this-section)). ([FUP1-24](../research/findings.md#fup1-24) with its verifier note, [FUP2-31](../research/findings.md#fup2-31))
- **Photos and calendar.** The plan names no source for either. Google's sign-in flow for devices without a keyboard or touchscreen allows only OpenID, Drive and YouTube scopes, not Calendar or Photos, and since March 31, 2025 the Photos Library API returns only media the app itself created. Whether photos means camera capture or a gallery is open, and decides whether this phase needs the camera. ([FUP2-18](../research/findings.md#fup2-18), [FUP2-19](../research/findings.md#fup2-19), [FUP2-20](../research/findings.md#fup2-20), [FUP2-21](../research/findings.md#fup2-21))
- **Voice.** Web Speech recognition is unsupported in Firefox for Android. Upstream runs a wake phrase and commands on-device with Vosk on a first-generation Mirror (about 125 MB, half of one core), measured beside its stock-WebView dashboard, so the headroom beside GeckoView is unmeasured. This phase builds the remote's Voice button to its board, but nothing defines what it does or which mic it uses. ([FUP1-39](../research/findings.md#fup1-39), [FUP1-40](../research/findings.md#fup1-40) and [FUP1-45](../research/findings.md#fup1-45), with their verifier notes)
- **Where the services run.** If NWS is called directly, the first service that needs an always-on host is catalog (unless it ships as static data), then the Tier 2 proxy; the plan names no production host. ([FUP1-29](../research/findings.md#fup1-29))
- **A missed 60fps gate.** No phase says what follows, and every engine option for API 23 is frozen at its last release, so a miss is a real possibility. ([FUP3-23](../research/findings.md#fup3-23))

## Not settled by the plan

- **First-page app lineup.** Open: "Your pick, before Phase 3" (p. 2).
- **"photos" and the board's "Gallery", and the camera.** The plan and the scaffold name the app photos (`apps/photos`, pp. 7, 14), and the hardware table lists the camera's uses as "Closet live overlay, photos app", with the watch-outs "fisheye needs undistort (Rust); 1080p30 cap; brightness/startup quirks reported" (p. 11). The live Home view board has no icon labelled "Photos"; its first page has one labelled "Gallery" (board read 2026-12-07). Neither the plan nor the board says whether Gallery is the photos app. The plan does not say what the photos app does with the camera; if it captures, it needs the camera frame capability (p. 6), the unassigned check "confirm your own app can open the OV5640 after the launcher is replaced" (p. 24; see [Phase 2](phase-2-glass-host.md#not-settled-by-the-plan)), and Track C, since "camera and mic are privacy-sensitive, so they are consumed on-device by Track C" (p. 11).
- **Data for photos and calendar.** Weather has a named source, the NWS API (p. 14); the plan names none for the photos and calendar apps, which this phase's gate needs "live" (p. 21).
- **How the home view mounts the other apps.** "Apps never import other apps" (CLAUDE.md), yet "The home view is the shell; the other apps are routes/views it mounts" (p. 8), and the home view is itself an app, `apps/home` (p. 7). A new app is registered "with the home view's app registry: no edits to other apps" (p. 8); the plan does not say where that registry lives so that registering does not edit `apps/home`. It also says "each folder in apps/ builds to a static bundle" (p. 8) and "Each app and service is independently buildable and deployable" (p. 9), while the preloaded apps "ship inside the same bundle" (p. 8) and the lean rule is "one web bundle" (p. 22).
- **If 60fps is missed.** The plan sets "Target 60fps for the home view" and calls the budget "gates, not aspirations" (p. 22); it does not say what follows if the home view misses it on the 410E.
- **Screens that are not drawn.** "Store and Settings screens are not drawn" (p. 12); for the remote, "Pairing screen is not drawn" (p. 13).
- **Voice, Play/pause and volume.** The remote board has "Back, Home, Play/pause and Voice" and "volume" (p. 13). The mics are for "wake + voice commands on the home view" and the speakers for "UI feedback, media, voice responses" (p. 11). No phase builds voice, and the plan does not say what Play/pause controls among the four preloaded apps.
- **Open Closet before Closet is built.** The remote board, built in Phase 3, has "Open Closet" (p. 13); Closet is built in "Phases 4 and 5" (p. 12). The plan's only rule on this is "Features land behind flags so an unfinished Closet cannot break the home view" (p. 9), with no flag mechanism or phase (see [Phase 0](phase-0-groundwork.md#not-settled-by-the-plan)).
