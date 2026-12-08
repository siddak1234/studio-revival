# Phase 2 — Glass host

> **The plan (p. 21):** "Build glass-host with the bundled engine; load a placeholder page; set as default HOME. Gate: our engine renders full-screen at 1080x1920 and survives reboot."

| | |
|---|---|
| Where | Built on the Mac, run on the Mirror. |
| Track | B (`device/glass-host`, by folder, from CLAUDE.md). |
| Starts after | Phase 1's gate (p. 20). |
| Unblocks | Phase 3 on the glass (p. 20). |

## Work, from the plan

1. **Build `glass-host`.** "A thin Android app that boots our bundled web engine full-screen (see the WebView section) and loads the home-view web bundle" (p. 6). In Kotlin: "Native Android HOME app: bundles the engine, owns the Capability API, sets default HOME" (p. 10).
2. **Bundle the engine, not the stock WebView.** Decided: "A web UI in a bundled engine (GeckoView), not the stock WebView" (p. 2). The plan ranks GeckoView first, sideloading an updated WebView provider second, and lists Crosswalk "only for completeness" (p. 5). The reason given: "We design against a known, bundled engine so the UI behaves identically in dev and on the glass" (p. 5). "Swap GeckoView for an updated WebView, or the whole host, and the UI is unaffected" (p. 6).
3. **Build an owner-signed APK.** "Gradle builds glass-host (the Android HOME app with the bundled engine) to an owner-signed APK" (p. 18). "Keys live outside version control" (p. 9).
4. **Load a placeholder page.** "Track B can bring up the glass-host with a "hello world" web page long before the real UI is ready" (p. 8).
5. **Rotate in the host.** "native panel is landscape, mounted portrait; rotate in the host" (p. 11).
6. **Install and set as default HOME.** "install the glass-host APK; set it as Android's default HOME via the sanctioned flow" (p. 18). The sanctioned path is "authorized ADB plus setting our launcher as the default HOME" (p. 6).
7. **Measure the engine's speed.** "Speed is measured in Phase 2" (p. 2). "GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question. Must be measured, not assumed" (p. 24).

## Gate

