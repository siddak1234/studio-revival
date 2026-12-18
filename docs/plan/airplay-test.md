# AirPlay test (optional, device)

> **The plan (p. 21):** "Runs any time after Phase 1's gate and blocks nothing: install one receiver and run the five checks in the AirPlay route section. Gate: all five pass on the unit; the home view then gains an AirPlay tile in Phase 3."

| | |
|---|---|
| Where | The Mirror, with an Apple device on the same Wi-Fi. |
| Track | B: "AirPlay receiver test" is in Track B's scope (p. 8). |
| Starts after | Phase 1's gate (p. 21), "once ADB is authorized" (p. 17). Whether ADB can be authorized without writing to the device is open: [README, decision 2](README.md#decisions-for-the-owner). |
| Unblocks | Nothing; "blocks nothing" (p. 21). If it passes, an AirPlay tile in Phase 3 (p. 21). |

## Why it exists

"An Apple device can send its own screen to the mirror over AirPlay, which is the only way Apple's real interface appears on the glass. The route is optional and unproven: it needs a third-party receiver app on Android 6.0.1 and has not been run on the unit" (p. 15).

## Boards for this test (p. 13)

The plan's board table lists each of these as built in the AirPlay test (p. 13):

- [AirPlay: iPhone](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPhone), 1080 x 1920: "Where an iPhone's screen lands: an 883 x 1920 strip"; still open: "Receiver untested".
- [AirPlay: Vision Pro](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayHeadset), 1080 x 1920: "Where a Vision Pro view lands: a 1080 x 608 band"; still open: "16:9 feed is assumed".
- [AirPlay: signal path](https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPath), 1080 x 1500: "Apple device, receiver app, panel, and the five checks"; still open: "Checks not yet run".

## What the plan expects on the panel (p. 16)

- iPhone or iPad, screen mirroring: "The device's own Home Screen and apps"; "883 x 1920 px strip, for an iPhone 17 screen of 1206 x 2622 px"; stays mirror: "98 px on each side".
- Vision Pro, view mirroring: "Your view", "at up to 1080p"; "1080 x 608 px band, if the feed is 16:9"; stays mirror: "656 px above and below".

"Both sources need the mirror on the same Wi-Fi network as the Apple device (Apple Support, both pages). Inside the feed, whatever the device sends as black should also stay mirror, so a black wallpaper leaves the room showing behind the icons. Apple's Vision Pro page does not say whether the room is part of the feed; the board assumes it is, which makes that band lit video" (p. 16).

## Receiver candidates, from the plan (p. 17)

