# Studio Revival

Owner-controlled revival of a discontinued Studio Mirror (Gen 1: Qualcomm APQ8016, Android 6.0.1, no touchscreen): a launcher-plus-apps project, driven from a phone.

| What | Where |
|---|---|
| Agent bootstrap (read first) | [CLAUDE.md](CLAUDE.md); [AGENTS.md](AGENTS.md) points to it |
| Engineering Build Plan v2 | [docs/build-plan.md](docs/build-plan.md), the Markdown copy of [docs/build-plan.pdf](docs/build-plan.pdf) |
| The plan, section by section, in build order | [docs/plan/](docs/plan/README.md) |
| Research: the plan checked against its sources | [docs/research/](docs/research/README.md) |
| Subagents: builder, explorer, researcher, reviewer | [.claude/agents/](.claude/agents/) |
| Design boards (live) | [Studio Mirror design canvas](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa) |

## Status

Phase 0 (Groundwork) is built: the workspace, the design system, the contracts, the mocks and the 1080x1920 preview. What it built and its gate evidence: [docs/plan/phase-0-groundwork.md](docs/plan/phase-0-groundwork.md#what-phase-0-built). The gate's first clause, "contracts frozen", waits for the owner to say what frozen commits to. Phase 1 needs the Mirror connected to the Mac by micro-USB.

## Run it on a Mac

Needs Node 24.13.0 (`.node-version`). Corepack, which ships with Node 24 but not with Node 25 or later, provides the pinned pnpm. `pnpm test`, `pnpm typecheck` and `pnpm lint` also run the Python services' checks, which need [uv](https://docs.astral.sh/uv/) 0.11.32 on the PATH; uv fetches the pinned Python 3.13 and the services' packages the first time ([services/weather-proxy/README.md](services/weather-proxy/README.md#toolchain)).

```sh
corepack enable        # once: provides the pinned pnpm
pnpm install
pnpm dev               # then open http://localhost:5174
```

The preview frames the home view at 1080x1920. The dev remote panel, or the arrow keys, Enter and Esc, stand in for the phone remote. `pnpm test` runs the unit and contract tests. `pnpm test:visual` (the screenshot test) and `pnpm test:e2e` (runs `pnpm dev` and drives it) need Playwright's Firefox 143 beta once: `pnpm --filter @studio/visual-regression exec playwright install firefox-beta`. `pnpm test:e2e:glass-host` runs the same end-to-end test against glass-host's Kotlin core in place of the mock host, and also needs JDK 17 ([device/glass-host/README.md](device/glass-host/README.md#the-dev-host)).

Research found facts that conflict with parts of the plan. They are listed as decisions for the owner in [docs/plan/README.md](docs/plan/README.md#decisions-for-the-owner); the plan and CLAUDE.md are unchanged until those are decided.
