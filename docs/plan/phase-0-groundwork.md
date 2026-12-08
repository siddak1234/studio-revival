# Phase 0 — Groundwork (no device)

> **The plan (p. 21):** "Scaffold the monorepo, write CLAUDE.md, pin toolchains, stand up the design system, define the Capability API / Control protocol / service specs. Gate: contracts frozen, mocks in place, pnpm dev runs the shell on the Mac."

| | |
|---|---|
| Where | The Mac. "On the Mac, no device needed" (p. 20). |
| Tracks | The plan does not assign Phase 0 to tracks. By folder (CLAUDE.md): A (design system in `packages/ui`, clients in `packages/bridge`) and D (service specs in `services/`). The tracks table puts the "Capability API" in Track B's scope (p. 8), and glass-host "owns the Capability API" (p. 10), while its typed client is in `packages/bridge` (p. 7); the plan does not say which track defines the contract. `tooling/preview` and `packages/config` are in no track's folder list (see [README](README.md#gaps-in-the-plan)). |
| Starts after | Nothing; but see [Phase 1](phase-1-identify-and-access.md#not-settled-by-the-plan) on whether Phase 1 comes first. |
| Unblocks | The Mac side of Phases 3 to 5, which start from this gate (p. 20). |

## Work, from the plan

1. **Scaffold the monorepo.** "One monorepo, workspaces by concern" (p. 6), with "a single package manager" (p. 9): pnpm (CLAUDE.md). `packages/config` holds the "shared tsconfig, lint, formatting" (p. 7). *Status 2026-12-07:* the folder tree from p. 7 is committed, empty. The pnpm workspace itself is not created yet.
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
- FastAPI 0.165.2 needs Python 3.11 or later and generates OpenAPI 3.1.0 from code, served at `/openapi.json`. CLAUDE.md asks for `services/<name>/openapi.yaml`; which of the two is the contract is not settled. ([BAK-10](../research/findings.md#bak-10), [BAK-11](../research/findings.md#bak-11), [BAK-12](../research/findings.md#bak-12))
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

- **Which contracts the gate freezes.** Phase 0 names three: the Capability API, the Control protocol and the service specs (p. 21). Track C depends on a "vision contract" (p. 8), and the principles list "the vision interface" as a typed boundary (p. 9). The plan also says "Three layers, connected by two contracts" (p. 6), and gives Track A's dependency as "bridge + ui contracts" (p. 8). It does not say whether the vision interface or a `ui` contract is defined and frozen here.
- **Which capabilities the contract lists.** p. 6 names "camera frame, mic, display, storage, speaker"; p. 10 says "Each piece of silicon maps to a capability", and its table (p. 11) also has SoC, GPU and Wi-Fi/BT rows and no storage row; a passing AirPlay test adds "one new capability in glass-host" (p. 18).
- **When the test commands first exist.** CLAUDE.md's definition of done requires every change to pass "unit, contract, and visual-regression tests", and lists `pnpm test` and `pnpm test:visual`. The roadmap puts the "Visual-regression suite" in Phase 6 (p. 21).
- **Exporting the boards.** CLAUDE.md says screens are built to "the design boards exported in docs/design/ (PNG at 1080x1920)", and the first visual baselines are "the design boards, exported at 1080x1920" (p. 21). `docs/design/` is empty; the boards are on the design canvas (p. 11). The plan does not say when they are exported. Two boards are not 1080 x 1920: the phone remote is 390 x 844 and the AirPlay signal path is 1080 x 1500 (p. 13).
- **Feature flags.** "Features land behind flags so an unfinished Closet cannot break the home view" (p. 9). No mechanism or phase is given.
- **Which wasm-pack output target.** `--target web` loads in a browser with no bundler; the default `bundler` output is fully compatible only with webpack, and works with Rolldown through `rolldown-plugin-wasm`; Vite 8 builds with Rolldown, and a directly imported `.wasm` needs top-level await. The plan does not say which target the web bundle uses. ([WEB-17](../research/findings.md#web-17))