"our engine renders full-screen at 1080x1920 and survives reboot" (p. 21). The roadmap figure words it "full screen, survives reboot" (p. 20).

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **No GeckoView published after October 2025 declares support for Android 6.** Current GeckoView requires Android 8.0 (min SDK 26); Firefox 143 was the last Firefox release for Android 7 and earlier. The newest GeckoView artifact that still declares Android 5-6 support is 144.0.20251027123126, but Mozilla did not ship Firefox 144 to Android 7 or earlier, so 144 has to be tested on the unit, with 143.0.20251003115653 as the fallback. Either way the engine stops getting fixes in October 2025. In source, the ESR 115 line still supports Android 5-6 and is patched until about March 2027, but no ESR GeckoView is published, so using it means building GeckoView from 2023-era source; ESR 140 has ended, and ESR 153 requires Android 8.0. This is not "a long-lived, predictable target" (p. 5). ([AND-09](../research/findings.md#and-09), [AND-10](../research/findings.md#and-10), [AND-11](../research/findings.md#and-11), [AND-12](../research/findings.md#and-12), with the verifier notes on AND-10 and AND-11)
- **An updated system WebView (option 2) is not available.** Chrome M106 was the last release for Android 6.0. On Android 5 and 6 the provider is a single package named by the framework (`com.android.webview` in AOSP 6.0.1), provider switching exists only from Android 7, and a sideloaded replacement must carry the same signature as the preinstalled one. So "Swap GeckoView for an updated WebView" (p. 6) has no current WebView to swap in. ([AND-04](../research/findings.md#and-04), [AND-17](../research/findings.md#and-17), [AND-19](../research/findings.md#and-19), [AND-20](../research/findings.md#and-20))
- **The engine pin also fixes the web build target.** The plan names no bundler or build target. Vite 8's default target expects Firefox 114 or Chrome 111 or later; even its lowest target needs Firefox 67 or Chrome 64, and older engines need `@vitejs/plugin-legacy`, which emits legacy chunks with polyfills. So the engine version this phase pins and the web build target ([Phase 0](phase-0-groundwork.md)) have to be pinned together. ([WEB-27](../research/findings.md#web-27), [WEB-28](../research/findings.md#web-28))
- **Setting default HOME over ADB.** `set-home-activity` does not exist before Android 7, in `pm` or `cmd`; `pm disable-user` on the stock launcher should fail from a non-root shell on 6.0.x; whether `pm hide` works depends on the unit's exact 6.0.1 code base (read in [Phase 1](phase-1-identify-and-access.md)). ([AND-24](../research/findings.md#and-24), [AND-25](../research/findings.md#and-25), [AND-26](../research/findings.md#and-26))
- **How upstream sets HOME.** lululemon-mirror-repurpose opens the HOME settings screen (or answers the HOME chooser with "Always") through scrcpy; an app cannot make itself HOME. It warns that the vendor image may not expose a usable HOME settings screen, and its only fallback is an optional "System Helper" installed through "a device-specific signature-verification flaw", which must be restored to the factory APK before any reboot. The factory launcher stays installed as a second HOME and can put its setup screen over the dashboard; Mirror Home runs a foreground watchdog and kills the launcher's idle process to stop this. No source shows the vendor HOME selection screen or chooser working on an untouched stock unit, and upstream's guide has not been clean-room tested from one. CLAUDE.md says "Device-level unlock/flash steps are the upstream projects' responsibility and the owner's to run; do not vendor or author exploit code here"; whether that fallback is acceptable is the owner's call. ([DEV-23](../research/findings.md#dev-23); [findings, device: not found](../research/findings.md#not-found-device))
- **AndroidX now defaults to minSdk 24** for new releases, so a minSdk-23 `glass-host` has to pin AndroidX versions released before the change and gate upgrades. ([AND-21](../research/findings.md#and-21))

**Facts the build needs**

- GeckoView artifacts: group `org.mozilla.geckoview` on maven.mozilla.org, with per-ABI variants, and no ESR artifact. The multi-ABI `geckoview` artifact carries arm64-v8a, armeabi-v7a, x86 and x86_64; pick the per-ABI artifact once Phase 1 reads the unit's ABI list, which the plan lists as unknown (p. 27) and no upstream doc gives. The consuming app must compile with Java 17. ([AND-14](../research/findings.md#and-14), [AND-15](../research/findings.md#and-15), [AND-16](../research/findings.md#and-16), [DEV-28](../research/findings.md#dev-28))
- The latest stable AndroidX core, appcompat and activity still declare min SDK 23; Compose UI must stay on 1.12.x. The AGP 9.0.0, 9.4.0 and 9.5.0 release notes state no minSdk floor. ([AND-22](../research/findings.md#and-22), [AND-23](../research/findings.md#and-23))
- With a single enabled HOME app, Android 6 picks it with no chooser; with two, the chooser offers "Always". Answering it with `input keyevent` over ADB is plausible but unverified. ([AND-27](../research/findings.md#and-27))
- **No rotation may be needed.** On stock firmware Android already presents the panel as 1080x1920 portrait, and lululemon-mirror-repurpose's Home only declares portrait. Confirm on the unit before building "rotate in the host" (p. 11). ([DEV-27](../research/findings.md#dev-27))
- **The screen sleeps unless the app holds it on.** The Mirror tells Android it is not on mains power, so by factory default the display turns off after ten minutes unless a window asks to keep it on. ([DEV-27](../research/findings.md#dev-27))
- **The stock WebView is Chromium 44** (44.0.2403), a 2015 engine. ([DEV-24](../research/findings.md#dev-24))
- **Upstream's working Home app** builds with AGP 8.8.2, Gradle 8.12, compileSdk 35 and minSdk 23, in Java with no Kotlin or Compose, and draws its dashboard in the stock WebView. Neither upstream project tests a bundled GeckoView. ([DEV-29](../research/findings.md#dev-29), [DEV-30](../research/findings.md#dev-30))
- **Camera.** Upstream's Home, an ordinary APK made HOME on stock, opens the camera through the legacy `android.hardware.Camera` API at 160x120; the CAMERA permission has to be granted without a touchscreen (`adb install -r -g` or `pm grant`). Neither upstream project reports an app capturing above 160x120 on stock firmware after the launcher is replaced. ([DEV-38](../research/findings.md#dev-38))
- **Memory:** 1 GB of RAM and a 128 MB per-app heap, as reported upstream. ([DEV-25](../research/findings.md#dev-25))

**From the follow-up round**

- **Prove camera capture in this phase.** No gate opens the camera from our app before Phase 4: Phase 1 is read-only and this phase loads a placeholder page. Upstream's capture on stock uses the smallest preview size and the lowest frame rate. The finding suggests a capture check in this gate (GeckoView capture in glass-host at the Closet's target size, fps logged) to surface the limit early. ([FUP1-08](../research/findings.md#fup1-08))
- **HTTPS trust on Android 6.** Android before 7.1.1 does not trust Let's Encrypt's ISRG Root X1, and the cross-sign that kept such devices working was retired in 2024. api.weather.gov's chain ends at ISRG Root X1, so direct HTTPS to NWS from glass-host or from the system WebView fails, and an updated WebView still checks certificates with Android's verifier. GeckoView has its own verifier. The OTA host's certificate faces the same question. ([FUP2-29](../research/findings.md#fup2-29) with its verifier note, [FUP2-31](../research/findings.md#fup2-31), [FUP2-34](../research/findings.md#fup2-34))
- **Silent install and the single device owner.** On API 23 a non-root app installs silently only as device owner, enrolled with `adb shell dpm set-device-owner`. Android 6.0.1 allows one device owner, and enrollment needs a unit with no accounts and no extra users, so glass-host's updater and upstream's supervisor cannot both hold it; the choice has to be made before this phase's provisioning. ([FUP1-34](../research/findings.md#fup1-34), [FUP1-35](../research/findings.md#fup1-35))
- **The promised speed check.** The decisions table says a Phase 2 speed measurement settles the engine choice, but this gate tests only full-screen rendering and surviving a reboot. ([FUP3-22](../research/findings.md#fup3-22))

## Not settled by the plan

- **What "speed" is measured here, and against what number.** The plan sets "Target 60fps for the home view" (p. 22), which Phase 3 checks; it names no measure or threshold for Phase 2.
- **How the web bundle reaches the host.** "Push the web bundle into the host's assets (or serve it from a device-local server)" (p. 18) leaves both open. The plan also says "The prebuild happens entirely on the Mac; the device only receives signed artifacts" (p. 19); it does not say how a bundle served from a device-local server meets that.
- **Which capabilities the host implements, and when.** The host "owns the Capability API" (p. 10), which covers "camera frame, mic, display, storage, speaker" (p. 6). The plan does not say which of these each phase needs on the device.
- **Camera access after the launcher is replaced.** "confirm your own app can open the OV5640 after the launcher is replaced" (p. 24). This first becomes testable once `glass-host` is HOME; the plan does not assign the check to a phase. Phase 4 depends on it, and so does Phase 3's photos app as the plan describes it: the hardware table lists the camera's uses as "Closet live overlay, photos app" (p. 11), and photos is a Phase 3 preloaded app (p. 14).
