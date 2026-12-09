# Design boards

The six design boards, exported to PNG from the [Studio Mirror design canvas](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa). CLAUDE.md: "Screens are built to the design boards exported in docs/design/ (PNG at 1080x1920). Compare against them; do not restyle from memory." The plan: "The first baselines are the design boards, exported at 1080x1920" (p. 21).

The live boards stay the source of truth ("The live boards are the source of truth", p. 12). When a board changes on the canvas, export it again as below.

## Apple-style screens (2026-12-08)

On 2026-12-08 the owner chose Apple's design: visionOS for the home view and the system's own screens, iPhone-style layouts inside the apps, on black so the mirror stays a mirror ([decisions](../plan/README.md#decisions-for-the-owner)). These screens have no board on the canvas. They are drawn in code: the visionOS window, its tab-bar ornament, the iPhone-style controls, the toast and the icons in `packages/ui` (`apple.ts`, `window.tsx`, `controls.tsx`, `toast.tsx`, `icons.tsx`), and each screen in its app, with sample data. Their screenshot baselines (`tooling/visual-regression/tests/apple-apps.spec.ts-snapshots/`, `remote-sheet` for the phone remote's sheet, and, since 2026-12-08, `home-pairing` and `home-volume` for what the home view shows while no phone is paired and as the volume changes) stand as their boards.

- **References.** Each screen was rendered and compared by eye with a current Apple image: screenshots from Apple's iPhone User Guide (Weather, Clock's timer, Calendar's month, Photos' library, Camera) and Apple Vision Pro User Guide (Home View), and apple.com's visionOS page (windows), all read on 2026-12-08. They are Apple's images, so they are kept out of git in `.references/`, with the side-by-side review sheet `.references/compare/review-sheet.png`.
- **Apple's own files are not used.** Their licences cover Apple devices only. Inter stands in for SF Pro, and the icons are drawn for this project; the colours are Apple's published dark-mode system colours and the sizes iOS's type ramp, scaled to the window.
- **The home view** keeps its board, but for the owner's Camera icon in the Tools slot.
- **Waiting for the owner's approval** before the screens get their data.

## Files

| File | Board | Canvas file | Size (px) | sha256 of the canvas file rendered |
|---|---|---|---|---|
| `Main.png` | Home view | `project/Main.dc.html` | 1080 x 1920 | `1eaeed45e2a3f619dbc52b2f9805c36eb568d3efe4c871e04bc4366c108bad40` |
| `Closet.png` | Closet | `project/Closet.dc.html` | 1080 x 1920 | `6c9d2e1e12264243b90e35abf57ecfcf238f8454b1f147c596615158b3a03714` |
| `Remote.png` | Phone remote | `project/Remote.dc.html` | 390 x 844 | `383aa0c7a98bdef7b68ed6e10b557c0f0bfab71abbe3747fe3bd0ae00a5c0767` |
| `AirPlayPhone.png` | AirPlay: iPhone | `project/AirPlayPhone.dc.html` | 1080 x 1920 | `b6e7bed9c7133b5993df30364d0721c0b2ef6b50f309b51e4963df7d7dd01b44` |
| `AirPlayHeadset.png` | AirPlay: Vision Pro | `project/AirPlayHeadset.dc.html` | 1080 x 1920 | `ba65f9a7be8243d2459bcef13dd2481e0d8c5d4546cc6294440edaa10905c400` |
| `AirPlayPath.png` | AirPlay: signal path | `project/AirPlayPath.dc.html` | 1080 x 1500 | `2fdc41c303177c6b5462c0f2933563bf3a377f7305693e8e454d93b1cf899f79` |

Each PNG is its board's native size, from the plan's board table (Designs, pp. 12-13). Two boards are not 1080 x 1920: the phone remote (390 x 844) and the AirPlay signal path (1080 x 1500) (p. 13).

## Source

- Canvas: claude.ai artifact `9Vzyrz6cBsKgPeBhqwMqHa`, linked from the plan's Designs section.
- Version read: `1796694440-3849`, as the artifact's file list gave it, read on 2026-12-08. The hashes above are the canvas's own sha256 for each board file at that version.

## How they were rendered (2026-12-08)

- **Runtime.** The canvas's own runtime, `artifact-type/dc-runtime.js`: the file the canvas's index names as its `dc-runtime-file`, 222,849 bytes, sha256 `87fe982f82a7987aba11edc396cf9d01c587f7a27af59f9af5418a4a8860b596`. It bundles React 18.3.1 and ReactDOM 18.3.1. Each board file loads `./support.js`, so the runtime was served beside the board under that name. The copy served was assembled in a scratch folder. Its React and ReactDOM parts are `umd/react.production.min.js` from npm's `react@18.3.1` and `umd/react-dom.production.min.js` from `react-dom@18.3.1`, unchanged; each file's sha384 is one of the SRI hashes written in the runtime. Its other 80,263 bytes, the canvas's own code, were copied from the text that `read_file`, the artifacts tool that reads the canvas, returns for the file. The copy was used only once its size and sha256 equalled those in the canvas's file list. It is the artifact type's file, not this project's, so it is not in this repository.
- **Engine.** Playwright 1.56.1 (the version pinned in `tooling/visual-regression`) with channel `firefox-beta`: Firefox 143.0b10, headless, on macOS (decision 19).
- **Page.** Each board opened on its own over http from 127.0.0.1, with the viewport set to the board's size (its `$preview`) and deviceScaleFactor 1.
- **Props.** None passed, so the runtime used each board's `data-props` defaults: Home view backdrop "Mirror (black)" and pages 2; Closet backdrop "Mirror (black)", in its initial state (Dresses, Wrap Dress, Black, M); AirPlay: iPhone a 1206 x 2622 screen; AirPlay: Vision Pro a 1920 x 1080 feed.
- **Fonts.** Each board's own stylesheet link loads Inter from Google Fonts, in the weights that board asks for. The screenshot waited for network idle and `document.fonts.ready`, and every Inter weight the board uses had loaded. The PNGs were rendered with these Inter v20 files from `fonts.gstatic.com`:
  - for the Home view, which asks for weight 500 alone, `s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuI6fAZ9hiJ-Ek-_EeA.woff2`, 24,356 bytes, sha256 `a1eab7f4970e8a2f70137b1b7379ccad15fd227f2c9c0e65412f280ae9aad73c`;
  - for the other five, `s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2`, 48,432 bytes, sha256 `c940764593d0fe5d596be327ca7558855e018039fb78509aa21921fd3644c3e4`.
- **Screenshot.** Playwright's viewport screenshot, animations disabled (none run at rest), with no pointer over the board, so no hover state. The PNG is as Playwright wrote it: 8-bit RGBA, fully opaque, no metadata.
- **Repeatable when the font files are the same.** Two renders in two browser launches gave byte-identical PNGs, and each render was unchanged after a further second. But Google Fonts can answer a board's stylesheet link with a different Inter v20 file (`fonts.gstatic.com/l/font?kit=…`). On the render date it did so for 9 of 160 requests for the links that ask for two or three weights, and for none of 56 for the Home view's link. Rendered with such a file, each of the five boards differs from its PNG in its text alone: 0.34 to 1.26% of its pixels, by up to 131 of 255 per channel, with the same line breaks. In 16 more launches that day (96 renders), every render that loaded the font files above matched its PNG byte for byte, and the 4 that loaded another file did not. So a new export of an unchanged board can differ from its PNG. Whether a board's file has changed shows in the sha256 column of the table above.

## Checks

- **The runtime.** It drew no error, no unresolved `{{ }}` value and no placeholder, and logged nothing to the console. The board's root is at (0, 0) at the board's size, with nothing overflowing it.
- **The board files.** Positions and sizes match the source: for example, the Home view's 13 tiles at their `left`/`top`, the rail at 36.8, 716 and 64 x 168, and two page dots. The AirPlay feed boxes match the boards' own fit-to-panel formula: left 98.4 and width 883.1 for the iPhone; top 656.3 and height 607.5 for the Vision Pro. Text bound from data matches, such as "Trying on: Wrap Dress in Black", "883 × 1920 px on the panel" and "656 px · stays mirror". So do pixel colours where the source gives one:
  - backgrounds `#000` and `#0f1012`;
  - the translucent fills over black;
  - the Closet swatches `#1c1c1e`, `#26385e`, `#7d9a76`, `#c8613c` and `#e4dccf`, Order `#e9553a` and the camera dot `#4ade80`;
  - the signal path's boxes `#1b1d21` and arrows `#9aa0a8`.
- **The plan's renders.** The plan PDF shows the boards on page 12 (Home view, Closet, phone remote) and page 16 (the three AirPlay boards), each drawn at 0.6 scale in the figure embedded in the PDF. Scaled to match, every PNG lines up at the same position in its figure. The mean absolute difference is 0.25 to 2.63 of 255 per channel, against 17 to 35 when a different board of the same size is put in the same frame. The differences are only at the edges of glyphs and thin lines: the layout, line breaks and colours are the same. The plan does not record how its figures were rendered and scaled, and their anti-aliasing differs.

## Choices

None of these is settled by the plan or a board.

- **Square corners, no canvas frame.** On the canvas, the Home view, Closet and the iPhone and Vision Pro boards sit in frames with 18 px rounded corners, and the phone remote in one with 40 px corners (`radius` in the canvas's `canvas.json`). That frame belongs to the canvas, not to the board files. So the PNGs show each board's own square corners, without the canvas's frame, titles or notes.
- **How the runtime copy was made.** Given the runtime in `path`, `read_file` returns it as text. The copy used took its React and ReactDOM parts unchanged from npm and the rest from that text, and was accepted on its size and sha256 alone (see Runtime). After the export, on the same date, `read_file` given the file in `paths` saved a byte-identical copy, although its description says `paths` is not for the type's own files. Whichever way a copy is made, the check is the same: its size and sha256 equal the canvas's file list.
- **Fonts at render time.** Inter came from Google Fonts when the boards were rendered, as each board's link asks, so a later export may get a newer Inter, or, as happened on the render date, a different file of the same version (see Repeatable).
- **PNGs as written.** The PNGs are kept as Playwright wrote them, in RGBA, not recompressed or converted.
- **No test changes.** These files change no test. The screenshot tests in `tooling/visual-regression` compare the built screens with baselines of their own: the home view's, and since 2026-12-08 Closet's, whose comparison with `Closet.png` is in [Phase 4](../plan/phase-4-closet-tier-1.md#what-the-mac-side-built), and the phone remote's at 390 x 844, whose comparison with `Remote.png` is in [Phase 3](../plan/phase-3-home-view-and-apps.md#the-remotes-visual-baseline). Whether built screens are compared with these boards, and how, is decision 7 in [docs/plan/README.md](../plan/README.md#decisions-for-the-owner), still open.
