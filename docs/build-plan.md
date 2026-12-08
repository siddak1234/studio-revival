<!-- Markdown copy of build-plan.pdf (same folder). The text is the PDF's, unchanged. Lines that begin with "> [Figure" mark where the PDF has an image; they are the only additions. -->

# Studio Mirror Revival — Engineering Build Plan v2

Dec 7, 2026 · Dak

*Supersedes the earlier lighter draft. Built from confirmed teardowns and the active community revival projects; every factual claim is sourced in the Sources section and audited at the end.*

## Executive summary

The Mirror is an Android 6.0.1 device with no touchscreen. This is therefore a launcher-plus-apps project, not an operating-system build: we replace the home screen, drive it from a phone, and reuse an existing community revival for the low-level device work instead of rebuilding it.

Two buckets, kept honest:

- **Achievable now:** an Apple-style home view and preloaded apps (clock, weather, photos, calendar), controlled from a phone.
- **The frontier:** a realistic, real-time try-on. On this chip that is a hybrid (on-device tracking plus optional cloud render), not pure local photorealism.

**The one finding that reshapes the architecture:** the stock Android 6 WebView is far too old to run a modern React UI, and on an offline, logged-out unit it cannot be updated the normal way. So the plan does not assume "it's Android, just load a web app." We ship our own web engine with the app. This is covered in its own section and it drives the stack choices.

**Designs and the Apple question, as they stand:** six design boards exist, with every mirror screen at the panel's native 1080x1920 (see Designs). The mirror's own home view uses original icons. Apple's real interface reaches the glass only from an Apple device over AirPlay, an optional route that waits on five on-device checks (see AirPlay route). Apple now sells its own smart display, Apple HomeView, which has no App Store (see Apple HomeView).

Guiding rule, per your direction: start from the hardware we actually own, confirm its real limits on the device, and only then decide what to add.

## Decisions and open questions

Three calls need your answer, two wait on the device and three are settled.

| Question | Where it stands | Status | Settled by |
|---|---|---|---|
| First-page app lineup | The 13 apps on the home view board are sample content | Open | Your pick, before Phase 3 |
| Store behind Closet | The board carries [YOUR STORE] and [PRICE] placeholders | Open | Your pick, before Phase 5 |
| Apple device for the AirPlay test | iPhone, iPad or Vision Pro; each lands differently on the panel | Open | Your pick, before the test |
| Which unit this plan targets | Gen 1: Qualcomm board, Android 6.0.1, no touchscreen | Needs a device test | Phase 1 reads the board |
| Apple's own interface on the glass | Only as a live AirPlay feed from an Apple device you own | Needs a device test | The five AirPlay checks |
| How the UI runs | A web UI in a bundled engine (GeckoView), not the stock WebView | Decided | Speed is measured in Phase 2 |
| Home view look | Round original icons in rows of 4, 5 and 4 on black; no Apple artwork on the device | Decided | The design boards |
| Try-on realism | Tier 1 live overlay on the device; Tier 2 photoreal as an opt-in cloud render | Decided | Frame rate is measured in Phase 4 |

## Apple HomeView and what it changes

Apple HomeView is Apple's 7-inch smart display, on sale since November 13, 2026 at $299 ([Apple Newsroom](https://www.apple.com/newsroom/2026/10/meet-apple-homeview-a-new-way-to-enjoy-entertainment-and-manage-the-home/)). This project's home view is a separate idea on different hardware, so the two are compared once here.

