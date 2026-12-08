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
- A UI/web .......... apps/, packages/ui, packages/bridge, packages/data,
                      packages/media
- B device/platform . device/
- C vision/ML ....... native/rust; the try-on phase, planned later, plans the rest
- D backend/data .... services/ (none at present; added only when a phase needs a server)

## Conventions
- Package manager: pnpm. Language: TypeScript (strict). Native: Rust.
- Target render surface: 1080x1920 portrait. Always test at this size.
- Rust only for profiled hot paths (camera undistort, frame pipeline).
- No secrets in the repo. Builds are owner-signed. OTA only, with rollback.
- Every new app: add a folder in apps/ and register it in the home app
  registry. Touch no other app.
- Screens are built to the design boards exported in docs/design/ (PNG at
  1080x1920). Compare against them; do not restyle from memory.
- Screens follow Apple's design: visionOS for the home view and the system's
  own screens, iPhone-style layouts inside apps, on black so the mirror stays
  a mirror. Compare each screen with reference images kept out of this repo.
- Apple's own files (fonts, SF Symbols, app icons, images) never ship: use
  Inter and our own icons. Apple's real UI may appear on the glass only as a
  live AirPlay feed from a real Apple device.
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
