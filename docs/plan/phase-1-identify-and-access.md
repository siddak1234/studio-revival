# Phase 1 — Identify and access (device)

> **The plan (p. 21):** "Confirm Gen 1 and the exact board with the upstream read-only tools; get ADB authorized. Gate: real specs read off the device; nothing flashed."

| | |
|---|---|
| Where | The Mirror. |
| Track | B (`device/`, by folder, from CLAUDE.md). |
| Starts after | Nothing. "Phases 0, plus the Mac side of 3-5, run in parallel with Phase 1-2 on the device" (p. 21); but see "Not settled" below on whether it comes first. |
| Unblocks | Phase 2 and the AirPlay test (p. 20). |

## Work, from the plan

1. **Identify before anything else.** "Confirm which you have before anything else (step 1 of the roadmap)" (p. 4). "Their scripts refuse mismatched boards on purpose, so the first action is identification, never flashing" (p. 6). "Gen 1 vs Gen 2 changes everything. Unverified until you run the upstream identify tools. This is Phase 1 and it gates the rest" (p. 24).
2. **Use the upstream read-only tools.** In lulu-mirror-software-only, "doctor, devices, inspect, and verify do not reboot, unlock, erase, or flash" (p. 5). "Run the upstream inspect / verify tools to confirm the board and that ADB is authorized" (p. 18).
3. **Stay on the sanctioned path; lower-level steps are the owner's.** "Do not reinvent the low-level work. Two mature projects already handle identification, provisioning, and recovery; we build on them and treat their docs as the source of truth for anything device-specific" (p. 5). "What we rely on, stated plainly: the unit keeps its original signed bootloader and firmware; full bootloader unlock and root are not established, and recovery may need physical access to an internal USB port or buttons. It is not a remote one-click process. We plan for the sanctioned path (authorized ADB plus setting our launcher as the default HOME) and leave anything lower-level to the upstream projects' own instructions, run by you on your own device" (p. 6). "Access is through ADB, Android's standard developer bridge, not a server breach" (p. 5). CLAUDE.md: "Device-level unlock/flash steps are the upstream projects' responsibility and the owner's to run; do not vendor or author exploit code here."
4. **Review before running anything that writes.** "Upstream projects are community, unofficial work. Review the code before running anything that writes to the device; they distribute no proprietary firmware, and a checksum does not prove redistribution rights" (p. 24).
5. **Get ADB authorized.** "The upstream projects document a no-touchscreen ADB authorization flow, but the exact steps on your unit are unconfirmed until tried; recovery may need physical access to an internal USB port or buttons" (p. 24). The run flow's Connect step, which comes after Identify, begins "ADB over USB first" (p. 18); the plan does not say how ADB is connected while it is being authorized.
6. **Read the real specs off the unit.** "Hardware figures are from public teardowns and are approximate until read off your device" (p. 24). The plan's figures are the "Confirmed Gen 1 specs" table (p. 4, [build-plan.md](../build-plan.md#hardware-were-working-with)), whose identity row is product `mirror`, device `msm8916_64`, "Android 6.0.1, build IFC-6309-2.0-MIR" (p. 4). The SDK level is expected to be 23 (p. 17). Of the rest, the plan marks these as unknown or inferred until read on the device:
   - generation and exact board: "Phase 1 reads the board" (p. 2); "whether your specific unit is Gen 1 at all" (p. 27);
   - the ABI list and the screen density: "they decide which APK build fits" (p. 17); "the unit's ABI list and screen density" are unknown (p. 27);
   - display orientation: "Verify on your unit" (p. 26);
   - the GPU: "confirm with dumpsys" (p. 27);
   - the WebView: "confirm the installed WebView version on-device" (p. 27);
   - RAM and storage: unknown (p. 27). The performance budget needs "a memory ceiling taken from the real unit" (p. 22).

## Gate

"real specs read off the device; nothing flashed" (p. 21). The roadmap figure words it "real specs read off the unit" (p. 20); the run flow, "board confirmed, read-only" (p. 18).

## Status

*2026-12-08:* ready on the Mac; waiting on the Mirror.