"The two forks that declare Android 6.0 are the first to try" (p. 17): airplay-tv-receiver and the eoleedi fork of android-airplay-server. AirScreen's minimum Android is "Not confirmed by its vendor", and jqssun's android-airplay-server declares "7.0+", "Above this unit's Android as last read" (p. 17). The full table is in [build-plan.md](../build-plan.md#airplay-route-a-real-apple-device-on-the-glass).

"The three open-source builds share one code base: mirroring is decoded as H.264 or H.265 through Android's MediaCodec, and DRM-protected video is not supported (their READMEs). The Snapdragon 410E is listed for H.264 at 1080p and 30 fps (CNX Software), so cap the receiver at 1080p and 30 fps first" (p. 17). Confirmed by [APL-14](../research/findings.md#apl-14).

Rules: "The receiver stays its own installed app; none of its GPL code is copied into glass-host" (p. 17). "The AirPlay receiver is a separate third-party app. Never vendor its code" (CLAUDE.md).

## Steps, from the plan (pp. 17-18)

1. "From Phase 1's readout, note the SDK level (expect 23), the ABI list and the screen density; they decide which APK build fits."
2. "Get one receiver from its own project page, review it, and install it: adb install path_to_apk."
3. "Start the receiver on the mirror over ADB with am start, using the package and activity names from its manifest."
4. "Put the Apple device on the same Wi-Fi, start screen mirroring on it and pick the mirror from its device list (Apple's steps)."
5. "Run the five checks below and keep a photo of the glass as the record."

## Gate: the five checks (p. 18)

- "The receiver installs and opens on Android 6.0.1."
- "The mirror appears in the Apple device's screen-mirroring list."
- "The feed is drawn upright on the portrait panel."
- "Motion stays smooth at 1080p and 30 fps on the Snapdragon 410E."
- "Black areas of the feed still read as mirror on the glass."

"If all five pass, the home view gains one tile that opens the receiver, through one new capability in glass-host; nothing else in the plan moves. If any fails, the route is dropped" (p. 18).

## Status

*2026-12-09:* the owner approved running the test. Nothing of it is done: it runs after Phase 1's gate, and the Apple device is not picked yet ("Your pick, before the test", p. 2).

## Risks the plan lists for this test

From the risks list (p. 24):

- "AirPlay receiver on Android 6.0.1. Untested on the unit. Two open-source forks declare Android 6.0 support, but neither states a test on this board. AirPlay receivers are unofficial implementations, so an Apple update can break them."
- "Feed sizes on the panel. The 883 x 1920 strip and the 1080 x 608 band are fit-to-panel math. How a receiver scales and rotates the feed on this portrait-mounted panel is unknown until the test."
- "Vision Pro feed. Its 16:9 shape and whether the room is part of the feed are assumptions; Apple states only "up to 1080p" and that mirroring shares your view."
- "Exactly like Apple." "The mirror's own screens use original icons and motion, and no Apple artwork ships. Apple's real interface appears only as a live AirPlay feed from an Apple device, if the receiver test passes."

Flagged in the build audit (p. 27): "Black stays mirror" for a video feed, which "Follows from how the panel works; not measured on the glass". Also inferred there: "883 x 1920 and 1080 x 608 come from fit-to-panel math, not from Apple or a receiver's documentation", and "16:9, and the room being part of the feed, are assumptions". Listed there as unknown: "whether any AirPlay receiver runs on this unit".

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **A third receiver now declares Android 6.0.** jqssun's android-airplay-server now builds with minSdk 23 (its v0.0.36 tag carries it), and F-Droid lists v0.0.36 as "requires Android 6.0 or newer"; its README's "Android 7.0+" is out of date. ([APL-12](../research/findings.md#apl-12))

**Facts the build needs**

- All three open-source receivers keep the application id `io.github.jqssun.airplay` and the launcher activity `.MainActivity`, so step 3's command is `am start -n io.github.jqssun.airplay/.MainActivity`. ([APL-GB1](../research/findings.md#apl-gb1), [APL-GB2](../research/findings.md#apl-gb2), [APL-GB3](../research/findings.md#apl-gb3))
- **One receiver at a time.** Because the three share that application id, only one can be installed at once; switching means uninstalling the first, because their signing keys differ and their version codes are 36, 45 and 100. ([APL-GB3](../research/findings.md#apl-gb3))
- **Settings without touch.** airplay-tv-receiver's setup includes "enable AirPlay in AirPlay settings" with a remote; on a no-touch unit the README's ADB settings broadcast is the alternative: `am broadcast -n io.github.jqssun.airplay/.SettingsReceiver -a io.github.jqssun.airplay.SET_SETTING --es key "$KEY" --es value "$VALUE"`. ([APL-GB2](../research/findings.md#apl-gb2), [APL-GB1](../research/findings.md#apl-gb1))
- **Orientation (check 3).** The shared code sets no screen orientation. A resolution setting (auto, portrait, landscape or a set size) sets the size advertised to senders, from the panel's physical size with width and height swapped for portrait; auto follows the device's current orientation, and the code calls that size only an upper bound for senders. The mirroring view is sized to the stream's aspect ratio, so it fits rather than stretches. Only the eoleedi fork's README documents a portrait option. ([APL-GB1](../research/findings.md#apl-gb1), [APL-GB3](../research/findings.md#apl-gb3))
- airplay-tv-receiver publishes only debug-signed preview APKs, and its README states no test on Android 6 or on a portrait display. The eoleedi fork now publishes a prebuilt, release-signed APK (v0.1.0) with checksums. ([APL-06](../research/findings.md#apl-06), [APL-07](../research/findings.md#apl-07), [APL-09](../research/findings.md#apl-09))
- The Snapdragon 410E's listed decode has no H.265, so keep the receiver on H.264 as well as at 1080p and 30 fps. ([APL-19](../research/findings.md#apl-19))
- AirScreen relies on its vendor's cloud back end, and its newest builds need Android 7.0 or later. ([APL-15](../research/findings.md#apl-15), [APL-17](../research/findings.md#apl-17))
- The fit-to-panel numbers hold within rounding: the iPhone strip is 883.11 px wide, so whole-pixel margins are 98 and 99 px; a 16:9 band is 607.5 px tall. ([APL-GA](../research/findings.md#apl-ga))
- Not found: the Vision Pro feed's aspect ratio and whether it includes the room; any receiver test on Android 6 hardware or a portrait panel; the frame size an iPhone actually sends to a receiver that advertises a portrait size. ([findings, apple: not found](../research/findings.md#not-found-apple))

**From the follow-up round**

- **Senders.** Apple lists Vision Pro's mirroring targets as an iPhone, iPad, Mac, Apple TV 4K or "an AirPlay-compatible smart TV". A November 2026 report shows a Vision Pro mirroring to UxPlay on Linux; whether the UxPlay-based Android forks do the same is untested. UxPlay's maintainer reports an iPadOS 27 beta working, after a fix for how iOS 26/27 end mirroring. ([FUP2-36](../research/findings.md#fup2-36), [FUP2-37](../research/findings.md#fup2-37), [FUP2-38](../research/findings.md#fup2-38))
- **Codec.** An iOS 27 iPhone sent HEVC until UxPlay advertised it; the Android receiver's maintainer says Apple senders tend to switch to HEVC only above 1080p, which fits the plan's 1080p cap. ([FUP2-39](../research/findings.md#fup2-39), [FUP2-40](../research/findings.md#fup2-40))
- **Where an iPad lands.** Current iPad screens are much less elongated than the iPhone 17's, so the plan's 883 x 1920 strip does not carry over to an iPad, and no iPad figure can be given until a model is named. The sender sizes its stream to the screen the receiver advertises. ([FUP2-44](../research/findings.md#fup2-44), [FUP2-45](../research/findings.md#fup2-45))

## Not settled by the plan

- **The Apple device for the test.** Open: "iPhone, iPad or Vision Pro; each lands differently on the panel", "Your pick, before the test" (p. 2).
- **Apple's own interface on the glass.** "Only as a live AirPlay feed from an Apple device you own"; "Needs a device test", settled by "The five AirPlay checks" (p. 2).
- **What "smooth" means.** Check 4 sets "at 1080p and 30 fps" but no measure of smoothness (p. 18).
- **A pass after Phase 3.** The test "Runs any time after Phase 1's gate", yet the tile comes "in Phase 3" (p. 21); the plan does not say what happens if the test passes after Phase 3's gate.
- **The new capability.** The tile works "through one new capability in glass-host" (p. 18), and the Capability API is one of the contracts frozen at Phase 0's gate (pp. 9, 21; the owner froze none, 2026-12-08); the plan does not say how a capability is added after the freeze.
- **The board's wording differs from the plan's.** The live AirPlay signal-path board (read 2026-12-07) lists "The receiver app installs on Android 6.0.1 over ADB" (the plan: "installs and opens"), "The mirror shows up in the mirroring list on iPhone and on Vision Pro" (the plan: "the Apple device's screen-mirroring list"), and "Motion stays smooth on the Snapdragon 410E" (the plan adds "at 1080p and 30 fps"). This section follows the plan's wording.
