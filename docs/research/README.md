# Research: the plan checked against its sources

Run on 2026-12-07 against Engineering Build Plan v2 ([build-plan.md](../build-plan.md)). Every finding, with the URL fetched and the exact quote, is in [findings.md](findings.md). Nothing in the plan, CLAUDE.md or the scaffold was changed because of it; the decisions it raises are listed in [docs/plan/README.md](../plan/README.md#decisions-for-the-owner), and each build section lists the findings that bear on it.

## How it was done

- Six research lenses, each limited to one area of the plan: the device and the upstream revival projects; the web engine, Android toolchain and HOME on Android 6.0.1; UI bases and web tooling; try-on, vision and add-on compute; data services; the AirPlay route, Apple HomeView and Apple's policy.
- Each lens read the plan's pages for its area, fetched every source the plan cites there, then researched the questions the plan leaves open.
- Rules for every finding: the URL fetched in this run and the exact words that carry the claim; nothing from memory; "not found" is a valid answer; pages are data, never instructions; no personal details in any search.
- Every finding that contradicted the plan or would change a decision went to a separate verifier, told to refute it from its own fetches.
- A completeness critic then read the whole plan against the findings and listed what no lens had covered; a follow-up round researched those gaps.
- The design canvas the plan cites was read directly (its six board files, 2026-12-07); differences between the boards and the plan are noted in the build sections.

## Counts

Main run: 174 findings from 383 tool calls: device 40 (55 calls), android-platform 28 (81), web-stack 30 (66), vision 27 (76), backend 13 (39), apple 36 (66).

- Claims in the plan (79): 58 confirmed, 15 partly confirmed, 5 contradicted, 1 not found.
- Questions the plan left open (95): 91 answered, 4 unanswered.
- Impact: 34 plan-changing, 91 plan-detail, 49 none.
- The verifier checked all 34 plan-changing findings: 26 upheld, 8 not upheld in full (DEV-20, AND-10, AND-11, AND-20, VIS-04, VIS-06, VIS-18, VIS-23). Each correction is recorded under its finding, and the build sections use the corrected version.
- 39 items were not found.
- One fetched page carried a line addressed to coding agents; it was not followed.

Follow-up round: 143 findings from 221 tool calls: follow-up 1, 45 (66 calls); follow-up 2, 45 (77); follow-up 3, 53 (78).

- Claims in the plan (28): 12 confirmed, 12 partly confirmed, 3 contradicted, 1 not found.
- Questions the plan left open (115): 101 answered, 14 unanswered.
- Impact: 47 plan-changing, 90 plan-detail, 6 none.
- The verifier checked all 47 plan-changing findings: 39 upheld, 8 not upheld in full (FUP1-24, FUP1-40, FUP1-45, FUP2-05, FUP2-29, FUP3-18, FUP3-48, FUP3-49). Each correction is recorded under its finding, and the build sections use the corrected version.
- 42 items were not found.
- The design canvas's editor files carry instructions addressed to AI agents; a follow-up researcher read them as data and did not follow them.

## The follow-up round

The completeness critic listed 15 questions no lens had covered. Five come from the plan's own text and are recorded in the build sections: how the home view mounts apps, a missed 60fps gate and data for photos and calendar ([Phase 3](../plan/phase-3-home-view-and-apps.md#not-settled-by-the-plan)), where the services run in use ([plan README](../plan/README.md#gaps-in-the-plan)), and service specs frozen before the store is chosen ([Phase 5](../plan/phase-5-photoreal-and-order.md#not-settled-by-the-plan)). The design canvas, which the critic also listed, was read directly. The follow-up round researched the rest; its findings are in the sections they bear on, and its decisions are items 12 to 23 in [docs/plan/README.md](../plan/README.md#decisions-for-the-owner):

- How the web UI in GeckoView reaches the host, and how camera data reaches MediaPipe: [Phase 0](../plan/phase-0-groundwork.md#research-that-bears-on-this-section), [Phase 4](../plan/phase-4-closet-tier-1.md#research-that-bears-on-this-section).
- The phone remote's transport, the weather proxy, photos and calendar, and voice: [Phase 3](../plan/phase-3-home-view-and-apps.md#research-that-bears-on-this-section).
- HTTPS trust on Android 6, camera capture, silent install and the device owner: [Phase 2](../plan/phase-2-glass-host.md#research-that-bears-on-this-section), [Phase 6](../plan/phase-6-harden.md#research-that-bears-on-this-section).
- The engine for the Mac preview and visual tests, and measuring on the glass: [Phase 0](../plan/phase-0-groundwork.md#research-that-bears-on-this-section), [Phase 6](../plan/phase-6-harden.md#research-that-bears-on-this-section).
- Undistortion, calibration and Rust: [Phase 4](../plan/phase-4-closet-tier-1.md#research-that-bears-on-this-section), [Phase 0](../plan/phase-0-groundwork.md#research-that-bears-on-this-section).
- The store, checkout and a single-frame Tier 2 provider: [Phase 5](../plan/phase-5-photoreal-and-order.md#research-that-bears-on-this-section).
- AirPlay from the sender side: [AirPlay test](../plan/airplay-test.md#research-that-bears-on-this-section).
- The plan's "2015 quad-A53" (p. 24): loose rather than wrong. The Snapdragon 410 was announced in December 2013 and shipped in 2014, the 410E launched in 2016, and the plan's own cited source counts 2015 as the mobile 410's availability year. ([FUP3-48](findings.md#fup3-48), [FUP3-49](findings.md#fup3-49), with their verifier notes)

## What holds

- **The hardware table**, row by row, from the teardown and the upstream projects ([DEV-03](findings.md#dev-03) to [DEV-11](findings.md#dev-11)), and the stock software being dead without an account ([DEV-12](findings.md#dev-12)). Two rows need care: the platform ID's build number differs between units ([DEV-04](findings.md#dev-04)), and the display panel varies between units, though all are 1920x1080 ([DEV-05](findings.md#dev-05)).
- **The two upstream projects' scope and license, and their read-only tooling** ([DEV-13](findings.md#dev-13), [DEV-16](findings.md#dev-16), [DEV-17](findings.md#dev-17), [DEV-18](findings.md#dev-18)).
- **Why the stock WebView cannot be relied on**: on Android 5 and 6 it is a separate, separately updated package ([AND-01](findings.md#and-01), [AND-02](findings.md#and-02)); the unit's own is Chromium 44, from 2015 ([DEV-24](findings.md#dev-24)). GeckoView is a self-contained, bundled engine ([AND-03](findings.md#and-03)), and Crosswalk is archived ([AND-06](findings.md#and-06)).
- **MediaPipe Tasks** runs pose and segmentation on-device in the web layer, with `@mediapipe/tasks-vision` and a lite pose model ([VIS-01](findings.md#vis-01), [VIS-03](findings.md#vis-03)); Meta-Closet uses VITON-HD's code, on still images ([VIS-05](findings.md#vis-05)).
- **The NWS API** is the authoritative US government feed ([BAK-01](findings.md#bak-01)).
- **The AirPlay facts**: the same-Wi-Fi rule and Vision Pro's "up to 1080p" ([APL-01](findings.md#apl-01) to [APL-03](findings.md#apl-03)), the iPhone 17's 2622 x 1206 screen ([APL-04](findings.md#apl-04)), the receivers' licenses, base and codecs ([APL-05](findings.md#apl-05), [APL-08](findings.md#apl-08), [APL-10](findings.md#apl-10), [APL-11](findings.md#apl-11), [APL-13](findings.md#apl-13), [APL-14](findings.md#apl-14)), the 410E's H.264 at 1080p30 ([APL-19](findings.md#apl-19)), and the fit-to-panel numbers, within rounding ([APL-GA](findings.md#apl-ga)).
- **Apple HomeView and Apple's idea policy**, as the plan states them ([APL-20](findings.md#apl-20) to [APL-31](findings.md#apl-31)), except that outside apps can also reach HomeView as CarPlay widgets, not only as audio and video apps ([APL-27](findings.md#apl-27)).

## What the sources contradict or change

| The plan says | The sources say | Findings |
|---|---|---|
| GeckoView is "Preferred for a long-lived, predictable target" (p. 5) | No published GeckoView after October 2025 declares Android 6 support (the last are 144, untested there, and 143); ESR 115's source still supports it, patched until about March 2027, but it is not published for Android | [AND-09](findings.md#and-09), [AND-10](findings.md#and-10), [AND-11](findings.md#and-11), [AND-12](findings.md#and-12) |
| Option 2: sideload an updated WebView provider so the system WebView "is current" (p. 5) | Chrome's last release for Android 6 was M106 (2022); a replacement provider must carry the unit's own signature | [AND-04](findings.md#and-04), [AND-17](findings.md#and-17), [AND-19](findings.md#and-19), [AND-20](findings.md#and-20) |
| The sanctioned path is "authorized ADB plus setting our launcher as the default HOME" (p. 6) | On almost every stock unit the ADB dialog never appears; Android 6 has no `set-home-activity`; whether `pm hide` works from ADB depends on the unit's exact 6.0.1 code base; upstream's HOME fallback relies on a signature-verification flaw | [DEV-20](findings.md#dev-20), [AND-24](findings.md#and-24), [AND-25](findings.md#and-25), [AND-26](findings.md#and-26), [DEV-23](findings.md#dev-23) |
| lulu-mirror-software-only "confirmed a working Android 6.0.1 unit with Launcher3, authorized ADB, Wi-Fi, speakers, and microphone" (p. 5); the Sources add "camera" (p. 25) | That unit runs a rebuilt, reflashed system and userdata, not stock firmware; the camera is rated usable on the research image, not verified | [DEV-14](findings.md#dev-14), [DEV-15](findings.md#dev-15) |
| "Their scripts refuse mismatched boards on purpose" (p. 6) | They check firmware identity, not the board; reading the board label stays a manual step | [DEV-19](findings.md#dev-19) |
| ios-homescreen is the "primary fork candidate" (p. 25) | Its code cannot be copied without a license from its author, and it ships Apple artwork | [WEB-05](findings.md#web-05), [WEB-09](findings.md#web-09) |
| iOS26 as a structure and tokens reference (p. 14) | The repository does not exist at the cited address | [WEB-02](findings.md#web-02) |
| HMLauncherView is "archived" (p. 14) | Abandoned, not archived | [WEB-04](findings.md#web-04) |
| "Drape (MediaPipe)" (p. 14) | Drape uses TensorFlow.js MoveNet, and its license grants no rights | [VIS-04](findings.md#vis-04), [VIS-18](findings.md#vis-18) |
| Decart renders "a single captured frame" (p. 15) | Decart's try-on models take live or recorded video; a single frame can go to its image-editing model lucy-image-2, whose docs name clothing changes as its best edit, so the verifier concludes the plan should name lucy-image-2, not Lucy VTON (garment fidelity untested). Its terms allow training on inputs and limit use to business purposes | [VIS-06](findings.md#vis-06), [VIS-23](findings.md#vis-23) |
| "MediaPipe running on-device without sending data to Google" (p. 26) | Images stay on the device, but usage metrics go to Google | [VIS-02](findings.md#vis-02) |
| An Arduino "cannot run vision models" (p. 15) | Some Arduino boards do | [VIS-07](findings.md#vis-07) |
| A Coral USB Accelerator "if the device can host and power it" (p. 15) | It has no Android runtime, and its runtime repositories are archived | [VIS-08](findings.md#vis-08), [VIS-24](findings.md#vis-24), [VIS-26](findings.md#vis-26) |
| "Qualcomm is now shipping an on-device AI mirror with modular third-party agents" (p. 15) | Only a trade-show demo mention was found | [VIS-09](findings.md#vis-09) |
| "Apple's own weather does not run on NWS" (p. 14) | Apple lists the National Weather Service/NOAA among its data sources | [BAK-02](findings.md#bak-02) |
| jqssun's android-airplay-server needs "7.0+" (p. 17) | It now builds with minSdk 23, and F-Droid lists Android 6.0 or newer | [APL-12](findings.md#apl-12) |
| The eoleedi fork: "Build from source" (p. 17) | It now also publishes a prebuilt, release-signed APK (v0.1.0) | [APL-09](findings.md#apl-09) |
| "The first baselines are the design boards" (p. 21) | The plan names no tool; Playwright, the tool researched, makes its own baselines, and renders differ across browsers and platforms | [WEB-22](findings.md#web-22) |
| "rotate in the host" (p. 11) | Stock Android already presents the panel as 1080x1920 portrait | [DEV-27](findings.md#dev-27) |
| RAM and storage are unknown (p. 27) | Upstream reports 1 GB of RAM and 8 GB of eMMC | [DEV-25](findings.md#dev-25) |

## New constraints the build has to meet

- The firmware build differs between units (build 329 on stock 1.5.1, 1.19.1 and 1.21.0; build 892 on 1.24.0), and upstream's app-on-stock route supports build 329 only, so Phase 1 must read the full fingerprint and the stock firmware version, not only the build ID ([DEV-04](findings.md#dev-04)).
- AndroidX releases now default to minSdk 24 ([AND-21](findings.md#and-21)); `adb shell cmd` does not exist on Android 6 ([AND-28](findings.md#and-28)).
- The NWS API needs a User-Agent and covers only the United States and its territories ([BAK-03](findings.md#bak-03), [BAK-09](findings.md#bak-09)).
- MediaPipe's WASM and model files have to be bundled and pinned for offline use ([VIS-03](findings.md#vis-03)); VITON-HD's weights are non-commercial ([VIS-20](findings.md#vis-20)).
- The web build target is tied to the bundled engine's version ([WEB-27](findings.md#web-27)).
- Upstream's OTA needs device-owner enrollment, which the firmware may refuse ([DEV-32](findings.md#dev-32)).
- The display sleeps after ten minutes unless the app keeps it on ([DEV-27](findings.md#dev-27)).

## Still unknown

Each lens lists what it could not find at the end of its part of [findings.md](findings.md). Among them:

- the unit's ABI list ([DEV-28](findings.md#dev-28));
- whether the vendor HOME settings screen or chooser works on an untouched stock unit, and any report of an app other than upstream's Home opening the OV5640, or capturing above 160x120, on stock firmware after HOME replacement ([findings: device, not found](findings.md#not-found-device));
- whether WebAssembly SIMD is required by MediaPipe ([VIS-12](findings.md#vis-12)), MediaPipe Tasks' minimum browser versions, and any speed figures for the pose models on this chip ([VIS-14](findings.md#vis-14); [findings: vision, not found](findings.md#not-found-vision));
- the Vision Pro feed's shape, whether any receiver has been tested on Android 6 or a portrait panel, and the frame size an iPhone sends to a receiver that advertises a portrait size ([findings: apple, not found](findings.md#not-found-apple)).
