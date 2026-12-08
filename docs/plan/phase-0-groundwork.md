# Phase 0 — Groundwork (no device)

> **The plan (p. 21):** "Scaffold the monorepo, write CLAUDE.md, pin toolchains, stand up the design system, define the Capability API / Control protocol / service specs. Gate: contracts frozen, mocks in place, pnpm dev runs the shell on the Mac."

| | |
|---|---|
| Where | The Mac. "On the Mac, no device needed" (p. 20). |
| Tracks | The plan does not assign Phase 0 to tracks. By folder (CLAUDE.md): A (design system in `packages/ui`, clients in `packages/bridge`) and D (service specs in `services/`). The tracks table puts the "Capability API" in Track B's scope (p. 8), and glass-host "owns the Capability API" (p. 10), while its typed client is in `packages/bridge` (p. 7); the plan does not say which track defines the contract. `tooling/preview` and `packages/config` are in no track's folder list (see [README](README.md#gaps-in-the-plan)). |
| Starts after | Nothing; but see [Phase 1](phase-1-identify-and-access.md#not-settled-by-the-plan) on whether Phase 1 comes first. |
| Unblocks | The Mac side of Phases 3 to 5, which start from this gate (p. 20). |

## Work, from the plan

1. **Scaffold the monorepo.** "One monorepo, workspaces by concern" (p. 6), with "a single package manager" (p. 9): pnpm (CLAUDE.md). `packages/config` holds the "shared tsconfig, lint, formatting" (p. 7). *Status 2026-12-07:* done; see [What Phase 0 built](#what-phase-0-built).
2. **Write CLAUDE.md.** *Status 2026-12-07:* done, copied verbatim from pp. 22-23, with `AGENTS.md` pointing to it (p. 23).
3. **Pin toolchains.** "Pinned toolchains, a single package manager, no dependency added without a measured reason" (p. 9). The tools the plan names, with no versions: pnpm and TypeScript (strict) (CLAUDE.md); React (p. 9); Rust and wasm-pack (pp. 10, 18); Kotlin and Gradle for `glass-host` (pp. 10, 18); Python and FastAPI (p. 10); Docker for local services (p. 18).
4. **Stand up the design system** in `packages/ui`: "design system: Apple-like tokens, components, motion" (p. 7); "One source of tokens, components, motion; consumed by every app" (p. 10); "we build our own motion in packages/ui rather than copy theirs" (p. 14). "Six boards are the visual spec for this build" (p. 11). Decided: "Round original icons in rows of 4, 5 and 4 on black; no Apple artwork on the device" (p. 2). The four rules the glass imposes on every board (p. 13) are in [Rules every section follows](README.md#rules-every-section-follows).
5. **Define the contracts, then freeze them.**
   - Capability API: "a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface" (p. 6); its typed client lives in `packages/bridge`, "Capability API + Control protocol clients (typed)" (p. 7). "Each piece of silicon maps to a capability exposed through the Capability API. Nothing in the UI touches these directly" (p. 10). "The Capability API gates every access, so you can audit exactly what each app can reach" (p. 11).
   - Control protocol: "a typed WebSocket message set" that the phone remote sends to the glass (p. 6).
   - Service specs: "Services expose OpenAPI specs in services/<name>/openapi.yaml" (CLAUDE.md). The services in the scaffold are catalog, tryon and weather-proxy (p. 7); Track D's scope also lists an "order webhook" (p. 8).
6. **Put mocks in place.** "Track A builds against a mock Capability API and mock services, so it runs fully on a Mac before any device exists" (p. 8).
7. **Make `pnpm dev` run the shell.** "The home view is the shell" (p. 8); `pnpm dev` starts "the home view + mock Capability API + preview" (CLAUDE.md); "the tooling/preview harness frames it at exactly 1080x1920" (p. 18).

## Gate

"contracts frozen, mocks in place, pnpm dev runs the shell on the Mac" (p. 21). The roadmap figure words it "contracts and mocks frozen" (p. 20).

## What Phase 0 built

Built on 2026-12-07 and revised twice on 2026-12-08, after two fresh-eyes reviews, on the owner's decisions 10, 12, 14 and 19 (the engine only) in [Decisions for the owner](README.md#decisions-for-the-owner).

| Work item | Where |
|---|---|
| 1. Monorepo | pnpm 12.26.0 workspace (`package.json`, `pnpm-workspace.yaml`); `packages/config` holds the shared tsconfig (`tsconfig.base.json`, strict), Biome lint and format (`biome.base.json`) and the app registry |
| 3. Toolchains | Pinned: Node 24.13.0 (`.node-version`), pnpm 12.26.0 (`packageManager`), TypeScript 7.0.2, React 19.3.1, Vite 8.4.1, Vitest 5.1.2, Biome 2.6.10, Playwright 1.56.1. Not pinned yet, with the phase that first uses them (see the choices below): Kotlin, Gradle, JDK 17 and the Android SDK (Phase 2); Python, FastAPI and Docker (the first service); Rust and wasm-pack ([decision 22](README.md#decisions-for-the-owner), open) |
| 4. Design system | `packages/ui`: tokens, the Screen, AppIcon, Rail and PageDots components and the 13 board icons, measured from the Home view board; AppPlaceholder, a screen no board draws (see the choices below). Static Inter 500, 600 and 700 |
| 5. Contracts | Capability API and Control protocol: `packages/bridge/contracts/glass.schema.json`, with generated types and typed clients. Each success response names the capability and operation it answers, so its result's shape is checked. The schema also states the framing, what each error code means, and how the host refuses a hello. The clients report when the connection ends, and fail the calls it cuts off. Service specs: `services/catalog`, `services/tryon` and `services/weather-proxy`, each `openapi.yaml` |
| 6. Mocks | `tooling/preview/mock`: a mock host that serves both contracts as glass-host will. Each UI socket speaks for one app, whose manifest gates both its requests and the capability events it receives; remote input goes to every UI socket. It accepts only pages on this Mac, and a bad message closes its socket, not the server. Mock services at `/api/<service>/` |
| 7. `pnpm dev` | Starts the home view (port 5173) and the preview harness (port 5174; both ports set once, in `packages/config`), which frames it at 1080x1920 with a dev remote panel |
| Tests | `pnpm test`: unit and contract tests (Vitest). `pnpm test:visual`: the home view at 1080x1920 against its baseline. `pnpm test:e2e`: runs `pnpm dev` and drives the shell through the dev remote. The last two run in Playwright's Firefox 143 beta |

**Choices made while building, inside the plan and the decisions above.** Each can be changed before Phase 3:

- **Least capability.** An app's manifest lists only the capabilities it uses. The placeholder apps and the shell use none yet, so none is listed; whether the shell keeps the display awake is not decided.
- **Icons open apps by exact label.** Clock, Weather, Calendar and Closet open their apps. Gallery opens nothing, because which app it is waits for the first-page lineup (p. 2).
- **Focus.** The board at rest shows no focused icon (focus is its hover state), so the shell shows none until the first arrow. Up and down keep the column index, clamped to the row they move to; a move and its reverse come back to the same icon, except from Podcasts, the middle row's fifth icon. Select opens an app; Back and Home close it. Play or pause, Voice and volume do nothing yet.
- **One app per socket.** The plan says the Capability API "gates every access" (p. 11), not how a socket is tied to an app. Here a socket's hello names its app, and the host closes a socket that says hello again.
- **No host-to-remote state message.** The remote board shows only "Connected", which the handshake already gives.
- **No order spec.** The store and the checkout handoff are undecided ([decision 21](README.md#decisions-for-the-owner)), so the order webhook's contract waits for them.
- **weather-proxy keeps NWS's field names.** It "caches + normalizes NWS" (p. 7), so its response is NWS's forecast periods, cut to the fields listed in its spec. The mock's data was recorded from api.weather.gov for NWS's own example point.
- **Build target.** Vite 8's default (Firefox 114 and later) until decision 1 picks the glass's engine ([WEB-27](../research/findings.md#web-27)).
- **The vision interface is a draft.** The plan puts a "pose + segmentation wrapper (TS over WASM)" in `packages/vision` (p. 7) and makes "the `vision` interface" a typed boundary (p. 9), but does not say whether Phase 0 freezes it (see below). `packages/vision` holds draft types: landmarks, poses, a segmentation mask and a provider. They are not frozen with the other contracts, and nothing uses them yet.
- **Visual baselines** are our own render in Playwright's Firefox 143 beta (143.0b10, patched) on macOS. Decision 19 left the choice between that build and desktop Firefox 143.0.4, the release build of the same Gecko line; the builder picked Playwright's because Playwright installs, drives and screenshots it in one tool, where 143.0.4 needs geckodriver. A changed pixel of any colour fails the test (threshold 0), except pixels Playwright judges to be anti-aliasing. They catch regressions on the Mac. On 2026-12-08 the home view's baseline was also compared with the Home view board, rendered from its markup in the same engine: no pixel differs. The plan's first baselines are the design boards (p. 21), which waits for the boards' export: [decision 7](README.md#decisions-for-the-owner) is open.
- **`pnpm test:e2e`** is a command CLAUDE.md does not list. It turns the gate's third clause into a test that anyone can rerun.
- **Toolchains are pinned by the phase that first uses them.** Phase 0 pins the JavaScript toolchain, the one it uses. Kotlin, Gradle, JDK 17 and the Android SDK wait for Phase 2; Python, FastAPI and Docker for the first service; Rust and wasm-pack for [decision 22](README.md#decisions-for-the-owner) (the principles admit Rust only after a profile names a bottleneck, pp. 9 and 22). CLAUDE.md's `pnpm wasm` and `pnpm host:build` exist as placeholders that print why and exit 1 until then.
- **Node 24.** `.node-version` pins Node 24.13.0, the build Mac's Node. Node 24 is in maintenance and Node 26 is the active LTS ([WEB-21](../research/findings.md#web-21)), but Node 24 is the last line that ships Corepack, which provides the pinned pnpm ([WEB-20](../research/findings.md#web-20)). Moving to Node 26 means installing pnpm another way.
- **The catalog spec is store-neutral.** Its items carry a price of `{amount, currency}`, null until a store is picked, and a store adapter would map to it. [Decision 21](README.md#decisions-for-the-owner) (pick the store first, or keep the specs store-neutral) may change it.
- **The page finds the host through `?bridge=`.** Decision 12 fixes the path (`/ui`) and the interface (127.0.0.1), not how the page learns the port. The host loads the page with `?bridge=ws://127.0.0.1:<port>/ui`, as the preview does on the Mac; glass-host must do the same in Phase 2.
- **Wire rules the plan leaves open.** Each message is one JSON object in one UTF-8 text frame, and a binary frame closes the socket. A hello the host cannot accept gets `denied` and the socket is closed: on `/ui` for `version` or `invalid`, on `/remote` for `version`, `bad-token` or `invalid`. What each error code means is in the schema.
- **Size limits and units.** So that no message can grow the host's memory without bound, every string in the contract has a limit: app ids and request ids up to 64 characters, storage keys 1 to 128 characters of `A-Z a-z 0-9 . _ -`, storage values up to 65,536 characters (settings, not files), pairing tokens 1 to 256. The mock host refuses messages over 512 KiB. The display's `density` is in dots per inch, null until Phase 1 reads it off the unit.
- **Pairing token.** Pairing by scanning a QR code on the mirror is the plan's (p. 18). That the QR carries a token, which the remote sends in its hello, is this build's design; the token's format waits for Phase 3 and [decision 13](README.md#decisions-for-the-owner). The mock host accepts `dev`.
- **Open Closet only.** The remote board's one app button is Open Closet, so the contract's `openApp` input names only `closet`. The phone reaches other apps through the arrows and Select.
- **Reconnecting.** When the connection to the host ends, the calls it cuts off fail with `unavailable`, the preview shows "Not connected", and the home view and the dev remote try again every second. A refused hello is not retried.
- **The mock host serves only this Mac.** Its WebSockets accept a loopback Host and an Origin from Vite's own localhost list, so another site open in the browser cannot drive the shell or read its input. The mock services use Vite's default CORS, which also allows only localhost origins.
- **Placeholder screens.** No board draws an app that is not built yet. Until its phase, an app shows its title and "Built in Phase N", centred and 16 px apart, in the Closet board's title style (48 px on 68 px, weight 700) and its 28 px label style (weight 500, 75% white). Closet's says Phases 4 and 5, as the plan's board table does (p. 12).
- **Rail states.** The board draws Apps active (a #0b0b0c glyph on a white circle) and Store and Settings inactive (white glyphs). The rail can show any item active, in the same two colours.

## Gate evidence

"contracts frozen, mocks in place, pnpm dev runs the shell on the Mac" (p. 21), checked on 2026-12-08:

- **Contracts frozen:** not yet shown. The plan does not say what "frozen" commits to (see [Not settled by the plan](#not-settled-by-the-plan)), so the owner has to say before this clause can pass. What is shown: `glass.schema.json` (version 1) and the three `openapi.yaml` files are defined, and the code is tested against them. `packages/bridge` (65 tests): the schema accepts and rejects messages, including results that do not match their operation; the clients against a host, including a refused hello, a malformed answer and the connection ending; app manifests and the schema name the same capabilities. `tooling/preview` (38 tests): the mock host against the schema, the clients and the app manifests, all 11 operations included, on memory pairs and on real sockets; each mock service against its spec. The catalog spec may still change under decision 21 (see the choices above).
- **Mocks in place:** `tooling/preview/mock`, tested as above.
- **`pnpm dev` runs the shell:** `pnpm test:e2e` starts `pnpm dev`, opens http://localhost:5174 in Firefox 143 beta and checks that: the dev remote connects; the home view's frame is 1080x1920; the arrows move the focus, Enter opens Clock and Esc returns; C opens Closet and the panel's Home button returns; the mock catalog and weather-proxy answer 200; and the page logs no errors. Result: `1 passed`.
- **All checks:** `pnpm lint`, `pnpm typecheck` (12 packages), `pnpm test` (126 tests), `pnpm build`, `pnpm test:visual` and `pnpm test:e2e` pass.

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **Visual baselines.** The plan names no visual-regression tool. With Playwright, the tool researched, the first run makes the reference screenshots, and renders differ between browsers, platforms and fonts, so "The first baselines are the design boards" (p. 21) conflicts with how it makes baselines and needs restating. ([WEB-22](../research/findings.md#web-22))
- **The web build target is tied to the engine.** The plan names no bundler or build target, so the web build target has to be pinned together with the bundled engine's version (see [Phase 2](phase-2-glass-host.md)). Vite 8, for example, defaults to Firefox 114 or later. ([WEB-27](../research/findings.md#web-27))

**Facts the build needs**

- pnpm 12 is the current major; pin it with the `packageManager` field. Corepack has not shipped with Node.js since Node 25. Node 26 is the active LTS line. ([WEB-18](../research/findings.md#web-18), [WEB-19](../research/findings.md#web-19), [WEB-20](../research/findings.md#web-20), [WEB-21](../research/findings.md#web-21))
- React 19 is current, and React publishes no list of minimum browser versions. If the bundler is Vite, its output needs at least Firefox 67, and older engines need `@vitejs/plugin-legacy`. ([WEB-25](../research/findings.md#web-25), [WEB-26](../research/findings.md#web-26), [WEB-28](../research/findings.md#web-28))
- wasm-pack and wasm-bindgen moved to the wasm-bindgen GitHub organization after the rustwasm organization was archived in 2025. Both are maintained; wasm-pack's latest release is v0.15.1. ([WEB-15](../research/findings.md#web-15), [WEB-16](../research/findings.md#web-16))
- If Playwright is used, it sets a 1080x1920 viewport per project in its config, and it renders in its own current browser builds, not the engine the glass can run (Phase 2). ([WEB-23](../research/findings.md#web-23), [WEB-24](../research/findings.md#web-24))
- FastAPI 0.165.2 needs Python 3.11 or later and generates OpenAPI 3.1.0 from code, served at `/openapi.json`. CLAUDE.md asks for `services/<name>/openapi.yaml`; which of the two is the contract is not settled. ([BAK-10](../research/findings.md#bak-10), [BAK-11](../research/findings.md#bak-11), [BAK-12](../research/findings.md#bak-12)) *Decided 2026-12-07 (owner):* the hand-written `openapi.yaml` is the contract ([decision 10](README.md#decisions-for-the-owner)).
- Docker Desktop is free for personal use and for small businesses; larger organizations need a paid plan. ([BAK-13](../research/findings.md#bak-13))
- The boards use the Inter font. Inter is under the SIL Open Font License 1.1, which allows bundling it offline with its license. ([WEB-29](../research/findings.md#web-29), [WEB-30](../research/findings.md#web-30))
- The Android toolchain limits for minSdk 23 are in [Phase 2](phase-2-glass-host.md#research-that-bears-on-this-section).

**From the follow-up round**

- **How the UI reaches the host.** GeckoView's documented page-to-app route is a bundled WebExtension using native messaging; Android WebView instead injects a JavaScript object. The UI stays unaffected by an engine swap only if `packages/bridge` hides the transport behind one typed interface, or uses a channel both engines share, such as a loopback WebSocket or HTTP server in glass-host. Messages arrive as JSON, with no binary or streaming channel, so camera frames for MediaPipe should be captured inside the engine, with the Capability API carrying permission and state. ([FUP1-01](../research/findings.md#fup1-01), [FUP1-02](../research/findings.md#fup1-02), [FUP1-03](../research/findings.md#fup1-03))
- **The Control protocol's server end is native.** Gecko gives web pages no way to listen for connections, so the remote's WebSocket has to end in glass-host or other native code. The contract then spans TypeScript and Kotlin (or Rust) and needs a language-neutral schema and a conformance test on the native side; the scaffold lists only the clients, in `packages/bridge`. ([FUP2-12](../research/findings.md#fup2-12))
- **One bundle or one per app.** The plan describes both models, and a registry inside `apps/home` breaks "Touch no other app"; the finding calls this an owner decision needed before the scaffold. ([FUP2-15](../research/findings.md#fup2-15))
- **The engine behind `pnpm dev` and `pnpm test:visual`.** The plan names none. The sourced options: desktop Firefox 143.0.4 with geckodriver; Playwright 1.56.x's optional Firefox beta 143.0b10, a patched desktop build, not GeckoView on Android 6; or snapshots taken on the unit. Desktop DevTools support a GeckoView 143 runtime only from desktop Firefox 143 to 146. On Android 6, GeckoView 143 turns off variable font support, so `packages/ui` should ship static font instances or take its baselines from the unit. ([FUP3-16](../research/findings.md#fup3-16), [FUP3-18](../research/findings.md#fup3-18) with its verifier note, [FUP3-10](../research/findings.md#fup3-10), [FUP3-17](../research/findings.md#fup3-17))
- **Rust before any profile.** The principles admit Rust only after a profiler names a bottleneck, yet the stack table and CLAUDE.md assign it to undistortion, the frame pipeline and a device agent. Whether `native/rust`, wasm-pack and `pnpm wasm` belong in the scaffold is open, and so is how a Rust agent would run on a non-root unit. ([FUP3-47](../research/findings.md#fup3-47), [FUP3-46](../research/findings.md#fup3-46))
- **Board sizes.** The remote's 390x844 board needs its own baseline and viewport; the signal-path board is a diagram that ships no screen. ([FUP1-20](../research/findings.md#fup1-20))
- **Test timing and the store.** Visual regression is required on every change but built in Phase 6 ([FUP3-27](../research/findings.md#fup3-27)); the catalog and order specs freeze here before the store that shapes them is picked ([FUP3-28](../research/findings.md#fup3-28)).

## Not settled by the plan

- **What "frozen" commits to.** The gate says "contracts frozen" (p. 21) but not what may change afterwards, or how. For example: version 1 as committed is frozen, and any later change needs a new version and the owner's approval.
- **Which contracts the gate freezes.** Phase 0 names three: the Capability API, the Control protocol and the service specs (p. 21). Track C depends on a "vision contract" (p. 8), and the principles list "the vision interface" as a typed boundary (p. 9). The plan also says "Three layers, connected by two contracts" (p. 6), and gives Track A's dependency as "bridge + ui contracts" (p. 8). It does not say whether the vision interface or a `ui` contract is defined and frozen here.
- **Which capabilities the contract lists.** p. 6 names "camera frame, mic, display, storage, speaker"; p. 10 says "Each piece of silicon maps to a capability", and its table (p. 11) also has SoC, GPU and Wi-Fi/BT rows and no storage row; a passing AirPlay test adds "one new capability in glass-host" (p. 18).
- **When the test commands first exist.** CLAUDE.md's definition of done requires every change to pass "unit, contract, and visual-regression tests", and lists `pnpm test` and `pnpm test:visual`. The roadmap puts the "Visual-regression suite" in Phase 6 (p. 21).
- **Exporting the boards.** CLAUDE.md says screens are built to "the design boards exported in docs/design/ (PNG at 1080x1920)", and the first visual baselines are "the design boards, exported at 1080x1920" (p. 21). `docs/design/` is empty; the boards are on the design canvas (p. 11). The plan does not say when they are exported. Two boards are not 1080 x 1920: the phone remote is 390 x 844 and the AirPlay signal path is 1080 x 1500 (p. 13).
- **Feature flags.** "Features land behind flags so an unfinished Closet cannot break the home view" (p. 9). No mechanism or phase is given.
- **Which wasm-pack output target.** `--target web` loads in a browser with no bundler; the default `bundler` output is fully compatible only with webpack, and works with Rolldown through `rolldown-plugin-wasm`; Vite 8 builds with Rolldown, and a directly imported `.wasm` needs top-level await. The plan does not say which target the web bundle uses. ([WEB-17](../research/findings.md#web-17))
