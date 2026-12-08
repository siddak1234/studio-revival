# Phase 6 — Harden

> **The plan (p. 21):** "Visual-regression suite, measured perf budget, OTA with rollback, docs. Gate: a bad build cannot brick the unit."

| | |
|---|---|
| Where | The Mac and the Mirror. |
| Tracks | B (OTA is in Track B's scope, p. 8). `tooling/visual-regression` is in no track's folder list (see [README](README.md#gaps-in-the-plan)). |
| Starts after | Phase 5's gate (p. 20). |
| Unblocks | Nothing; the last phase. |

## Work, from the plan

1. **Visual-regression suite.** "Snapshot the home view and every app at 1080x1920; any unintended pixel change fails the build. This is how you prove it renders exactly as designed before it reaches the glass. The first baselines are the design boards, exported at 1080x1920" (p. 21). Command: `pnpm test:visual` (CLAUDE.md). CLAUDE.md also says: "Screens are built to the design boards exported in docs/design/ (PNG at 1080x1920). Compare against them; do not restyle from memory." The rule "Native pixels" (p. 13) is in [Rules every section follows](README.md#rules-every-section-follows).
2. **Measured performance budget.** "Target 60fps for the home view; measured fps for Tier 1 try-on; a memory ceiling taken from the real unit. These are gates, not aspirations, and they run on the 410E, not a fast laptop" (p. 22).
3. **OTA with rollback.** "OTA accepts only release-signed builds and rolls back on a failed health check, so a bad push cannot brick the unit" (p. 9). "Ship new versions through the OTA supervisor, which accepts only release-signed builds, health-checks them, and rolls back on failure" (p. 18). "Safe delivery. Everything ships through signed OTA with rollback" (p. 22). CLAUDE.md: "No secrets in the repo. Builds are owner-signed. OTA only, with rollback." "Keys live outside version control" (p. 9). "The prebuild happens entirely on the Mac; the device only receives signed artifacts. That keeps the risky, iterative work off the hardware and the hardware on known-good releases" (p. 19). OTA runs over the Wi-Fi: "pairing, data feeds, LAN control, OTA"; "the LAN is the control plane; design for offline too" (p. 11).
4. **Docs.** (p. 21)

## Gate

"a bad build cannot brick the unit" (p. 21).

## Risks the plan lists that bear on this phase

- "recovery may need physical access to an internal USB port or buttons. It is not a remote one-click process" (p. 6).
- "Upstream projects are community, unofficial work. Review the code before running anything that writes to the device" (p. 24). This covers lululemon-mirror-repurpose's OTA supervisor if that is the OTA used (see "Whose OTA" below).

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **The upstream OTA depends on an enrollment the firmware may refuse.** lululemon-mirror-repurpose's OTA Supervisor is a separate device-owner app, enrolled over ADB with `dpm set-device-owner`. On Android 6 that needs a sole primary user with no accounts, the project says acceptance is not guaranteed, and if enrollment is refused the owner keeps using USB updates. When it works, it installs only release-signed Home APKs, health-checks Home and rolls back with a data-preserving downgrade; Home and the supervisor must share the owner's signing key. Updates come from a trusted computer as HMAC-SHA256-authenticated HTTP requests with a monotonic replay counter on TCP 8791. Before installing, the supervisor checks a 32 MB size limit, the SHA-256, the exact package, a certificate match with its own release key, an increasing versionCode and the known firmware fingerprint; it accepts only the exact factory fingerprint or upstream's own Silvering OS from version 1.4.0. It does not select default HOME. The finding's stated plan impact: "OTA only, with rollback" depends on device-owner enrollment that may be refused, so the plan needs a USB-update fallback; USB updates are not "OTA only" (CLAUDE.md) or "Everything ships through signed OTA" (p. 22). ([DEV-32](../research/findings.md#dev-32), [DEV-16](../research/findings.md#dev-16))
- **Visual baselines and the engine they render in.** The plan names no test tool. If it is Playwright: it makes its own baselines on the first run, so the boards cannot be the first baselines as written, and its tests render in a current desktop browser build, not the engine on the glass. If the glass runs an older pinned GeckoView, passing screenshots in CI do not prove what the glass shows. ([WEB-22](../research/findings.md#web-22), [WEB-24](../research/findings.md#web-24))

**Facts the build needs**

- If the suite uses Playwright: its screenshot comparison has tolerance settings, `threshold` (0 strict to 1 lax, default 0.2) and `maxDiffPixels`, so "any unintended pixel change fails the build" (p. 21) depends on how they are set. The 1080x1920 viewport is set per project in its config, after any `devices` preset, because presets set their own viewport; `deviceScaleFactor` is a separate option. ([WEB-22](../research/findings.md#web-22), [WEB-23](../research/findings.md#web-23))
- **Memory ceiling:** upstream reports 1 GB of RAM, about 930 MB visible on a first-generation Mirror, a 128 MB per-app heap, and memory pressure from its Home app plus a voice recognizer of about 125 MB, including restarts during app installs. ([DEV-25](../research/findings.md#dev-25))

**From the follow-up round**

- **Upstream's supervisor cannot ship glass-host unmodified.** Its target package is a compile-time constant, and it updates only upstream's own Home signed with its key. Shipping glass-host means forking it (Apache-2.0) or building a device-owner updater here, and either needs the single device-owner slot. It cannot update itself over the LAN, only through physical ADB, which keeps a bad push from removing rollback. ([FUP1-31](../research/findings.md#fup1-31), [FUP1-32](../research/findings.md#fup1-32), [FUP1-35](../research/findings.md#fup1-35))
- **Measuring on the glass.** Desktop DevTools support a GeckoView 143 runtime only from desktop Firefox 143 to 146, so the on-device fps and memory gates need an older desktop Firefox pinned, or the on-device profiler route. ([FUP3-10](../research/findings.md#fup3-10))
- **Visual tests and the glass.** See [Phase 0](phase-0-groundwork.md#research-that-bears-on-this-section) for the test engine; Playwright's closest build is a patched desktop Gecko 143 beta, not GeckoView on Android 6. ([FUP3-18](../research/findings.md#fup3-18) with its verifier note)

## Not settled by the plan

- **Whose OTA.** The plan says "Do not reinvent the low-level work" (p. 5) and that lululemon-mirror-repurpose already "ships a full replacement home app, phone web controls, and signed OTA with rollback" (p. 6). It does not say whether the "OTA supervisor" (p. 18) is that project's or one built here.
- **How the gate is shown.** The plan does not say what test demonstrates that a bad build cannot brick the unit.
- **Screens with no board.** The first baselines are "the design boards" (p. 21), but of the six apps in `apps/` (p. 7) only the home view and Closet have a board (pp. 12-13). Clock, weather, photos and calendar have none, and "Store and Settings screens are not drawn" (p. 12). The plan does not say what those screens are compared against.
- **What exists before this phase.** CLAUDE.md's definition of done requires every change to pass "unit, contract, and visual-regression tests" and lists `pnpm test:visual`. Phase 3 needs "home view at 60fps" and Phase 4 measures fps on-device (p. 21), against the budget's own targets (p. 22). The plan does not say which part of the suite and the budget exists before Phase 6. See [Phase 0](phase-0-groundwork.md#not-settled-by-the-plan).
- **What "docs" covers.** The plan lists "docs" as Phase 6 work (pp. 20, 21) and says nothing else about it: no subject, audience or done condition.