| | Apple HomeView | This build |
|---|---|---|
| Display | 7-inch (Apple); 1088 x 1088 px ([Wikipedia](https://en.wikipedia.org/wiki/HomeView)) | 40-inch mirror, 1080 x 1920 px portrait |
| Software | HomeView software 27.2 (Apple); based on tvOS (Wikipedia) | Android 6.0.1 with our own launcher |
| Apps on the device | Apple's own apps; no App Store ([Macworld](https://macworld.com/article/3261804/homeview-and-third-party-apps-what-works-what-doesnt-and-what-we-dont-know.html)) | Our own bundled apps, added by folder |
| Outside apps | CarPlay audio and video apps, streamed from a paired iPhone (Macworld) | Any app we build, including a camera try-on |
| AirPlay | Receives from iPhone and iPad ([Apple Support](https://support.apple.com/102661)) | Receives only if a third-party receiver passes the test |

- **Naming.** In this plan "home view" is the mirror's launcher and "Apple HomeView" is the product.
- **The pitch.** A camera try-on app has no route onto HomeView today: it has no App Store, and outside apps are limited to CarPlay audio and video. Closet is a concept for this class of device, shown on hardware you own.
- **Sharing it with Apple.** Apple's policy says it does not accept or consider unsolicited ideas, and that anything submitted becomes Apple's property without compensation ([Unsolicited Idea Submission Policy](https://www.apple.com/legal/intellectual-property/policies/ideas.html)). Read it before sending anything; product feedback goes through apple.com/feedback.
- **Not a source for the mirror.** No documented feature sends HomeView's own screen to another display (Apple's pages, read 7 Dec 2026), so its interface cannot be fed to the glass.

## Hardware we're working with

Two generations exist, and they are not interchangeable. Gen 1 is a Qualcomm board running Android 6; Gen 2 is an NXP board running Android 10 ([lemon.glass](https://lemon.glass/)). This plan targets **Gen 1**, the generation the mature revival projects support. Confirm which you have before anything else (step 1 of the roadmap).

Confirmed Gen 1 specs, from an independent teardown ([mdthats.me](https://mdthats.me/projects/lululemon-smart-mirror-p1/)) and the revival projects:

| Component | Part | Notes |
|---|---|---|
| SoC | Qualcomm Snapdragon 410E (APQ8016E) | 4x Cortex-A53 @ 1.2 GHz; modest, budget around it |
| Platform ID | product `mirror`, device `msm8916_64` | Android 6.0.1, build IFC-6309-2.0-MIR |
| Display | Samsung LTI400HN01 | 40-inch, 1920x1080 SVA, mounted portrait (render 1080x1920) |
| Camera | OmniVision OV5640 | 5 MP, up to 2592x1944, 1080p30, fisheye lens |
| Microphones | 2-mic array + CX20921 | far-field voice processor |
| Speakers | 2x, downward-facing | TI TPA3116D2 Class-D amp |
| Wi-Fi / BT | Qualcomm WCN3660B | |
| Power | MP118TX supply | 24V/12V/5V rails (inferred, not measured) |
| Touch | none | control is from phone or computer |

The stock software is dead: Lululemon no longer allows new accounts, so without an existing login the factory app stops at a loading screen ([mdthats.me](https://mdthats.me/projects/lululemon-smart-mirror-p1/)). Repurposing is the only way to make the unit do anything, which is what makes this a right-to-repair exercise on hardware you own rather than anything touching their services.

## The Android-6 WebView problem (read this before choosing the stack)

The instinct is "it's Android, so run a full-screen web app." The catch: on Android 5-6, the WebView and Chrome are separate apps, each with its own copy of the engine, and the WebView is a separately updatable system component ([Chromium WebView docs](https://chromium.googlesource.com/chromium/src/+/278fd13f92cd28348c76ddda3e47dbf94de7d8fa/android_webview/docs/webview-providers.md)). A Mirror that has been offline and logged out since discontinuation is stuck on a ~2016-era WebView that cannot be refreshed through the Play Store. A modern React/TypeScript bundle will not reliably run in it.

**The fix: ship our own engine, do not depend on the device's WebView.** Options, best first:

1. **GeckoView** (Mozilla): a self-contained, standards-compliant web engine you bundle with your app, so the engine you test is the engine that runs ([GeckoView docs](https://firefox-source-docs.mozilla.org/mobile/android/geckoview/index.html)). Preferred for a long-lived, predictable target.
2. **Sideload an updated WebView provider APK** onto the device (`com.android.webview`) so the system WebView is current. Lighter, but the engine then lives on the device rather than in our app.
3. **Crosswalk** historically bundled a modern Chromium WebView back to old Android ([Chromium blog, 2014](https://blog.chromium.org/2014/09/now-with-faster-dev-workflow-and-modern.html)). **Unverified / likely unsuitable:** the project was archived years ago and I would not build new work on it; listed only for completeness.

This decision cascades into the stack section. We design against a known, bundled engine so the UI behaves identically in dev and on the glass.

## Device access and the ownership frame

This is your own, discontinued hardware with dead servers. The goal is to make it useful again, not to reach anything of Lululemon's. Access is through **ADB**, Android's standard developer bridge, not a server breach.

**Do not reinvent the low-level work.** Two mature projects already handle identification, provisioning, and recovery; we build on them and treat their docs as the source of truth for anything device-specific:

- [lulu-mirror-software-only](https://github.com/Onemoremichael/lulu-mirror-software-only) is the cleanest entry point. Its tooling is read-only until you opt in: `doctor`, `devices`, `inspect`, and `verify` do not reboot, unlock, erase, or flash. It confirmed a working Android 6.0.1 unit with Launcher3, authorized ADB, Wi-Fi, speakers, and microphone.
- [lululemon-mirror-repurpose](https://github.com/TimStewartJ/lululemon-mirror-repurpose) ships a full replacement home app, phone web controls, and signed OTA with rollback (Apache-2.0).

**What we rely on, stated plainly:** the unit keeps its original signed bootloader and firmware; full bootloader unlock and root are not established, and recovery may need physical access to an internal USB port or buttons. It is not a remote one-click process. We plan for the sanctioned path (authorized ADB plus setting our launcher as the default HOME) and leave anything lower-level to the upstream projects' own instructions, run by you on your own device. Their scripts refuse mismatched boards on purpose, so the first action is identification, never flashing.

## System architecture

Three layers, connected by two contracts. The contracts are the whole point: they let the tracks below be built in parallel and swapped out without touching each other.

- **The glass (display host).** A thin Android app that boots our bundled web engine full-screen (see the WebView section) and loads the home-view web bundle. It exposes a single local **Capability API** (camera frame, mic, display, storage, speaker) over a local interface. The web UI never calls Android directly; it calls the Capability API. Swap GeckoView for an updated WebView, or the whole host, and the UI is unaffected.
- **The web app (home view + apps).** Pure web (React/TypeScript). Renders the launcher and every app at 1080x1920. Talks to the Capability API for device features and to the backend services for data. Knows nothing about Android.
- **The phone remote.** A small web app (PWA) the phone opens after pairing by QR. It sends navigation and input over a **Control protocol** (a typed WebSocket message set) to the glass. Because there is no touchscreen, this is the primary input, not an accessory.

Data and heavy compute sit behind these: backend services for weather and catalog, and the vision pipeline for try-on. Everything crosses a named boundary, so a change on one side is contained.

## Repository scaffold

One monorepo, workspaces by concern. Apps compose shared packages; they never import each other. Services and native code are isolated behind the contracts.

```text
studio-revival/
  apps/                      # each independently buildable, no cross-app imports
    home/                    # the launcher / home view (React + TS)
    clock/
    weather/
    photos/
    calendar/
    closet/                  # the try-on app
  packages/                  # shared, deduplicated building blocks
    ui/                      # design system: Apple-like tokens, components, motion
    bridge/                  # Capability API + Control protocol clients (typed)
    vision/                  # pose + segmentation wrapper (TS over WASM)
    config/                  # shared tsconfig, lint, formatting
  services/                  # backend, each a deployable unit
    catalog/                 # garment / inventory API (Python, FastAPI)
    tryon/                   # photoreal render proxy (Python)
    weather-proxy/           # caches + normalizes NWS
  native/
    rust/                    # perf-critical: image pipeline, local device agent
  device/
    glass-host/              # Android HOME app: bundled engine + Capability API (Kotlin)
    provisioning/            # thin wrappers over upstream tools; vendors no exploits
  remote/                    # phone PWA remote
  tooling/
    preview/                 # device-accurate 1080x1920 harness
    visual-regression/
  docs/
    design/                  # exported boards (PNG, 1080x1920): the visual spec
  CLAUDE.md                  # bootstrap for a fresh Claude session (see its section)
  AGENTS.md
  README.md
```

**Where apps live and how they load:** each folder in `apps/` builds to a static bundle. The home view is the shell; the other apps are routes/views it mounts. They come preloaded because they ship inside the same bundle, not downloaded at runtime. New apps are added by dropping a folder in `apps/` and registering it with the home view's app registry: no edits to other apps.

## Parallel work tracks

Four tracks run at once. None blocks another, because each depends only on a contract, not on another track's internals. Three of the four need no Mirror at all to start.

| Track | Scope | Needs the device? | Depends on |
|---|---|---|---|
| A. UI / web | Home view, apps, Closet UI, design system | No (use the 1080x1920 preview) | `bridge` + `ui` contracts |
| B. Device / platform | glass-host, bundled engine, Capability API, provisioning, OTA, AirPlay receiver test | Yes | upstream projects |
| C. Vision / ML | Pose + segmentation, try-on overlay, cloud render proxy | No (develop on Mac webcam) | `vision` contract |
| D. Backend / data | Weather proxy, catalog/inventory, order webhook | No | service API specs |

**How they stay unblocked:** Track A builds against a mock Capability API and mock services, so it runs fully on a Mac before any device exists. Track C develops against a laptop webcam and the same `vision` interface it will expose on-device. Track B can bring up the glass-host with a "hello world" web page long before the real UI is ready. Track D ships services behind OpenAPI specs that A and C consume. Integration is continuous because the seams were defined first.

**Critical path:** only Track B needs the physical unit, and only its later steps. So the sequence is: define the contracts, then run A/C/D in parallel on the Mac while B does identification and bring-up on the device, then integrate.

## Engineering principles

These are the rules that keep the phases from corrupting each other as the codebase grows.

- **Decoupled by contract.** Every boundary is a typed interface: the Capability API, the Control protocol, the service OpenAPI specs, the `vision` interface. Code on one side depends on the contract, never on the other side's implementation. The UI cannot call Android; it calls a capability. This is what makes the tracks parallelizable.
- **Deduplicated.** One design system (`packages/ui`), one weather client, one vision wrapper, one bridge client. Apps compose them. If a value or component appears twice, it moves into a package. No copy-paste between apps.
- **Phase isolation.** Each app and service is independently buildable and deployable. Features land behind flags so an unfinished Closet cannot break the home view. No app imports another app; shared code only flows through `packages/`. A failed try-on experiment is deleted by removing one folder and one registry line.
- **Local-first, cloud-optional.** Camera and pose run on-device for privacy and latency; the network is used only for the optional photoreal render and for data feeds. The device works with no internet beyond those.
- **No secrets in the repo; owner-signed builds.** Keys live outside version control. OTA accepts only release-signed builds and rolls back on a failed health check, so a bad push cannot brick the unit.
- **Reproducible and lean.** Pinned toolchains, a single package manager, no dependency added without a measured reason. Native code (Rust) enters only when a profiled bottleneck justifies it, not by default.

## Languages and the lean stack

Lean means the right tool per layer, not one language everywhere. Rewriting the UI in Rust for its own sake would be the opposite of lean.

| Layer | Language / tool | Why here |
|---|---|---|
| Home view + apps | React + TypeScript | Fast iteration, huge ecosystem, forkable iOS-style bases exist; the display is the natural home of web |
| Shared UI | TypeScript design system | One source of tokens, components, motion; consumed by every app |
| Phone remote | TypeScript PWA | Same skills as the UI; installs to the phone home screen |
| glass-host | Kotlin | Native Android HOME app: bundles the engine, owns the Capability API, sets default HOME |
| Perf-critical native | Rust | Image undistort, frame pipeline, local device agent; compiled to WASM for the browser or JNI for Android |
| Vision / ML | TypeScript + MediaPipe (WASM), Python for training/offline | Pose + segmentation run in the web layer via WASM; Python only off-device |
| Backend services | Python (FastAPI) | Catalog, weather proxy, render proxy; quick to build, clean OpenAPI |
| Try-on render (optional) | Python + a hosted model | Only the photoreal frame render, off-device |

**Where Rust genuinely earns its place:** the camera undistort (the OV5640 is a fisheye), the per-frame image pipeline feeding the overlay, and a small, robust local device agent. These are hot paths on a modest chip where native speed and tight memory matter. Everything else stays in the higher-level language that fits it.

## Using the on-device hardware

Each piece of silicon maps to a capability exposed through the Capability API. Nothing in the UI touches these directly.

| Hardware | What it is | How we use it | Watch-outs |
|---|---|---|---|
| SoC (Snapdragon 410E, 4x A53 @1.2GHz) | the compute budget | home view, app logic, orchestration | weak; keep the main thread light, offload hot paths to Rust/WASM |
| GPU (Adreno 306, integrated) | rendering + ML delegate | compositing the UI, MediaPipe GPU delegate for pose | limited; measure fps, prefer the `lite` models |
| Camera (OV5640, 5MP fisheye) | the "mirror sees you" input | Closet live overlay, photos app | fisheye needs undistort (Rust); 1080p30 cap; brightness/startup quirks reported |
| Mics (2-mic array + CX20921) | far-field voice | wake + voice commands on the home view | far-field processor present but lightly used in stock; validate capture |
| Speakers (2x via TPA3116D2) | audio out | UI feedback, media, voice responses | downward-facing; tune levels |
| Display (LTI400HN01, 40in 1080p portrait) | the glass | full-screen render target at 1080x1920 | native panel is landscape, mounted portrait; rotate in the host |
| Wi-Fi/BT (WCN3660B) | connectivity | pairing, data feeds, LAN control, OTA | the LAN is the control plane; design for offline too |

**The pattern:** camera and mic are privacy-sensitive, so they are consumed on-device by Track C and never leave the unit except for the one optional cloud render the user explicitly triggers. The Capability API gates every access, so you can audit exactly what each app can reach.

## Designs

Six boards are the visual spec for this build, with every mirror screen drawn at the panel's native 1080 x 1920 px. They live on the [Studio Mirror design canvas](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa); each name below opens its board.

> [Figure, PDF page 12: renders of the Home view, Closet and Phone remote boards. See build-plan.pdf for the image; the live boards are linked in the table below.]

*Home view, Closet and phone remote, rendered from the boards on 7 Dec 2026. The live boards are the source of truth.*

| Board | Size (px) | What it specifies | Built in | Still open |
|---|---|---|---|---|
| [Home view](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Main) | 1080 x 1920 | 13 round icons in rows of 4, 5 and 4; a rail with Apps, Store and Settings; page dots; black background | Phase 3 | App lineup; Store and Settings screens are not drawn |
| [Closet](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Closet) | 1080 x 1920 | Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order | Phases 4 and 5 | [YOUR STORE] and [PRICE] |
| [Phone remote](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Remote) | 390 x 844 | Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume | Phase 3 | Pairing screen is not drawn |
| [AirPlay: iPhone](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPhone) | 1080 x 1920 | Where an iPhone's screen lands: an 883 x 1920 strip | AirPlay test | Receiver untested |
| [AirPlay: Vision Pro](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayHeadset) | 1080 x 1920 | Where a Vision Pro view lands: a 1080 x 608 band | AirPlay test | 16:9 feed is assumed |
| [AirPlay: signal path](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPath) | 1080 x 1500 | Apple device, receiver app, panel, and the five checks | AirPlay test | Checks not yet run |

Four rules the glass imposes on every board:

- **Black is mirror.** The panel adds light and cannot darken the reflection, so backgrounds are pure black and nothing is drawn as an overlay on the reflected room. The Closet camera view is a framed video area for that reason.
- **No touch.** The glass has no touchscreen, so every action on a board must be reachable from the phone remote.
- **Native pixels.** Boards are drawn at 1080 x 1920, so a built screen can be compared with its board pixel for pixel.
- **Original artwork only.** Icons and layouts on the device are original; no Apple icons or screens ship in the build.

## Home view and preloaded apps

The home view is designed: 13 round icons in rows of 4, 5 and 4 on a black panel, a three-item rail on the left and page dots (see Designs). The icons are original artwork, and the black around them emits no light, so the glass stays a mirror there.

**Code bases to borrow grid and paging mechanics from; the look comes from the board:**

- [ios-homescreen](https://github.com/erickbogarin/ios-homescreen): a React iOS-style springboard with grid, pages, and drag-and-drop. The cleanest starting point for our web-first approach.
- [iOS26](https://github.com/OpenJawCode/iOS26): a more complete iOS "Liquid Glass" springboard with dock, folders, and Control Center, built on a tokenized design system. It assumes a rooted phone, so treat it as a reference for structure and tokens, not a drop-in.
- [HMLauncherView](https://github.com/xxhp/hmlauncherview): an older springboard component, useful only as a behavior reference (archived).

**Honest scope:** a convincing Apple feel is realistic. A pixel-perfect clone of Apple's proprietary spring animations is an approximation, and we build our own motion in `packages/ui` rather than copy theirs. No Apple icons or screens ship on the device.

**Preloaded apps** ship inside the home bundle so they appear on boot: clock, weather, photos, calendar. The board's first page shows 13 sample apps; these four are built first, and the rest stay placeholders until the lineup is decided. For weather, use the **US National Weather Service API** ([api.weather.gov](https://api.weather.gov/)), the authoritative government feed, behind our `weather-proxy` service so we cache and normalize it. Note Apple's own weather does not run on NWS, so we are using the national source directly rather than imitating Apple's data pipe.

## The Closet try-on

The hard part, and where similar projects overpromise. It splits into two tiers.

| Tier | How it runs | Realism | Cost / latency | Fit for this chip |
|---|---|---|---|---|
| 1 - Live overlay | On-device pose + segmentation, garment painted onto the live feed | Augmented, sticker-like | Free, aims for real-time | Plausible; must measure fps on the 410E |
| 2 - Photoreal | Diffusion / VITON-style render, or a real-time cloud service | Photorealistic | Seconds per frame, or cloud GPU + bandwidth + a privacy tradeoff | Not local on this chip |

**Tier 1 tooling:** [MediaPipe Tasks](https://developers.google.com/edge/mediapipe) runs pose landmarking and segmentation on-device, in the web layer via WASM with an optional GPU delegate, and does not send the camera to any server. The web package is `@mediapipe/tasks-vision` with the `lite` pose model. Reference try-on builds: [Drape](https://github.com/Eren-Ozcan/drape) (MediaPipe) and [Meta-Closet](https://github.com/Yuvan-1166/Meta-Closet) (VITON-HD).

**Tier 2 tooling:** a hosted render such as [Decart](https://github.com/DecartAI/tryon-examples) for the photoreal pass on a single captured frame.

**The realistic path is a hybrid:** Tier 1 gives the live "it follows me" feel; when the shopper wants the photoreal look, capture one frame and send it to Tier 2. The "bring it to me" / order action is simple e-commerce once a garment and image are chosen. Treat Tier 2 as opt-in per use, since it is the only step that leaves the device.

## Add-on compute

**An Arduino will not help the try-on.** It is a microcontroller for sensors, motors, and LEDs, with no GPU or neural engine, so it cannot run vision models. It is the wrong tool for AR inference, and I would not put it in the vision path.

If the on-device chip cannot carry Tier 1 smoothly after measurement, the add-ons that actually move the needle are:

- **An external AI accelerator** (for example a USB NPU/TPU such as a Google Coral), if the device can host and power it.
- **Offloading to a tethered mini-PC or a phone on the LAN** that runs the heavy render and streams the result back to the glass. This fits the architecture cleanly: it is just another provider behind the `vision` contract.

Arduino's legitimate role here is peripheral only: a presence sensor to wake the mirror, or ambient lighting. Useful, but kept out of the compute path. Context: Qualcomm is now shipping an on-device AI mirror with modular third-party agents, so the category is real and trending toward local inference, which validates the local-first direction even though that is new hardware, not ours.

## AirPlay route: a real Apple device on the glass

An Apple device can send its own screen to the mirror over AirPlay, which is the only way Apple's real interface appears on the glass. The route is optional and unproven: it needs a third-party receiver app on Android 6.0.1 and has not been run on the unit.

> [Figure, PDF page 16: renders of the AirPlay: iPhone, AirPlay: Vision Pro and AirPlay: signal path boards. See build-plan.pdf for the image; the live boards are linked in the Designs table.]

*Where each feed lands on the panel, and the path it takes, rendered from the boards on 7 Dec 2026.*

**What each source puts on the panel**

| Source | What arrives | Size on the 1080 x 1920 panel | Stays mirror | Basis |
|---|---|---|---|---|
| iPhone or iPad, screen mirroring | The device's own Home Screen and apps | 883 x 1920 px strip, for an iPhone 17 screen of 1206 x 2622 px | 98 px on each side | [Apple Support](https://support.apple.com/102661), [iPhone 17 specs](https://www.apple.com/qa/iphone-17/specs/), fit-to-panel math |
| Vision Pro, view mirroring | "Your view", at up to 1080p | 1080 x 608 px band, if the feed is 16:9 | 656 px above and below | [Apple Support](https://support.apple.com/en-al/119944); 16:9 is an assumption |

Both sources need the mirror on the same Wi-Fi network as the Apple device (Apple Support, both pages). Inside the feed, whatever the device sends as black should also stay mirror, so a black wallpaper leaves the room showing behind the icons. Apple's Vision Pro page does not say whether the room is part of the feed; the board assumes it is, which makes that band lit video.

**Receiver candidates**

The mirror has no AirPlay receiver of its own, so one is installed as a separate app. The two forks that declare Android 6.0 are the first to try.

| Receiver | Kind | Declared minimum Android | How to get it | Notes |
|---|---|---|---|---|
| [airplay-tv-receiver](https://github.com/Jheenz/airplay-tv-receiver) | Open source, GPL-3.0 fork | 6.0 (API 23) | Release APK, a debug-signed preview | Its author tested one Mi TV |
| [android-airplay-server, eoleedi fork](https://github.com/eoleedi/android-airplay-server) | Open source, GPL-3.0 fork | 6.0 (API 23) | Build from source | Builds for arm64-v8a, armeabi-v7a and x86_64 |
| [AirScreen](https://www.apkmirror.com/apk/ionitech/airscreen-airplay-miracast/) | Commercial, closed source | Not confirmed by its vendor; APK listings show builds from 4.4+ up to 7.0+ | Google Play | Receives AirPlay, Cast and DLNA |
| [android-airplay-server](https://github.com/jqssun/android-airplay-server) | Open source, GPL-3.0, built on UxPlay | 7.0+ (README copy of 31 Oct 2026) | Google Play, F-Droid, GitHub | Above this unit's Android as last read |

The three open-source builds share one code base: mirroring is decoded as H.264 or H.265 through Android's MediaCodec, and DRM-protected video is not supported (their READMEs). The Snapdragon 410E is listed for H.264 at 1080p and 30 fps ([CNX Software](https://www.cnx-software.com/2016/09/29/qualcomm-is-finally-open-for-business-with-snapdragon-410e-and-600e-processors-for-embedded-iot-applications/)), so cap the receiver at 1080p and 30 fps first. The receiver stays its own installed app; none of its GPL code is copied into `glass-host`.

**Test on the unit**, after Phase 1, once ADB is authorized:

1. From Phase 1's readout, note the SDK level (expect 23), the ABI list and the screen density; they decide which APK build fits.
2. Get one receiver from its own project page, review it, and install it: `adb install` `path_to_apk`.
3. Start the receiver on the mirror over ADB with `am start`, using the package and activity names from its manifest.
4. Put the Apple device on the same Wi-Fi, start screen mirroring on it and pick the mirror from its device list ([Apple's steps](https://support.apple.com/102661)).
5. Run the five checks below and keep a photo of the glass as the record.

**The gate: five checks**

- The receiver installs and opens on Android 6.0.1.
- The mirror appears in the Apple device's screen-mirroring list.
- The feed is drawn upright on the portrait panel.
- Motion stays smooth at 1080p and 30 fps on the Snapdragon 410E.
- Black areas of the feed still read as mirror on the glass.

If all five pass, the home view gains one tile that opens the receiver, through one new capability in `glass-host`; nothing else in the plan moves. If any fails, the route is dropped.

## End-to-end run and deploy flow

From a clean Mac to a running mirror:

1. **Develop (Mac).** `pnpm dev` serves the home view locally; the `tooling/preview` harness frames it at exactly 1080x1920 so you audit the real aspect on the laptop. Track C runs pose/overlay against the Mac webcam. Services run locally via Docker. No device needed.
2. **Build.** `pnpm build` produces the static web bundle; `wasm-pack` builds the Rust pipeline to WASM; Gradle builds `glass-host` (the Android HOME app with the bundled engine) to an owner-signed APK.
3. **Identify (device, once).** Run the upstream `inspect` / `verify` tools to confirm the board and that ADB is authorized. Gate: board confirmed, read-only.
4. **Connect.** ADB over USB first; then bind the control channel to the trusted LAN so the phone can reach it.
5. **Install.** Push the web bundle into the host's assets (or serve it from a device-local server); install the `glass-host` APK; set it as Android's default HOME via the sanctioned flow.
6. **Run.** The host boots full-screen into the home view on the glass. The phone opens the remote PWA and pairs by scanning a QR shown on the mirror.
7. **Update.** Ship new versions through the OTA supervisor, which accepts only release-signed builds, health-checks them, and rolls back on failure.

The prebuild happens entirely on the Mac; the device only receives signed artifacts. That keeps the risky, iterative work off the hardware and the hardware on known-good releases.

## Phased roadmap

Each phase has a gate it must pass before the next depends on it.

> [Figure, PDF page 20: roadmap diagram. Its text, transcribed from the image in the order the diagram reads:]
>
> **Seven gated phases; the AirPlay test branches off after device access**
> Boxes are phases and diamonds are gates. The left column needs no Mirror; everything else needs the unit.
>
> *On the Mac, no device needed*
> - Phase 0 · Groundwork: Monorepo, CLAUDE.md, design system, contracts and mocks
>   - gate: contracts and mocks frozen
> - Phases 3 to 5, Mac side: Home view, apps to the boards / Closet UI, overlay on a webcam / Weather, catalog, order APIs
>
> *On the Mirror*
> - Phase 1 · Identify and access: Confirm Gen 1 and the exact board with the read-only tools / Get ADB authorized; nothing is flashed
>   - gate: real specs read off the unit
> - Phase 2 · Glass host: Bundled engine loads a placeholder page as HOME
>   - gate: full screen, survives reboot
> - AirPlay test (optional), on a dashed branch from Phase 1's gate: A receiver app shows a live Apple device screen
>   - gate: all five checks pass, then a tile in Phase 3
>
> *Across both columns, in order*
> - Phase 3 · Home view and preloaded apps, on the glass: Built screens meet the device: home view at 60fps, remote paired, four apps live
>   - gate: usable home view, driven entirely from the phone
> - Phase 4 · Closet and Tier 1 try-on: Wardrobe browse and a live camera view with a pose and segmentation overlay of one garment
>   - gate: overlay tracks acceptably on the 410E
> - Phase 5 · Photoreal hybrid and order: Opt-in cloud render of one captured frame; bring-to-me and order actions
>   - gate: end to end from pick to order
> - Phase 6 · Harden: Visual regression, measured performance budget, OTA with rollback, docs
>   - gate: a bad build cannot brick the unit

roadmap · 7 phases, 8 gates, 1 optional branch

Read it top down: Mac work and device work run side by side until Phase 3, where the built screens land on the glass. The AirPlay test hangs off Phase 1's gate and blocks nothing.

1. **Phase 0 - Groundwork (no device).** Scaffold the monorepo, write `CLAUDE.md`, pin toolchains, stand up the design system, define the Capability API / Control protocol / service specs. Gate: contracts frozen, mocks in place, `pnpm dev` runs the shell on the Mac.
2. **Phase 1 - Identify and access (device).** Confirm Gen 1 and the exact board with the upstream read-only tools; get ADB authorized. Gate: real specs read off the device; nothing flashed.
3. **Phase 2 - Glass host.** Build `glass-host` with the bundled engine; load a placeholder page; set as default HOME. Gate: our engine renders full-screen at 1080x1920 and survives reboot.
4. **Phase 3 - Home view + preloaded apps.** Home view and phone remote built to their boards: home view at 60fps, remote paired, clock/weather/photos/calendar live. Gate: usable home view driven entirely from the phone.
5. **Phase 4 - Closet + Tier 1.** Closet built to its board: wardrobe browse and a live camera view with a pose+segmentation overlay of one garment; measure fps on-device. Gate: overlay tracks acceptably on the 410E.
6. **Phase 5 - Photoreal hybrid + order.** Opt-in Tier 2 cloud render on a captured frame; "bring to me"/order action. Gate: end-to-end from pick to order.
7. **Phase 6 - Harden.** Visual-regression suite, measured perf budget, OTA with rollback, docs. Gate: a bad build cannot brick the unit.

**AirPlay test (optional, device).** Runs any time after Phase 1's gate and blocks nothing: install one receiver and run the five checks in the AirPlay route section. Gate: all five pass on the unit; the home view then gains an AirPlay tile in Phase 3.

Phases 0, plus the Mac side of 3-5, run in parallel with Phase 1-2 on the device. Phases 0-3 are the achievable core; 4-5 are the frontier, and Phase 1's reading tells you how far the frontier really is.

## Testing and audit strategy

Because the UI is web and the boundaries are typed, quality can be locked cheaply and proven.

- **Visual regression at device resolution.** Snapshot the home view and every app at 1080x1920; any unintended pixel change fails the build. This is how you prove it renders exactly as designed before it reaches the glass. The first baselines are the design boards, exported at 1080x1920.
- **Contract tests at every boundary.** The Capability API, Control protocol, and service specs each get conformance tests, so a change on one side that breaks the contract fails CI, not the device.
- **Performance budget, measured on the device.** Target 60fps for the home view; measured fps for Tier 1 try-on; a memory ceiling taken from the real unit. These are gates, not aspirations, and they run on the 410E, not a fast laptop.
- **Safe delivery.** Everything ships through signed OTA with rollback.
- **A fresh-eyes audit.** Before each phase closes, a reviewer who did not write the code checks it against the contracts and the gate. For this document, that audit is the final section.

Lean discipline: one web bundle, no native code until a profiler names the bottleneck, no dependency without a reason.

## CLAUDE.md bootstrap

Drop this at the repo root. A fresh Claude session reads it on startup and knows what to do first, the conventions, and the hard boundaries. Copy-paste ready:

```markdown
# Studio Revival - Agent Bootstrap

You are working on an owner-controlled revival of a discontinued lululemon
Studio Mirror (Gen 1: Qualcomm APQ8016, Android 6.0.1, no touchscreen).
This is right-to-repair on hardware the owner possesses. Do not attempt to
reach any lululemon/Peloton service. Device-level unlock/flash steps are the
upstream projects' responsibility and the owner's to run; do not vendor or
author exploit code here.

## First, orient (do this before coding)
1. Read /docs/build-plan.md (this plan) and this file fully.
2. Run `pnpm install` then `pnpm dev` to confirm the home view renders on
   the 1080x1920 preview harness. No device is required for most work.
3. Check which track you are on (see below). Stay inside its folders.

## Architecture (do not cross these lines)
- UI never calls Android. It calls the Capability API via packages/bridge.
- Apps never import other apps. Shared code lives in packages/ only.
- Services expose OpenAPI specs in services/<name>/openapi.yaml. Consume the
  spec, never the implementation.
- The glass renders a BUNDLED web engine (GeckoView), NOT the device
  WebView. Never assume the stock Android 6 WebView can run the UI.

## Tracks and their folders
- A UI/web .......... apps/, packages/ui, packages/bridge
- B device/platform . device/
- C vision/ML ....... packages/vision, native/rust
- D backend/data .... services/

## Conventions
- Package manager: pnpm. Language: TypeScript (strict). Native: Rust.
- Target render surface: 1080x1920 portrait. Always test at this size.
- Rust only for profiled hot paths (camera undistort, frame pipeline).
- No secrets in the repo. Builds are owner-signed. OTA only, with rollback.
- Every new app: add a folder in apps/ and register it in the home app
  registry. Touch no other app.
- Screens are built to the design boards exported in docs/design/ (PNG at
  1080x1920). Compare against them; do not restyle from memory.
- No Apple icons, screens or other Apple artwork in this repo. Apple's UI may
  appear on the glass only as a live AirPlay feed from a real Apple device.
- The AirPlay receiver is a separate third-party app. Never vendor its code.

## Commands
- `pnpm dev`            start the home view + mock Capability API + preview
- `pnpm build`         build all web bundles
- `pnpm test`          unit + contract tests
- `pnpm test:visual`   visual regression at 1080x1920
- `pnpm wasm`          build native/rust to WASM
- `pnpm host:build`    build the Kotlin glass-host APK (owner-signed)

## Definition of done for a change
- Lives in the right track's folders only.
- Crosses boundaries only through a typed contract.
- Passes unit, contract, and visual-regression tests.
- No new dependency without a one-line reason in the PR.
```

Pair it with an `AGENTS.md` that points other tools here, and keep the plan itself in `/docs/build-plan.md` so the bootstrap can reference it.

## Risks and unverified items

Confirm these on the real device before committing to them. Each is flagged because it is not yet established, not because it is known bad.

- **Your unit's generation and exact board.** Gen 1 vs Gen 2 changes everything. Unverified until you run the upstream identify tools. This is Phase 1 and it gates the rest.
- **Bundled-engine performance on the 410E.** GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question. Must be measured, not assumed.
- **ADB authorization without a touchscreen.** The upstream projects document a no-touchscreen ADB authorization flow, but the exact steps on your unit are unconfirmed until tried; recovery may need physical access to an internal USB port or buttons.
- **Camera access to a third-party app.** Preview, photos, and software-encoded video are reported working on a research image with brightness/startup limits; confirm your own app can open the OV5640 after the launcher is replaced.
- **Real-time photoreal try-on on-device.** Established as not feasible on this chip. Treat Tier 2 as cloud/hybrid only.
- **"Exactly like Apple."** The mirror's own screens use original icons and motion, and no Apple artwork ships. Apple's real interface appears only as a live AirPlay feed from an Apple device, if the receiver test passes.
- **Upstream projects are community, unofficial work.** Review the code before running anything that writes to the device; they distribute no proprietary firmware, and a checksum does not prove redistribution rights.
- **AirPlay receiver on Android 6.0.1.** Untested on the unit. Two open-source forks declare Android 6.0 support, but neither states a test on this board. AirPlay receivers are unofficial implementations, so an Apple update can break them.
- **Feed sizes on the panel.** The 883 x 1920 strip and the 1080 x 608 band are fit-to-panel math. How a receiver scales and rotates the feed on this portrait-mounted panel is unknown until the test.
- **Vision Pro feed.** Its 16:9 shape and whether the room is part of the feed are assumptions; Apple states only "up to 1080p" and that mirroring shares your view.
- **Apple HomeView facts.** Taken from launch-period sources as read on 7 Dec 2026; its software and app rules may change.

*As-of date is on the byline. Hardware figures are from public teardowns and are approximate until read off your device.*

## Sources

**Revival and repair projects (build on these):**

- [lululemon-mirror-repurpose](https://github.com/TimStewartJ/lululemon-mirror-repurpose) - replacement home app, phone web controls, signed OTA with rollback; Apache-2.0. Confirms SoC generation, Android 6.0.1, FCast, Media3.
- [lulu-mirror-software-only](https://github.com/Onemoremichael/lulu-mirror-software-only) - read-only identify/inspect/verify tooling; confirmed working Android 6.0.1 unit with ADB, Wi-Fi, speakers, mic, camera.
- [lemon.glass](https://lemon.glass/) - hub of guides and projects; documents the two generations (Gen 1 Qualcomm/Android 6, Gen 2 NXP/Android 10).
- [mdthats.me teardown](https://mdthats.me/projects/lululemon-smart-mirror-p1/) - the detailed hardware teardown: SoC, display, camera, mics, speakers, power.

**UI / design bases:**

- [ios-homescreen](https://github.com/erickbogarin/ios-homescreen) - React iOS springboard (primary fork candidate).
- [iOS26](https://github.com/OpenJawCode/iOS26) - iOS "Liquid Glass" springboard reference.
- [HMLauncherView](https://github.com/xxhp/hmlauncherview) - older springboard behavior reference.

**Engine / platform:**

- [GeckoView](https://firefox-source-docs.mozilla.org/mobile/android/geckoview/index.html) - bundled web engine.
- [Chromium WebView providers](https://chromium.googlesource.com/chromium/src/+/278fd13f92cd28348c76ddda3e47dbf94de7d8fa/android_webview/docs/webview-providers.md) - why the stock Android 6 WebView is a problem.

**Vision / try-on:**

- [MediaPipe Tasks](https://developers.google.com/edge/mediapipe) - on-device pose + segmentation, web/WASM.
- [Drape](https://github.com/Eren-Ozcan/drape), [Meta-Closet](https://github.com/Yuvan-1166/Meta-Closet), [Decart](https://github.com/DecartAI/tryon-examples) - try-on references.

**Data:**

- [National Weather Service API](https://api.weather.gov/) - authoritative US weather feed.

**AirPlay route:**

- [Use AirPlay to stream video or mirror the screen of your iPhone or iPad](https://support.apple.com/102661) - Apple Support: AirPlay targets and the same Wi-Fi rule.
- [Mirror your Apple Vision Pro to another device](https://support.apple.com/en-al/119944) - Apple Support: target devices, up to 1080p, same Wi-Fi.
- [iPhone 17 Technical Specifications](https://www.apple.com/qa/iphone-17/specs/) - 2622-by-1206-pixel display.
- [airplay-tv-receiver](https://github.com/Jheenz/airplay-tv-receiver), [android-airplay-server (eoleedi fork)](https://github.com/eoleedi/android-airplay-server), [android-airplay-server](https://github.com/jqssun/android-airplay-server) - open-source receivers: declared Android minimums, codecs, limits.
- [AirScreen on APKMirror](https://www.apkmirror.com/apk/ionitech/airscreen-airplay-miracast/) - description and version history.
- [CNX Software on the Snapdragon 410E](https://www.cnx-software.com/2016/09/29/qualcomm-is-finally-open-for-business-with-snapdragon-410e-and-600e-processors-for-embedded-iot-applications/) - H.264 playback at 1080p and 30 fps.
- [Android Debug Bridge](https://developer.android.com/tools/adb) - `adb install` and `am start`.

**Apple HomeView:**

- [Meet Apple HomeView](https://www.apple.com/newsroom/2026/10/meet-apple-homeview-a-new-way-to-enjoy-entertainment-and-manage-the-home/) - Apple Newsroom, 13 Oct 2026: display, software, apps, price, dates.
- [HomeView](https://en.wikipedia.org/wiki/HomeView) - Wikipedia: 1088 x 1088 display, tvOS base, CarPlay route for outside apps.
- [HomeView and third-party apps](https://macworld.com/article/3261804/homeview-and-third-party-apps-what-works-what-doesnt-and-what-we-dont-know.html) - Macworld, 16 Oct 2026: no app store; CarPlay audio and video apps only.
- [Unsolicited Idea Submission Policy](https://www.apple.com/legal/intellectual-property/policies/ideas.html) - Apple.

**Designs:**

- [Studio Mirror design canvas](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa) - the six boards.

## Build audit

I audited every factual claim in this plan against the fetched sources. Three categories: confirmed, inferred (flagged), and unknown. No claim is presented as confirmed unless a source states it.

**Confirmed by sources:** SoC (Snapdragon 410E / APQ8016E, 4x A53 @1.2GHz); Android 6.0.1 and build ID; display panel model and 1920x1080; camera OV5640 5MP fisheye; 2-mic array + CX20921; 2 speakers + TPA3116D2; no touchscreen; stock software dead without an account; two hardware generations; Android-6 WebView being separate from Chrome and a separately updatable component; GeckoView being a bundled, self-contained engine; MediaPipe running on-device without sending data to Google; the two upstream projects' scope and the read-only nature of the identify tooling; recovery possibly needing physical access; AirPlay targets and the same Wi-Fi rule; Vision Pro mirroring at up to 1080p; the iPhone 17 screen at 2622x1206; Apple HomeView's price, dates, 7-inch display and lack of an App Store; each receiver's declared minimum Android; H.264 at 1080p and 30 fps for the Snapdragon 410E.

**Inferred, and flagged as such (not from a fetched source):**

- **Display orientation "portrait."** The teardown does not state orientation; the panel is natively landscape 1920x1080. "Mounted portrait, render 1080x1920" rests on product descriptions of the Mirror, not the teardown. Verify on your unit.
- **GPU "Adreno 306."** Inferred from the known SoC, not stated in the fetched teardown. Correct for an APQ8016 to the best of my knowledge, but confirm with `dumpsys`.
- **"~2016-era WebView" / cannot be updated offline.** A reasoned inference from how WebView versioning and Play updates work plus the unit being logged-out and offline. Not a measured fact; confirm the installed WebView version on-device.
- **Feed sizes on the panel.** 883 x 1920 and 1080 x 608 come from fit-to-panel math, not from Apple or a receiver's documentation.
- **Vision Pro feed shape and content.** 16:9, and the room being part of the feed, are assumptions.
- **"Black stays mirror" for a video feed.** Follows from how the panel works; not measured on the glass.
- **Apple HomeView cannot send its screen out.** Rests on no such feature appearing in the pages read, not on a statement by Apple.

**Unknown / deliberately omitted:** RAM and storage (the teardown could not identify the memory package, and the software-only project does not state RAM, so no figure is given here); exact power-rail values (vendor-inferred, not measured); whether your specific unit is Gen 1 at all; whether any AirPlay receiver runs on this unit; the unit's ABI list and screen density; AirScreen's minimum Android as stated by its vendor.

**Correctness note per your standing preference:** I did not fill any of these gaps with a plausible-sounding number. Where a spec was not in a source, it is marked inferred or left blank, and the Risks section lists what must be read off the device before you rely on it.
