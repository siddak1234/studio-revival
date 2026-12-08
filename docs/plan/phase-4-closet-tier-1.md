# Phase 4 — Closet and Tier 1 try-on

> **The plan (p. 21):** "Closet built to its board: wardrobe browse and a live camera view with a pose+segmentation overlay of one garment; measure fps on-device. Gate: overlay tracks acceptably on the 410E."

| | |
|---|---|
| Where | The Mac side first, then the glass (p. 20). |
| Tracks | A (`apps/closet`), C (`packages/vision`, `native/rust`), by folder, from CLAUDE.md; D (`services/catalog`), whose phase the plan does not name (see item 6). |
| Starts after | Mac side: Phase 0's gate. On the glass: Phase 3's gate (p. 20). |
| Unblocks | Phase 5 (p. 20). |

The rules every board follows are in [Rules every section follows](README.md#rules-every-section-follows): every Closet control must be "reachable from the phone remote" (p. 13), which is "the primary input, not an accessory" (p. 6), and whose board has "Open Closet" (p. 13).

## Mac side (no device)

The roadmap figure's Mac-side box lists "Closet UI, overlay on a webcam" and "Weather, catalog, order APIs" for Phases 3 to 5 (p. 20). The section opens: "The hard part, and where similar projects overpromise" (p. 14).

1. **Closet UI** (`apps/closet`), built to its board: "Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order" (p. 12). "The Closet camera view is a framed video area" (p. 13), because the panel cannot darken the reflection.
2. **Behind a flag.** "Features land behind flags so an unfinished Closet cannot break the home view" (p. 9). "A failed try-on experiment is deleted by removing one folder and one registry line" (p. 9). The plan gives no flag mechanism or phase; see [Phase 0](phase-0-groundwork.md#not-settled-by-the-plan).
3. **Vision** (`packages/vision`): "pose + segmentation wrapper (TS over WASM)" (p. 7). The stack table's Vision / ML row: "TypeScript + MediaPipe (WASM), Python for training/offline"; "Python only off-device" (p. 10). "MediaPipe Tasks runs pose landmarking and segmentation on-device, in the web layer via WASM with an optional GPU delegate, and does not send the camera to any server. The web package is @mediapipe/tasks-vision with the lite pose model" (p. 14).
4. **Develop on the webcam.** "Track C develops against a laptop webcam and the same vision interface it will expose on-device" (p. 8).
5. **Tier 1 overlay.** "On-device pose + segmentation, garment painted onto the live feed" (p. 14). The tier table's Tier 1 row goes on: realism "Augmented, sticker-like"; cost / latency "Free, aims for real-time"; fit for this chip "Plausible; must measure fps on the 410E" (p. 14). "Reference try-on builds: Drape (MediaPipe) and Meta-Closet (VITON-HD)" (p. 14).
6. **Catalog service** (`services/catalog`): "garment / inventory API (Python, FastAPI)" (p. 7). The plan places catalog in the Mac-side work for Phases 3 to 5 (p. 20) without naming the phase, and does not say that wardrobe browse uses it. *Status 2026-12-08:* built on the Mac, `services/catalog` ([README](../../services/catalog/README.md)): FastAPI, serving the Closet board's categories and items, with every price null until the store is picked (decision 21).
7. **Rust only when profiled.** "Rust only for profiled hot paths (camera undistort, frame pipeline)" (CLAUDE.md). "the camera undistort (the OV5640 is a fisheye), the per-frame image pipeline feeding the overlay" are where Rust "genuinely earns its place" (p. 10). The stack table: Rust is "compiled to WASM for the browser or JNI for Android" (p. 10).

## On the glass

8. **Camera on-device only.** Camera frames come through the Capability API (p. 6). "camera and mic are privacy-sensitive, so they are consumed on-device by Track C and never leave the unit except for the one optional cloud render the user explicitly triggers" (p. 11).
9. **Measure fps on the 410E.** "Frame rate is measured in Phase 4" (p. 2). GPU: "limited; measure fps, prefer the lite models"; SoC: "weak; keep the main thread light, offload hot paths to Rust/WASM"; camera: "fisheye needs undistort (Rust); 1080p30 cap; brightness/startup quirks reported" (p. 11). The 1080p30 figure is the sensor's rating, not shown on this platform ([DEV-21](../research/findings.md#dev-21)).
10. **If the chip cannot carry Tier 1.** "If the on-device chip cannot carry Tier 1 smoothly after measurement" (p. 15), the plan's options are an external AI accelerator such as a Google Coral, "if the device can host and power it", or "Offloading to a tethered mini-PC or a phone on the LAN that runs the heavy render and streams the result back to the glass", which is "just another provider behind the vision contract" (p. 15). Not an Arduino: "it cannot run vision models" (p. 15).

## Gate

"overlay tracks acceptably on the 410E" (p. 21).

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **MediaPipe sends usage metrics to Google.** Its privacy notice says images and video are processed on the device and not sent to Google, but that the Tasks APIs send performance and usage metrics to Google, and that the app developer is responsible for any consent the law requires. The plan's "MediaPipe running on-device without sending data to Google" (p. 26) and its local-first principle (p. 9) do not account for this. No way to turn the metrics off on the web was found. ([VIS-02](../research/findings.md#vis-02))
- **Drape is not a MediaPipe build, and none of it can be reused.** It uses TensorFlow.js MoveNet on a still photo and a 3D mannequin, it is an Expo/React Native phone app, and its license grants no rights. Its AR mode turns a 3D model with the phone's tilt (3-DoF) and has no body tracking, so the garment never follows the person. ([VIS-04](../research/findings.md#vis-04), [VIS-18](../research/findings.md#vis-18), each with its verifier note)
- **No documented way for the Mirror to host a Coral USB Accelerator.** Its documented hosts are Linux, macOS and Windows; there is no Android runtime, and the runtime repositories are archived. Coral fits only the plan's other option, a Linux machine on the LAN behind the vision contract. ([VIS-08](../research/findings.md#vis-08), [VIS-24](../research/findings.md#vis-24), [VIS-26](../research/findings.md#vis-26))
- **Some Arduino boards do run vision models** (the UNO Q and the Nicla Vision), so "it cannot run vision models" (p. 15) is wrong as a blanket reason. Keeping Arduino out of the compute path can still stand. ([VIS-07](../research/findings.md#vis-07))

**Facts the build needs**

- `@mediapipe/tasks-vision` 1.3.0 (2026-12-03) is the current stable. The official examples load the WASM from a CDN with `@latest` and the model from Hugging Face, so an offline device has to bundle both and pin their versions. ([VIS-03](../research/findings.md#vis-03), [VIS-10](../research/findings.md#vis-10))
- Firefox is a supported browser, and MediaPipe gives no minimum browser versions. The GPU delegate tries WebGL 2 and falls back to WebGL 1; CPU (WASM) is the default. Whether WebAssembly SIMD is required was not found: test it in the bundled engine. The engine the glass can run is open: the last published GeckoView builds that declare Android 6 support are from October 2025, and ESR 115 would have to be self-built ([decision 1](README.md#decisions-for-the-owner)). ([VIS-11](../research/findings.md#vis-11), [VIS-12](../research/findings.md#vis-12), [VIS-13](../research/findings.md#vis-13), [AND-10](../research/findings.md#and-10), [AND-11](../research/findings.md#and-11))
- The pose landmarker comes in lite, full and heavy; no speed figures were found for any of them, or for the 410E. The segmenters include a multiclass model with a clothes class. The library and the models are Apache-2.0, and the package's NOTICE file has to ship with the bundle. ([VIS-14](../research/findings.md#vis-14), [VIS-15](../research/findings.md#vis-15), [VIS-16](../research/findings.md#vis-16), [VIS-17](../research/findings.md#vis-17))
- **Meta-Closet works offline on still images.** The files checked have no live-camera or real-time code, and its models folder holds VITON-HD's inference code. The repo is MIT-licensed, but that code copies VITON-HD, whose code, models and dataset are CC BY-NC 4.0, so the MIT label does not make them usable commercially: a personal, non-commercial build is allowed, a commercial or order flow on its weights is not. ([VIS-05](../research/findings.md#vis-05), [VIS-19](../research/findings.md#vis-19), [VIS-20](../research/findings.md#vis-20))
- For the Qualcomm mirror the plan mentions (p. 15), the only primary source found is a trade-show demo mention; no primary source shows it shipping or using modular third-party agents. ([VIS-09](../research/findings.md#vis-09))
- **Camera.** On lulu-mirror-software-only's research image, software recording ran at about 23 fps and image quality and startup still await acceptance. On stock, the only shown capture by an ordinary app is 160x120 through the legacy camera API. ([DEV-21](../research/findings.md#dev-21), [DEV-38](../research/findings.md#dev-38))
- **Memory:** 1 GB of RAM and a 128 MB per-app heap, as reported upstream. ([DEV-25](../research/findings.md#dev-25))

**From the follow-up round**

- **Undistortion is unproven, and no calibration exists.** No source says the Mirror's image must be undistorted for pose, segmentation or the overlay, and upstream supplies no lens calibration. Undistortion would need calibration captured through the unit's own camera (for example with OpenCV's `cv::fisheye::calibrate`), a step no phase includes, and a laptop webcam's lens differs. ([FUP3-39](../research/findings.md#fup3-39), [FUP3-41](../research/findings.md#fup3-41), [FUP3-42](../research/findings.md#fup3-42))
- **Camera frames stay in the engine.** GeckoView's bridge to the host carries JSON with no streaming channel, so the finding places capture inside the engine, feeding `@mediapipe/tasks-vision` directly, with the Capability API carrying permission and state. ([FUP1-03](../research/findings.md#fup1-03))
- **Numbers for the gate.** As written, "acceptably" and the memory ceiling cannot pass or fail; MediaPipe publishes reference figures only for Pixel 3 and Pixel 6. ([FUP3-24](../research/findings.md#fup3-24))
- **Rust.** See [Phase 0](phase-0-groundwork.md#research-that-bears-on-this-section) on Rust before any profile. ([FUP3-46](../research/findings.md#fup3-46), [FUP3-47](../research/findings.md#fup3-47))
- **Catalog's host.** If NWS is called directly, catalog is the first service that needs an always-on host, unless it ships as static data. ([FUP1-29](../research/findings.md#fup1-29))

## Not settled by the plan

- **What "acceptably" means.** The gate has no number; the plan's budget says only "measured fps for Tier 1 try-on" (p. 22). The tier table says Tier 1 "aims for real-time" (p. 14); that is not a number either.
- **Camera access.** "Preview, photos, and software-encoded video are reported working on a research image with brightness/startup limits; confirm your own app can open the OV5640 after the launcher is replaced" (p. 24). This is unconfirmed, and this phase depends on it.
- **Who builds the camera capability on the glass.** Camera frames come through the Capability API, which glass-host "owns" (p. 10) and which is in Track B's scope (p. 8); the plan does not say in which phase the host implements "camera frame" (p. 6). See [Phase 2](phase-2-glass-host.md#not-settled-by-the-plan).
- **When the vision interface is defined.** Track C depends on the "vision contract" (p. 8), and the principles list "the vision interface" as a typed boundary (p. 9), but Phase 0 is to "define the Capability API / Control protocol / service specs" (p. 21). See [Phase 0](phase-0-groundwork.md#not-settled-by-the-plan).
- **Offloading and the camera rule.** Camera frames "never leave the unit except for the one optional cloud render the user explicitly triggers" (p. 11), and "Camera and pose run on-device" (p. 9); the plan does not say what input an offload provider on the LAN receives.
- **Store and prices.** The Closet board is built in "Phases 4 and 5", with "[YOUR STORE] and [PRICE]" still open (p. 12); the store is "Your pick, before Phase 5" (p. 2). See [Phase 5](phase-5-photoreal-and-order.md#not-settled-by-the-plan).