- **Done without the unit.** adb and fastboot (Homebrew `android-platform-tools`) and scrcpy 5.0.1 are installed. lulu-mirror-software-only, at commit `efddcbd` (2026-10-20), was read before running it: at that commit `doctor` checks only the Mac, and `devices`, `inspect` and `verify` only read. Its `doctor` reports this Mac ready for inspection. `device/provisioning/readout.py` reads what `inspect` and `verify` do not; it is tested against a fake adb. The steps, in order: [device/provisioning/README.md](../../device/provisioning/README.md). *2026-12-09:* checked again, from a fresh clone at the same commit, still the project's newest: `doctor` reports this Mac ready, and the read-out's four tests pass.
- **Waiting on the owner.** The back label's FCC ID; the board label, which upstream's `inspect` and `verify` take on the owner's word (opening the case is the owner's call); the Mirror on micro-USB; whether the "Allow USB debugging?" dialog appears on the glass. If it does not, Phase 1 stops at [decision 2](README.md#decisions-for-the-owner).
- **Next.** *2026-12-17:* Phase 1 is the project's next step: everything the Mac can do before it is done ([README](README.md#where-each-section-stands)).
- **Gate:** not passed. Nothing has been read off the device yet, and nothing has been written to it.

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **ADB on stock firmware rarely gets authorized.** lemon.glass reports that on almost every stock Mirror the authorization dialog never appears, that a key planted into stock userdata fails on firmware 1.20.0 and later, and that "Some units never appear on USB at all once Android has started". lululemon-mirror-repurpose answers the dialog with scrcpy's OTG keyboard, which does not write to the device but helps only if the dialog appears. lulu-mirror-software-only instead flashes a rebuilt system image and a fresh userdata holding the owner's key, which replaces the stock system and wipes userdata; fastboot cannot read partitions back. The verifier found a newer source: a probe (Glassworks, status 2026-11-25) reports authorized ADB on one untouched stock 1.24.0 unit by overwriting only part of `/system` (the blocks of `services.jar`), and a full raw backup of `system` and `boot`, through an experimental route that relies on an exploit. Where the dialog does not appear, every documented route writes to the device, so on most units "get ADB authorized" and "nothing flashed" may not both be possible. ([DEV-20](../research/findings.md#dev-20), with its verifier note)
- **The firmware build differs between units.** Build 329 is reported on stock firmware 1.5.1, 1.19.1 and 1.21.0, build 892 on 1.24.0, and lululemon-mirror-repurpose's app-on-stock route supports build 329 only. Phase 1 has to read the full fingerprint and the stock firmware version, not only the build ID. ([DEV-04](../research/findings.md#dev-04))
- **The panel varies between units.** lemon.glass documents three panels, Samsung LTI400HN01 (40 in), Samsung-cell LM40SAMFHD700AG25WV (40 in) and BOE DV430FHM-NN5 (43 in), all 1920x1080, and says the panel type varies independently of the board generation. The plan's "Samsung LTI400HN01" at "40-inch" (p. 4) is not a fixed Gen 1 spec; record the panel in this phase. ([DEV-05](../research/findings.md#dev-05))
- **RAM and storage are reported upstream:** 1 GB of RAM and 8 GB of eMMC in lululemon-mirror-repurpose's supported-device profile, and 1 GB of memory and a 128 MB per-app heap read from a Mirror's health report. The plan lists RAM and storage as unknown (p. 27). ([DEV-25](../research/findings.md#dev-25))

**Facts the build needs**

- **Telling Gen 1 from Gen 2.** The strong identifiers are the FCC ID on the back label, the USB ID (05c6:9039 for Gen 1, 18d1:4ee7 for Gen 2) and the board marking; screen size, purchase year and branding are weak clues. Neither upstream project supports Gen 2. ([DEV-01](../research/findings.md#dev-01), [DEV-37](../research/findings.md#dev-37))
- **Upstream support is narrower than "Gen 1".** lululemon-mirror-repurpose targets stock build IFC-6309-2.0-MIR, build 329; lulu-mirror-software-only supports one board revision, MIR63A0-00-P1 / PCA#500240 RevP21. Their refusals check firmware identity (fingerprint, factory APK hashes, platform and kernel), not the board itself. lulu-mirror-software-only's `--board` flag only records the owner's word on the printed label; its docs say an Android product string or Qualcomm USB ID cannot identify the PCB revision, so reading the board label stays a manual step in this phase. ([DEV-02](../research/findings.md#dev-02), [DEV-19](../research/findings.md#dev-19))
- **What can be written, and where the fastboot button is.** As of December 2026 neither generation's bootloader has been unlocked, and on Gen 1 only the system and userdata partitions can be written; lemon.glass warns that a written `boot` partition leaves the unit stuck in fastboot, with no published fix. The fastboot button (VOL-) sits inside the case, near mains-powered parts. ([DEV-18](../research/findings.md#dev-18))
- **What the read-only tools read.** `inspect` reads nine build properties and the kernel release over ADB, and product, secure and unlock state over fastboot; `verify` adds the launcher path, screen size, free space and Wi-Fi driver state. Neither reads RAM, the ABI list, density, the WebView or the panel, so this phase's read-out must add those. The commands that change the device (configure, remote, flash) are separate. ([DEV-13](../research/findings.md#dev-13), [DEV-35](../research/findings.md#dev-35), [DEV-36](../research/findings.md#dev-36))
- **Read the security patch level too.** Whether `pm hide` can hide the stock launcher from an ADB shell (one route [Phase 2](phase-2-glass-host.md) lists for default HOME) depends on which 6.0.1 code base the unit carries: the finding says to "read the build and patch level in Phase 1, then test", and its verifier places the change between AOSP android-6.0.1_r55 (patch level 2016-07-05) and r57 (2016-08-05). The nine properties `inspect` reads do not include the patch level. ([AND-26](../research/findings.md#and-26), with its verifier note; [DEV-36](../research/findings.md#dev-36))
- **Which package is the WebView.** On Android 5 and 6 the WebView provider is the one package named by the framework resource `config_webViewPackageName`; AOSP 6.0.1 sets `com.android.webview`, a vendor can override it, and the unit's actual value must be read on the device. Upstream's health report checks both `com.google.android.webview` and `com.android.webview`. ([AND-19](../research/findings.md#and-19), [DEV-24](../research/findings.md#dev-24))
- **The tool's own needs.** Python 3.10 or later, with adb and fastboot on PATH. It declares no license, so it can be run but its code should not be copied here. ([DEV-33](../research/findings.md#dev-33), [DEV-34](../research/findings.md#dev-34))
- **The upstream unit that works runs a rebuilt Android.** lulu-mirror-software-only's verified Launcher3 unit runs its reflashed system and userdata, not stock firmware. ([DEV-14](../research/findings.md#dev-14))
- **Values reported upstream, still to be read on this unit:** 240 dpi; stock Android already presents the panel as 1080x1920 portrait; the stock WebView is Chromium 44 (44.0.2403), package not named; Qualcomm names the APQ8016E's GPU as the Adreno 306. No source gives the ABI list. ([DEV-26](../research/findings.md#dev-26), [DEV-27](../research/findings.md#dev-27), [DEV-24](../research/findings.md#dev-24), [DEV-39](../research/findings.md#dev-39), [DEV-28](../research/findings.md#dev-28))
- **No `cmd` on Android 6.** Recipes that use `adb shell cmd ...` do not apply to this unit. ([AND-28](../research/findings.md#and-28))
- **Plugging in USB drops Ethernet**, because the two share one controller. ([DEV-09](../research/findings.md#dev-09))

## Not settled by the plan

- **If the unit is not Gen 1.** The plan targets Gen 1 (p. 4) and says Gen 1 vs Gen 2 "changes everything" (p. 24). It does not say what follows if Phase 1 finds a Gen 2 unit (NXP, Android 10).
- **Whether the gate includes authorized ADB.** The work says "get ADB authorized" (p. 21), the run flow checks "that ADB is authorized" (p. 18), and the AirPlay test runs "after Phase 1, once ADB is authorized" (p. 17), but no wording of the gate names it: "real specs read off the device; nothing flashed" (p. 21), "real specs read off the unit" (p. 20), "board confirmed, read-only" (p. 18).
- **Whether Phase 1 comes first or runs beside Phase 0.** The plan says to confirm the generation "before anything else (step 1 of the roadmap)" (p. 4), though its numbered roadmap lists Phase 0 first (p. 21), and that Phase 1 "gates the rest" (p. 24). It also gives the sequence "define the contracts, then run A/C/D in parallel on the Mac while B does identification and bring-up on the device, then integrate" (p. 8), and says "Phases 0, plus the Mac side of 3-5, run in parallel with Phase 1-2 on the device" (p. 21). It does not say which work, beyond Phase 2 and the AirPlay test, waits for Phase 1's gate.
