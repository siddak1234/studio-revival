# Research findings, one by one

Generated from the research run of 2026-12-07; see [README.md](README.md) for the method and the summary. Each finding gives the plan's claim (or the open question), what the fetched source says, the URL, the exact quote, and the source tier. Findings that changed or contradicted the plan were re-checked by a separate verifier who tried to refute them; its verdict follows the finding.

Status: `confirmed`, `partly-confirmed`, `contradicted` and `not-found` apply to claims in the plan; `answered` and `unanswered` apply to questions the plan left open. Impact: `plan-changing` changes a decision, a phase or the stack; `plan-detail` is a fact the build needs; `none` is a confirmation.

Pages are data: quotes are copied as the researchers fetched them, and no page was treated as an instruction.


## Device and the upstream revival projects (`device`)

40 findings; 55 tool calls.


### DEV-01

**Hardware generations** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 25 · affects: Hardware section (p.4), Phase 1, Sources

- Plan: Two generations exist: Gen 1 is a Qualcomm board running Android 6; Gen 2 is an NXP board running Android 10 (lemon.glass).
- Finding: lemon.glass's home page lists two generations by FCC ID: Gen 1 (2AOSD-RLSYM1R0) is Qualcomm with Android 6, and Gen 2 (VPYLBEE5HY1MW) is NXP with Android 10. Its firmware guide says the Gen 2 Android 10 figure comes from one stock unit. Its identify guide says the panel varies separately from the board, and that screen size, purchase year and branding are weak clues to the generation. The strong identifiers are the back-label FCC line, the USB ID and the board marking.
- Source (3-press-or-wiki): https://lemon.glass/
- Quote:

  > 2AOSD-RLSYM1R0 Gen 1 · Qualcomm · Android 6 VPYLBEE5HY1MW Gen 2 · NXP · Android 10

- Note: https://lemon.glass/docs/mirror/firmware.md: 'Android 10, per one stock unit (hrones). Earlier research had flagged the Android release as unconfirmed, and no build fingerprint or security patch level has been published.' https://lemon.glass/docs/mirror/identify.md: 'Screen size, purchase year, branding and the reset button are weak clues for the board.' Strong checks listed there: USB ID 05c6:9039 (Gen 1) vs 18d1:4ee7 (Gen 2); board marking MIR63A0-00-P1 / PCA#500240 RevPxx vs 'Mirror v 1.1 EVT rev A08'. The home page has no date; its guides carry 'as of December 2026' lines.

### DEV-02

**Upstream support scope** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 4 · affects: Phase 1, Device access (p.5-6), Track B

- Plan: This plan targets Gen 1, the generation the mature revival projects support.
- Finding: Both projects support Gen 1 only, and more narrowly than 'Gen 1'. lululemon-mirror-repurpose targets the Qualcomm APQ8016/MSM8916 generation on one exact stock build (IFC-6309-2.0-MIR, build 329) and says NXP i.MX8 units are not supported. lulu-mirror-software-only supports one board revision, MIR63A0-00-P1 / PCA#500240 RevP21, and says a matching chipset alone is not enough.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md
- Quote:

  > The Qualcomm APQ8016/MSM8916 generation running Android 6.0.1, build `IFC-6309-2.0-MIR`. ... Later NXP i.MX8-based units are not supported

- Note: Software-only README (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md): 'The supported hardware candidate is **MIR63A0-00-P1 / PCA#500240 RevP21**, Qualcomm APQ8016/MSM8916. Check the printed board label. Other revisions need their own evidence; a matching chipset alone is insufficient.' Repurpose: last push 2026-12-07, latest release v2.2.0 on 2026-10-01. Software-only: created 2026-10-20, last push 2026-10-21, no releases or tags.

### DEV-03

**Hardware table: SoC** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 11, 26 · affects: Hardware table (p.4), On-device hardware (p.11), Build audit

- Plan: SoC: Qualcomm Snapdragon 410E (APQ8016E), 4x Cortex-A53 @ 1.2 GHz
- Finding: The mdthats.me teardown names the chip (Snapdragon 410E / APQ 8016E), the Cortex-A53 core and the 1.2 GHz maximum clock, but not the core count. Two other sources supply 'four cores'. Qualcomm's own APQ8016E page says quad-core up to 1.2 GHz with 32-bit and 64-bit support. lululemon-mirror-repurpose's voice doc mentions the four processor cores of a first-generation Mirror.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > it uses a Qualcomm Snapdragon 410E (APQ 8016E), an ARM Cortex-A53 microprocessor with a max clock speed of 1.2GHz.

- Note: Qualcomm (https://www.qualcomm.com/products/technology/processors/application-processors/apq8016e): 'Quad-core up to 1.2GHz with both 32-bit and 64-bit support'. Repurpose docs/voice.md (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/voice.md): 'uses about half of one of the four processor cores for as long as it listens'. lemon.glass hardware.md: 'the bootloader reports `MSM8916`'. The teardown has no post date (signed 'MD 2026').

### DEV-04

**Hardware table: platform ID** · pdf-claim · status `confirmed` · impact `plan-changing` · plan pp. 4, 26 · affects: Phase 1, Hardware table (p.4), Track B, Risks

- Plan: Platform ID: product mirror, device msm8916_64; Android 6.0.1, build IFC-6309-2.0-MIR
- Finding: lululemon-mirror-repurpose states the full stock fingerprint: product mirror, device msm8916_64, Android 6.0.1 (API 23), build ID IFC-6309-2.0-MIR, build number 329, security patch 2016-02-01. The build number is not the same on every unit. lemon.glass's firmware table lists build 329 on stock firmware 1.5.1, 1.19.1 and 1.21.0, but build 892 on 1.24.0. The repurpose app-on-stock route supports build 329 only, and only with ADB already authorized. Phase 1 therefore has to read the full fingerprint and the stock firmware version, not just the build ID, before choosing a path.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md
- Quote:

  > `adb shell getprop ro.build.fingerprint` should report `mirror/mirror/msm8916_64:6.0.1/IFC-6309-2.0-MIR/329:user/release-keys`

- Note: https://lemon.glass/docs/mirror/firmware.md (tier 3): '| 1.24.0 | not reported | 892 | `g4869d64961b` | 2022-10-31 |' and '| Mirror Repurpose (app on stock) | Build 329 only, with adb already authorized | Fingerprint and factory APK hashes checked'. Repurpose docs/supported-devices.md: '| Security patch string | `2016-02-01` |'. Factory system APKs that repurpose hash-checks (tools/device-profiles/ifc6309-mirror-329.json): co.mirror.datacap, com.mirror.launcher, com.mirror.services.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md

  > With ADB connected, `adb shell getprop ro.build.fingerprint` should report `mirror/mirror/msm8916_64:6.0.1/IFC-6309-2.0-MIR/329:user/release-keys`.

### DEV-05

**Hardware table: display** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 4, 11, 26 · affects: Hardware table (p.4), Risks, Build audit

- Plan: Display: Samsung LTI400HN01, 40-inch, 1920x1080 SVA
- Finding: The teardown states this panel for its own unit. The panel is not fixed across Gen 1, though. lemon.glass documents three panels: Samsung LTI400HN01 (40 in), Samsung-cell LM40SAMFHD700AG25WV (40 in) and BOE DV430FHM-NN5 (43 in). It says panel type varies independently of the board generation and that all three are 1920x1080. lulu-mirror-software-only's panel research lists the same three. The 1080x1920 render target therefore holds, but the hardware table should not present LTI400HN01 at 40 in as a fixed Gen 1 spec; Phase 1 should record the panel.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > The LCD panel is a Samsung LTI400HN01 : a 40" 1920x1080 SVA panel.

- Note: https://lemon.glass/docs/mirror/hardware.md: 'Three panels are documented: Samsung LTI400HN01 (40 in), Samsung-cell LM40SAMFHD700AG25WV (40 in) and BOE DV430FHM-NN5 (43 in). Panel type varies independently of the board generation.' and '| Screen | 1920x1080 LCD, 40 in (Samsung panels) or 43 in (BOE panel), mounted in portrait |'. Software-only hardware/research/panels.md lists BOE DV430FHM-NN5, LM40SAMFHD700AG25WV and Samsung LTI400HN01. Software-only docs/COMPATIBILITY.md: 'Its LCD covers roughly the upper two-thirds of the upright mirror; the rest is reflection only.'

### DEV-06

**Hardware table: camera** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 11 · affects: Hardware table (p.4), On-device hardware (p.11), Track C

- Plan: Camera: OmniVision OV5640, 5 MP, up to 2592x1944, 1080p30, fisheye lens
- Finding: The teardown states OV5640, 5 MP, 2592x1944 maximum, 1080p at 30 fps and a fisheye lens. It also gives the module marking (JAL-2721 V3.1) and says the lens is held mechanically. lulu-mirror-software-only's board doc adds that the camera is fixed-focus.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > The camera is an OmniVision OV5640 (JAL-2721 V3.1). It's 5MP with a maximum image resolution of 2592x1944 which drops to 1080p at 30fps. The wide field of view comes from a simple fisheye lens that's mechanically trapped in place.

- Note: Software-only hardware/boards/mir63a0-revp21.md: '| Camera | Fixed-focus OV5640; ...'. The 1080p30 figure describes the sensor. Measured app-level rates on the unit are in DEV-21.

### DEV-07

**Hardware table: microphones** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 11 · affects: Hardware table (p.4), On-device hardware (p.11)

- Plan: Microphones: 2-mic array + CX20921 far-field voice processor
- Finding: The teardown states a CX20921 far-field voice input processor with a two-microphone array. It adds that the board connects directly to the mainboard, does echo cancellation and voice processing locally, and has an unused USB-style terminal.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > The microphone board is built around a CX20921 far-field voice input processor and supports a two-microphone array.

- Note: Teardown also: 'It connects directly to the mainboard and handles echo cancellation and voice processing locally.'

### DEV-08

**Hardware table: speakers** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 11 · affects: Hardware table (p.4)

- Plan: Speakers: 2x downward-facing with TI TPA3116D2 Class-D amp
- Finding: The teardown states a TPA3116D2-based Class-D amplifier board and two unlabelled downward-facing speakers.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > Audio output is handled by a board based on the TI TPA3116D2, a widely used Class-D amplifier capable of 50W stereo or 100W mono operation. The speakers used are 2 unlabled downward facing speakers.

### DEV-09

**Hardware table: Wi-Fi/BT** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 11 · affects: Hardware table (p.4), On-device hardware (p.11), Phase 1

- Plan: Wi-Fi / BT: Qualcomm WCN3660B
- Finding: The teardown states a Qualcomm WCN3660B for Wi-Fi and Bluetooth, on the underside of the board. lemon.glass adds a detail for Phase 1 and the LAN control plane: the unit has a working Ethernet jack, but plugging in the micro-USB cable (the ADB path) drops the Ethernet link, because the two share one controller.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > On the bottom of the board, there is a Qualcomm WCN3660B providing Wifi and bluetooth.

- Note: https://lemon.glass/docs/mirror/hardware.md (tier 3): 'The board's Ethernet jack works under Android, and the stock 1.24.0 kernel loads the `smsc75xx` USB Ethernet driver. Plugging in the micro-USB cable drops the Ethernet link, because USB and Ethernet share one controller on this chip.'

### DEV-10

**Hardware table: power** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4, 27 · affects: Hardware table (p.4), Build audit

- Plan: Power: MP118TX supply with 24V/12V/5V rails (inferred, not measured)
- Finding: The teardown names an MP118TX supply. It derives the rails from vendor listings, not from measurement: 24 V at 5 A, 12 V at 5 A, 5 V at 2 A, and a 5 V 0.5 A standby rail. That matches the PDF's 'inferred, not measured' label. The PDF row leaves out the currents and the standby rail.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > The power supply is a dedicated MP118TX unit commonly used in digital signage. After tracking down multiple vendor listings and comparing specifications, it appears capable of supplying: 24V @ 5A 12V @ 5A 5V @ 2A 5V @ 0.5A (standby)

- Note: lemon.glass hardware.md calls it 'Megmeet MP118TX' and says 'The rails add up to about 190 W.' It also warns: 'the backlight driver outputs measured 52 to 60 V DC on two owners' units.'

### DEV-11

**Hardware table: touch** · pdf-claim · status `confirmed` · impact `none` · plan pp. 1, 4 · affects: Hardware table (p.4), System architecture

- Plan: Touch: none; control is from phone or computer
- Finding: lulu-mirror-software-only states the screen has no touch layer. lemon.glass says neither generation has a touch controller. lululemon-mirror-repurpose says the Mirror has no touchscreen and no keys.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > The screen has no touch layer; setup and everyday control happen from your computer or phone.

- Note: lemon.glass hardware.md: '| Touch | None | Neither generation has a touch controller'. Repurpose docs/architecture.md: 'A Mirror has no touchscreen and no keys, so nobody can dismiss a screen that Android puts in front of the dashboard'.

### DEV-12

**Stock software status** · pdf-claim · status `confirmed` · impact `none` · plan pp. 4 · affects: Hardware section (p.4)

- Plan: The stock software is dead: Lululemon no longer allows new accounts, so without an existing login the factory app stops at a loading screen (mdthats.me).
- Finding: The teardown states that new accounts can no longer be created, that the stock software stops at a loading screen while trying to connect, and that even its phone-setup Wi-Fi step leads nowhere without an account.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > Because this unit has never been connected to my Wi-Fi, and Lululemon no longer allows new accounts to be created, this is as far as the stock software will go. The system powers on just fine, and then shows a loading screen while trying to connect to the internet.

- Note: Teardown also: 'New user accounts can no longer be created, and without an existing login the stock software is unusable.'

### DEV-13

**lulu-mirror-software-only read-only tooling** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5, 26 · affects: Device access (p.5), Phase 1

- Plan: Its tooling is read-only until you opt in: doctor, devices, inspect and verify do not reboot, unlock, erase or flash.
- Finding: The README says the doctor, devices and inspect examples only inspect, and it calls verify read-only. The code matches: inspect runs only getprop, uname and fastboot getvar, and verify adds pm path, wm size, df and one more getprop. The commands that change the device are separate and explicit: configure changes settings, the remote's buttons change the device, and flash replaces partitions and needs --confirm. plan and bundle make no device writes.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > These commands only inspect the host/device. They do not reboot, unlock, erase, flash, record microphone audio, capture the camera or change ADB authorization.

- Note: Same README, on verify: 'Start with the read-only check below; it does not change orientation, power state, settings or authorization.' And: 'Starting the remote serves its control page; using its buttons can change the device'.

### DEV-14

**lulu-mirror-software-only verified unit** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 5, 25 · affects: Device access (p.5), Sources, Phase 1

- Plan: It confirmed a working Android 6.0.1 unit with Launcher3, authorized ADB, Wi-Fi, speakers, and microphone.
- Finding: The README lists these items, but the unit runs a reconstructed Android 6.0.1: the project rebuilt and flashed the system and userdata partitions. It is not stock Mirror firmware, whose launcher is com.mirror.launcher. Only the bootloader, boot image, kernel, recovery and board firmware are original. STATUS.md (as of 2026-10-20) says one RevP21 unit was verified in September 2026 and that Wi-Fi, speaker, microphone and ADB still need second-owner validation. The README says the extracted pipeline has not yet produced a hardware-accepted replacement release. So the working-Launcher3 result describes the reflash route, not the plan's stock-firmware 'sanctioned path'.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > The verified unit runs reconstructed Android 6.0.1, Launcher3, authorized ADB, Wi-Fi, speakers and microphone while retaining its original signed bootloader, boot image, kernel, recovery and board firmware.

- Note: STATUS.md (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/docs/STATUS.md): '| Usable Android 6.0.1 on original board | Verified on one RevP21 unit in September 2026 |' and '| Wi-Fi, speaker, microphone, ADB | Verified on original unit; second-owner validation needed |'. RECOVERY.md: 'Recovery replaces system and, when needed, userdata. Replacing userdata deletes installed applications and personal data.' Lead only (tier 4): comments on software-only issue #11 from 2026-10-30 report other RevP21 owners getting Launcher3, ADB and Wi-Fi working. Stock launcher package: 'com.mirror.launcher' (repurpose tools/device-profiles/ifc6309-mirror-329.json).

### DEV-15

**lulu-mirror-software-only camera (Sources line)** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 25 · affects: Sources, Build audit, Track C

- Plan: Sources: lulu-mirror-software-only confirmed working Android 6.0.1 unit with ADB, Wi-Fi, speakers, mic, camera.
- Finding: The project does not list the camera as verified. STATUS.md rates it 'Research image usable', with a dark, noisy image and intermittent startup. The camera fixes for the new image have passed host checks only, and hardware acceptance is still pending. The Sources line should say 'camera usable on research image, with limits', not 'confirmed'.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/docs/STATUS.md
- Quote:

  > | Camera | Research image usable with dark/noisy image and intermittent startup limitations |

- Note: STATUS.md is dated 'As of October 20, 2026'. Same file: 'Integrated firmware passed the host checks recorded below; hardware acceptance remains pending.'

### DEV-16

**lululemon-mirror-repurpose scope and licence** · pdf-claim · status `confirmed` · impact `none` · plan pp. 6, 25 · affects: Device access (p.6), Sources, Phase 6

- Plan: lululemon-mirror-repurpose ships a full replacement home app, phone web controls, and signed OTA with rollback (Apache-2.0).
- Finding: The README describes all four. Mirror Home is a normal Android HOME app. A device-hosted web app handles phone and desktop control. An optional OTA Supervisor (a device owner) installs only authenticated, release-signed Home APKs, health-checks them and restores the known-good release. The licence is Apache-2.0, and the GitHub API reports the same. Two caveats: LAN OTA is optional and depends on device-owner enrollment (see DEV-32), and Silvering, the project's own rebuilt OS, is not installable yet: no unit runs it.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md
- Quote:

  > **OTA Supervisor**: an optional boot-persistent Android device-owner app that accepts only authenticated, release-signed Mirror Home APKs, health-checks them, and restores the local known-good release after failure.

- Note: README: 'Apache-2.0. See `LICENSE` and `NOTICE`.' and 'Silvering ... is not installable yet: no unit runs it.' GitHub API: license Apache-2.0, last push 2026-12-07T17:30:47Z, latest release v2.2.0 (2026-10-01).

### DEV-17

**lululemon-mirror-repurpose platform facts** · pdf-claim · status `confirmed` · impact `none` · plan pp. 25 · affects: Sources

- Plan: Confirms SoC generation, Android 6.0.1, FCast, Media3.
- Finding: The README states the Qualcomm APQ8016/MSM8916 generation, Android 6.0.1 (API 23), Media3 (HTTP(S), HLS, DASH, RTSP) and FCast v3. architecture.md adds three details: Media3 is pinned at 1.9.0, whose minimum API is 23; FCast uses TCP 46899; and Chromecast is not offered because the Cast receiver stack needs Google services this firmware lacks.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md
- Quote:

  > Media3 supports HTTP(S), HLS, DASH, and RTSP, while FCast v3 provides open LAN casting.

- Note: docs/architecture.md: 'pinned Media3 1.9.0, whose minimum API is 23', 'Mirror Home instead implements the open FCast v3 protocol on TCP 46899', and 'the proprietary Cast receiver stack depends on Google services unavailable on this firmware.'

### DEV-18

**Boot chain, unlock, root, physical access** · pdf-claim · status `confirmed` · impact `none` · plan pp. 6, 23, 24, 26 · affects: Device access (p.6), Risks, CLAUDE.md

- Plan: The unit keeps its original signed bootloader and firmware; full bootloader unlock and root are not established; recovery may need physical access to an internal USB port or buttons; it is not a remote one-click process.
- Finding: lulu-mirror-software-only's README states every part: the original signed bootloader, boot image, kernel, recovery and board firmware are kept; neither a bootloader unlock nor unrestricted root is established; physical access to internal USB or buttons may be needed; and it is not a remote one-click unlock. lemon.glass adds, as of December 2026, that neither generation's bootloader has been unlocked. On Gen 1 only the system and userdata partitions can be written, and the fastboot VOL- button is inside the case.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > Software-only can still require physical access to internal USB or buttons; it does not mean a remote one-click unlock.

- Note: Same README: 'This does not establish a bootloader unlock or unrestricted root.' https://lemon.glass/docs/mirror/software-and-boot.md: 'Both Mirror generations start from boot code signed by the manufacturer, and neither bootloader has been unlocked as of December 2026.' and 'Never write the `boot`, `aboot`, `recovery` or any partition other than `system` and `userdata` on a Gen 1. A written `boot` partition leaves the unit stuck in fastboot, and no published fix exists.' https://lemon.glass/docs/mirror/gen1-access.md: 'The fastboot button (VOL-, SW3) sits inside the case, near mains-powered parts.'

### DEV-19

**Mismatch refusal** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 6 · affects: Phase 1, Device access (p.6)

- Plan: Their scripts refuse mismatched boards on purpose, so the first action is identification, never flashing.
- Finding: Both projects refuse on purpose, but what they check is firmware identity, not the board itself. lululemon-mirror-repurpose refuses privileged steps when the build fingerprint or factory APK hashes don't match. lulu-mirror-software-only refuses setup, verify and flash unless the platform and kernel release match its profile, and flash also needs an exact confirmation string. Its board check is only what the owner types: the --board flag records the owner's confirmation and does not verify the printed label electronically. Reading the board label stays a manual Phase 1 step.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md
- Quote:

  > Installation scripts refuse to apply privileged artifacts when the build fingerprint or source APK hash does not match.

- Note: Software-only docs/COMPATIBILITY.md (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/docs/COMPATIBILITY.md): 'Confirm the printed board label before selecting a profile. An Android product string or Qualcomm USB ID cannot identify the PCB revision. `--board` records your confirmation; it does not electronically verify the label.' recovery/flash.py: "raise RecoveryError('A compatible, explicitly selected device must be in fastboot.')".

### DEV-20

**No-touchscreen ADB authorization** · pdf-claim · status `confirmed` · impact `plan-changing` · plan pp. 6, 24 · affects: Phase 1, Device access (p.6), Risks, Track B, CLAUDE.md

- Plan: The upstream projects document a no-touchscreen ADB authorization flow, but the exact steps on your unit are unconfirmed until tried.
- Finding: Both projects document a flow, but the flows are very different, and the stock-firmware one rarely works. lululemon-mirror-repurpose uses scrcpy's OTG mode (an AOA keyboard) to approve Android's RSA dialog on the glass. That only works if the unit shows the dialog, and the project does not enable USB debugging, install keys or bypass the prompt. lulu-mirror-software-only instead flashes a rebuilt system image plus a fresh userdata image holding the owner's ADB public key, via fastboot with VOL- held. That replaces system and wipes userdata. lemon.glass reports that on almost every stock Mirror the dialog never appears; only one unit, on firmware 1.5.1, showed it. A key pre-planted into stock userdata fails on firmware 1.20.0 and later. Glassworks' probe of stock 1.24.0 agrees: there is no touchscreen to approve the prompt, and stock adbd ignores adb_keys. The plan's 'sanctioned path' (authorized ADB on stock, then set HOME) may therefore be unreachable on most units. Getting ADB may mean reflashing system, which destroys the stock firmware, and fastboot cannot read partitions back, so no full backup is possible first.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/provisioning.md
- Quote:

  > This project does not enable USB debugging, install ADB keys, or bypass Android's authorization prompt. ... scrcpy's USB OTG mode can present the computer keyboard to Android through AOAv2 HID without using ADB.

- Note: https://lemon.glass/docs/mirror/gen1-access.md (tier 3): 'On almost every stock Mirror the dialog never appears, so adb stays `unauthorized`.' and '| 1.20.0 and later | No prompt | Fails, stays `unauthorized` |' and 'Some units never appear on USB at all once Android has started'. Glassworks (https://github.com/GlassworksHQ/glassworks/blob/main/frames/lululemon-mirror/research/stock-firmware-probe.md, tier 2, status dated 2026-11-25): 'there is no touchscreen to approve an ADB prompt, stock `adbd` ignores `/data/misc/adb/adb_keys`, and flashing a replacement `system.img` permanently destroys stock firmware.' Glassworks reports a userdata-only route on stock 1.24.0. That route is outside the plan's sources, and the plan's CLAUDE.md exploit boundary would need to cover it. Software-only RECOVERY.md: 'prepare fresh userdata with your own ADB public key'. lemon.glass software-and-boot.md: reading partitions over fastboot is 'Refused or unsupported, so no backup is possible over fastboot'.

- **Verifier:** not upheld (medium confidence). The ADB-flow description is confirmed: repurpose uses scrcpy OTG only when the on-glass RSA dialog is visible and does not enable USB debugging/install keys/bypass the prompt (provisioning.md); lulu-mirror-software-only full-flashes a rebuilt system image plus a fresh userdata holding the owner's ADB key over fastboot with VOL- held, replacing system and wiping userdata (RECOVERY.md: 'Recovery replaces system and, when needed, userdata'); the prompt appears on only one 1.5.1 unit; pre-planted userdata keys fail on 1.20.0+ (gen1-access.md table). But two trailing conclusions are out of date, refuted by the newer Glassworks stock-firmware-probe (verified 2026-11-25), a source lemon.glass itself cites: (1) authorized USB ADB was opened on an UNTOUCHED stock 1.24.0 unit by overwriting only services.jar's physical blocks, keeping the rest of /system untouched with SELinux Enforcing and rollback as simple as reflashing the original 589 blocks, so getting ADB need NOT reflash/destroy stock firmware; (2) a full raw system+boot backup of untouched stock 1.24.0 was verified via the dpmd-hook kernel-module method, so 'no full backup is possible first' is false (fastboot still cannot read partitions back, but a full backup is now obtainable through this reversible route). Caveat: this route is experimental, one-unit, and relies on an exploit the plan's no-exploit rule may exclude, so the finding's practical thrust (the 'sanctioned authorized-ADB-on-stock' path is unreachable on most units) still stands; only its absolute backup/destroy claims no longer hold.
  Source: https://github.com/GlassworksHQ/glassworks/blob/main/frames/lululemon-mirror/research/stock-firmware-probe.md

  > Status (2026-11-25): Phase 1, Phase 2 surgical USB ADB, and Step 4 full raw `system` + `boot` backup via the `dpmd` hook are all verified on an untouched stock `1.24.0` Mirror.

### DEV-21

**Camera on the research image** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 11, 24 · affects: Risks, On-device hardware (p.11), Track C, Phase 4

- Plan: Preview, photos, and software-encoded video are reported working on a research image with brightness/startup limits.
- Finding: lulu-mirror-software-only states exactly this. The 'research image' is that project's rebuilt Android with a replacement HY22 camera userspace and a patched HAL and Snapcam. It is not stock firmware. Its camera README adds that software recording ran at about 23 fps, not a guaranteed 30, and that image quality, repeated startup, photo/video rotation and A/V sync still need physical acceptance on the new image. On stock firmware, lululemon-mirror-repurpose opens the camera only for a 160x120 motion monitor (DEV-38).
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > Camera preview, photos and software-encoded video work on the research image, with brightness and startup limitations.

- Note: Software-only camera/README.md (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md): 'The original research camera was dark/noisy and sometimes failed to start; software recording was roughly 23 fps rather than guaranteed 30 fps.' and 'Its original kernel and replacement HY22 camera userspace disagree about sensor structure sizes'. The '1080p30 cap' on page 11 is the sensor's rating from the teardown, not something shown on this platform.

### DEV-22

**Microphones in stock use** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 11 · affects: On-device hardware (p.11), Track C

- Plan: Mics: far-field processor present but lightly used in stock; validate capture.
- Finding: 'Lightly used in stock' is the teardown author's belief, not a test, and no source measures how stock firmware uses the CX20921. On capture: lululemon-mirror-repurpose runs on-device voice commands from the microphone on a first-generation Mirror, with the recogniser holding about 125 MB and half of one core while it listens. Speech from the Mirror's own speakers is not cancelled out. RECORD_AUDIO has to be granted over ADB or by the OTA supervisor, because there is nothing on the glass to tap 'Allow' on.
- Source (2-independent-technical): https://mdthats.me/projects/lululemon-smart-mirror-p1/
- Quote:

  > From what I was able to learn about the mirror, I don't think it utilizes any voice commands or even the microphone in any significant capacity.

- Note: Repurpose docs/voice.md (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/voice.md): 'Speech from the Mirror's own speakers. Its microphones hear them near full scale and the words do not survive.' and 'A Mirror has nothing to tap "Allow" on.' Grant command: 'adb shell pm grant dev.mirror.repurpose android.permission.RECORD_AUDIO'.

### DEV-23

**Gap a: default HOME and root** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6, 10 · affects: Phase 2, Device access (p.6), Track B, CLAUDE.md, Risks

- Plan: Gap a: How do the upstream projects make a replacement app the default HOME on this unit, and does it need root? (Plan p.6 'setting our launcher as the default HOME'; p.10 glass-host 'sets default HOME'.)
- Finding: No root is needed, but an app cannot make itself the default HOME. lululemon-mirror-repurpose's steps: (1) install over ADB with install-home or 'adb install -r -g'; this does not select default HOME. (2) Run 'adb shell am start -a android.settings.HOME_SETTINGS' and pick Mirror Home through 'scrcpy --no-audio', or answer the HOME chooser with 'Always'. (3) Check with 'adb shell am start -a android.intent.action.MAIN -c android.intent.category.HOME'. The project warns not to use a modern 'set-home-activity' recipe on Android 6. It also says the vendor image may not expose a usable HOME settings screen. The only documented fallback is an optional, transient UID-1000 'System Helper', installed through 'a device-specific signature-verification flaw'. The helper must be restored to the factory APK before any reboot. The factory launcher stays installed as a second HOME and can put its setup screen over the dashboard; Mirror Home runs a foreground watchdog and kills the launcher's idle process to stop this. lulu-mirror-software-only's configure command does not select a new launcher; on its rebuilt image HOME is Launcher3. Plan impact: the glass-host cannot 'set default HOME' itself. If the chooser is not available on a unit, the only upstream route is the flaw-based helper, which needs a decision under the plan's no-exploit-code rule.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/getting-started.md
- Quote:

  > Mirror Home must be the preferred Android HOME activity. Installing/launching it does not set this preference. ... adb shell am start -a android.settings.HOME_SETTINGS ... Do not substitute a modern Android `set-home-activity` recipe for this Android 6 workflow.

- Note: README (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md): '**System Helper**: an optional, narrowly scoped, transient UID-1000 helper installed through a device-specific signature-verification flaw. It applies persistent kiosk/default-HOME settings and must be restored to the factory APK before reboot.' getting-started.md: 'This guide has not been clean-room tested from an untouched stock Mirror.' and the Settings manifest 'does not prove this vendor image exposes a usable selection screen.' architecture.md: 'The factory launcher stays installed as a second HOME app.' Software-only docs/REMOTE.md: '`configure` marks Android's first-run setup complete, locks the measured portrait rotation, wakes/dismisses the keyguard and goes Home. It does not select a new launcher or install optional apps.' Mirror Home's manifest declares MAIN + DEFAULT + HOME + LAUNCHER. The repurpose Silvering image replaces the launcher at build time ('LOCAL_OVERRIDES_PACKAGES := Launcher2 Launcher3') but is not installable yet.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/getting-started.md

  > Required outcome, optional mechanism: Mirror Home must be the preferred Android HOME activity. Installing/launching it does not set this preference. ... adb shell am start -a android.settings.HOME_SETTINGS ... Do not substitute a modern Android `set-home-activity` recipe for this Android 6 workflow.

### DEV-24

**Gap b: stock WebView version** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 27 · affects: WebView section (p.5), Build audit, Risks, Phase 1

- Plan: Gap b: Does any upstream doc state the stock WebView or Chrome package and version on the unit? (Plan p.5/27: '~2016-era WebView', inferred.)
- Finding: lululemon-mirror-repurpose states the version but not the package. The Mirror draws its dashboard in the Chromium 44 WebView that shipped with Android 6.0.1, version generation 44.0.2403, which the project calls a 2015 browser engine. That confirms the plan's 'too old' finding but dates the engine to about 2015, not '~2016'. Neither project's docs name the package. Mirror Home's health report checks both com.google.android.webview and com.android.webview and reports whichever it finds, so an on-device read is still needed. lululemon-mirror-repurpose renders its own dashboard in this stock WebView: its web assets are written for the 2015 engine and tested on an API 23 emulator with the same WebView generation.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/validation.md
- Quote:

  > The MIRROR runs Android 6.0.1 (API 23) and draws its dashboard in the Chromium 44 WebView that shipped with it. The Android SDK's `system-images;android-23;default;x86_64` image has the same API level and the same WebView generation (44.0.2403)

- Note: validation.md also: 'JavaScript and CSS that a 2015 browser engine does not understand'. HealthReport.java checks '"com.google.android.webview", "com.android.webview"'. Lead only (tier 4, comment on software-only issue #11, 2026-12-04): on a rebuilt image, an owner overlaid config_webViewPackageName to com.google.android.webview and ran WebView 106, which they describe as the last for Android 6. Passed to the android-platform lens; not verified here.

### DEV-25

**Gap c: RAM and storage** · gap-question · status `answered` · impact `plan-changing` · plan pp. 27 · affects: Build audit, Risks, Decisions table, Phase 2

- Plan: Gap c: Does any upstream doc state RAM or storage? (Plan p.27 lists RAM/storage as unknown, deliberately omitted.)
- Finding: Yes. lululemon-mirror-repurpose's supported-device profile gives 1 GB RAM and 8 GB eMMC. Its emulator suite copies values read from a real Mirror's health report: 1 GB of memory and a 128 MB per-app heap. Its voice doc measured about 930 MB of memory visible on a first-generation Mirror, and os-replacement.md repeats 1 GB and 8 GB. This fills the plan's 'unknown' RAM and storage entry. It also gives a hard memory ceiling for the bundled-engine decision: the project reports memory pressure from Mirror Home plus its roughly 125 MB voice recogniser, including restarts during app installs.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/supported-devices.md
- Quote:

  > | RAM / eMMC | 1 GB / 8 GB |

- Note: docs/validation.md: 'a 1080x1920 portrait panel at 240 dpi with no navigation bar, no touchscreen and no keys, 1 GB of memory and a 128 MB app heap' and 'The virtual device's density, memory, heap size, lack of input devices and power settings were read from a Mirror's health report (`device.display`, `device.input`, `device.power`, `memory.systemTotalKb` and `memory.javaHeapMaxKb`).' docs/voice.md: 'holds about 125 MB of the 930 MB of memory'. docs/architecture.md: 'A Mirror has little memory to spare once voice commands are listening'. lemon.glass software-and-boot.md: the userdata ext4 is 5,583,441,920 bytes, and there is no microSD slot. The software-only project gives no capacity (hardware/research/qualcomm.md: 'we did not turn that marking into a RAM/storage capacity').

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/supported-devices.md

  > | RAM / eMMC | 1 GB / 8 GB |

### DEV-26

**Gap c: screen density** · gap-question · status `answered` · impact `plan-detail` · plan pp. 27 · affects: Build audit, Designs, Phase 1

- Plan: Gap c: Does any upstream doc state the screen density? (Plan p.27 lists it as unknown.)
- Finding: 240 dpi. lululemon-mirror-repurpose's emulator suite sets the virtual panel to 240 dpi, described as the Mirror's own density, and says the value was read from a Mirror's health report. Its health API reports pixel size, density and refresh rate, so the owner can read the value on the device.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/validation.md
- Quote:

  > | `--density DPI` | Screen density of the virtual panel (default 240, the Mirror's). |

- Note: docs/protocol.md: '`display` (pixel size, density, refresh rate, and whether the panel is `on`)'.

### DEV-27

**Gap c: display orientation** · gap-question · status `answered` · impact `plan-detail` · plan pp. 4, 11, 26 · affects: On-device hardware (p.11), Phase 2, Build audit, Designs

- Plan: Gap c: Does any upstream doc state the display rotation/orientation of the stock UI? (Plan p.11 'rotate in the host'; p.26 orientation flagged as inferred.)
- Finding: On stock firmware, Android already presents the panel as portrait: 1920x1080 physical, 1080x1920 logical. lululemon-mirror-repurpose's Mirror Home only declares android:screenOrientation="portrait" and does no rotation of its own. lemon.glass reports the stock boot animation is 1080x1920 portrait. On lulu-mirror-software-only's rebuilt Android, rotation is an Android setting: configure sets accelerometer_rotation=0 and user_rotation=3, the panel's measured upright rotation of 270 degrees. This resolves the plan's 'inferred' orientation flag. On stock, page 11's 'rotate in the host' is unnecessary: the host only locks portrait. Also, a Mirror tells Android it is not on mains power, so the display stays on only while a window asks for that, and by factory default turns off after ten minutes.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/supported-devices.md
- Quote:

  > | Display | 1920×1080 physical, 1080×1920 logical portrait |

- Note: Software-only recovery/setup.py (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/recovery/setup.py): '# This panel's measured upright portrait rotation is 3 (270 degrees).' Mirror Home AndroidManifest.xml: 'android:screenOrientation="portrait"'. lemon.glass software-and-boot.md: '`/system/media/bootanimation.zip` (22,901 bytes, 1080x1920 portrait on stock 1.24.0)'. Repurpose validation.md: 'A Mirror tells Android it has no mains power, so Android's "stay awake while charging" never applies to it: its display stays on only while a window asks for that, and from the factory turns off ten minutes after.'

### DEV-28

**Gap c: ABI list** · gap-question · status `unanswered` · impact `plan-detail` · plan pp. 27 · affects: Build audit, Phase 1, Phase 2

- Plan: Gap c: Does any upstream doc state the ABI list (ro.product.cpu.abilist)? (Plan p.27 lists it as unknown.)
- Finding: No fetched upstream doc gives ro.product.cpu.abilist. The evidence is only indirect: the device name is msm8916_64; Qualcomm says the APQ8016E supports both 32-bit and 64-bit; lululemon-mirror-repurpose ships arm64-v8a and armeabi-v7a native libraries and copies Mirror Home's arm64 libraries into its Silvering system image. None of that is the exact ABI list, so it has to be read on the device in Phase 1.
- Source (none): (none)
- Quote:

  > (none)

- Note: Indirect only: android/mirror-home/build.gradle 'abiFilters "arm64-v8a", "armeabi-v7a", "x86_64"' with the comment 'Mirrors are ARM devices.'; silvering/device/apps/Android.mk 'with Mirror Home's arm64 libraries'; Qualcomm APQ8016E page 'both 32-bit and 64-bit support'.

### DEV-29

**Gap d: repurpose build configuration** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10, 22, 23 · affects: Phase 2, Track B, Repository scaffold, CLAUDE.md

- Plan: Gap d: lululemon-mirror-repurpose Android build config: minSdk, targetSdk, compileSdk, AGP, Kotlin and Gradle versions, UI toolkit.
- Finding: Android Gradle Plugin 8.8.2 (root build.gradle) and Gradle 8.12 (wrapper). compileSdk 35, minSdk 23 and targetSdk 35 for both mirror-home and ota-updater. Java source and target level 11, built with JDK 17, SDK Platform 35 and Build Tools 35.0.0. No Kotlin: there is no Kotlin plugin and all app sources are .java. No Jetpack Compose: classic Android Views plus a WebView and Media3 UI. Dependencies: Media3 1.9.0 (exoplayer, dash, hls, rtsp, ui), NanoHTTPD 2.3.1, ZXing core 3.5.3, Vosk Android 0.3.75, and JNA 5.15.0, pinned because later JNA needs Android 7. ABI filters: arm64-v8a, armeabi-v7a, x86_64. Release signing comes from a local keystore.properties. The plan's glass-host is Kotlin; this is a working Java reference for targetSdk 35 with minSdk 23.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/build.gradle
- Quote:

  > compileSdk 35 ... minSdk 23 ... targetSdk 35 ... sourceCompatibility JavaVersion.VERSION_11

- Note: Root build.gradle (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/build.gradle): 'id "com.android.application" version "8.8.2" apply false'. gradle/wrapper/gradle-wrapper.properties: 'distributionUrl=https\://services.gradle.org/distributions/gradle-8.12-bin.zip'. README: 'Use JDK 17, SDK Platform 35, Build Tools 35.0.0, and the checked-in Gradle wrapper.' build.gradle: '// Vosk asks for JNA 5.18.1, which Android 6 cannot load'. GitHub's language list shows Java, no Kotlin.

### DEV-30

**Gap d: WebView or GeckoView** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 22 · affects: WebView section (p.5), Decisions table, Phase 2

- Plan: Gap d: Does lululemon-mirror-repurpose embed a WebView or GeckoView?
- Finding: It embeds the stock system android.webkit.WebView, not GeckoView. MainActivity creates the dashboard with 'new WebView(this)'. In debug builds it enables WebContentsDebugging so the validation suite can read the page through WebView DevTools. Media3 video plays on a native surface under or over the transparent WebView. No GeckoView dependency appears in the build files. Neither upstream project tests the plan's bundled-GeckoView choice.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/java/dev/mirror/repurpose/MainActivity.java
- Quote:

  > import android.webkit.WebView; ... webDashboard = new WebView(this);

- Note: docs/architecture.md: 'attaching to the appropriate native surface under or over the transparent widget WebView'. docs/validation.md: 'reads the dashboard page through WebView DevTools'. Weighing GeckoView is the android-platform lens's job.

### DEV-31

**Gap d: phone web controls** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: System architecture, Phase 3, Track A

- Plan: Gap d: How do lululemon-mirror-repurpose's phone web controls work (port, protocol)?
- Finding: Mirror Home embeds an HTTP server (NanoHTTPD 2.3.1) and serves the control web app and a versioned JSON API (/api/v1/...) from the same origin on port 8787, with no CORS. To pair, the phone or desktop browser enters a code shown on the glass and receives a random per-client bearer token; tokens are stored hashed on the Mirror and can be revoked per client. Discovery uses Android NSD (_http._tcp and _mirror-home._tcp), and the glass shows join/open QR codes. With no Wi-Fi it tries a WPA2 Wi-Fi Direct group. The protocol doc mentions no WebSocket. Other ports: FCast on TCP 46899 and the OTA supervisor on TCP 8791. For USB setup, 'mirror.ps1 forward' maps localhost:18787 to the device. This is plain request/response HTTP, unlike the plan's typed WebSocket Control protocol.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/architecture.md
- Quote:

  > Mirror Home serves the control application and its API from the same origin on port `8787`. No CORS access is enabled. A browser pairs with the code shown on the physical display and stores its own revocable credential.

- Note: docs/protocol.md (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/protocol.md): 'Mirror Home exposes a versioned JSON API over HTTP.' and 'Mirror Home returns a random per-client bearer token.' A search of protocol.md for 'websocket' found nothing. architecture.md: 'The app advertises `_http._tcp` and `_mirror-home._tcp` through Android NSD.' getting-started.md: "$api = 'http://127.0.0.1:18787/api/v1'". Software-only's remote is a separate page hosted on the computer at http://127.0.0.1:8765, which drives the unit over ADB (docs/REMOTE.md).

### DEV-32

**Gap d: signed OTA and rollback without root** · gap-question · status `answered` · impact `plan-changing` · plan pp. 22, 23 · affects: CLAUDE.md, Safe delivery (p.22), Phase 6, Track B, Risks

- Plan: Gap d: How do lululemon-mirror-repurpose's signed OTA and rollback work on a non-root unit? (Plan p.22-23: 'Everything ships through signed OTA with rollback'; CLAUDE.md 'OTA only, with rollback'.)
- Finding: No root is involved. The OTA Supervisor is a separate APK enrolled as Android device owner over ADB with 'dpm set-device-owner dev.mirror.repurpose.updater/.OtaDeviceAdminReceiver'. On Android 6, enrolling after setup needs a sole primary user with no accounts, and the project says that is no guarantee the vendor firmware accepts it. If enrollment is refused, the owner should stop and keep using USB updates. Update flow: a trusted computer sends an HMAC-SHA256-authenticated HTTP request with a monotonic replay counter to TCP 8791. The supervisor checks a 32 MB size limit, the SHA-256, the exact package, a certificate match with its own release key, an increasing versionCode and the known firmware fingerprint. It keeps a known-good copy, installs silently through PackageInstaller, then health-checks Mirror Home on loopback TCP 8787. If that fails, it does an in-place, data-preserving downgrade using Android 6's guarded rollback install flag. It does not select default HOME, and it can grant only Home's own camera, microphone and location permissions. Plan impact: 'OTA only, with rollback' depends on device-owner enrollment that may be refused, so the plan needs a USB-update fallback, and Home and supervisor must share the owner's signing key.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/ota-updates.md
- Quote:

  > Android 6's shell path after setup requires a sole primary user with no accounts ... These conditions are not a guarantee of vendor acceptance.

- Note: ota-updates.md: 'Mirror OTA Supervisor is a small, separate Android device-owner application.' 'A failed health check triggers an in-place, data-preserving downgrade using Android 6's guarded rollback install flag.' 'The supervisor does not select default HOME.' 'It cannot grant permissions to another app'. architecture.md: 'Requests use HMAC-SHA256 with monotonic replay counters.' The supervisor accepts only firmware it knows: the exact factory fingerprint, or Silvering from version 1.4.0.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/ota-updates.md

  > Android 6's shell path after setup requires a sole primary user with no accounts ... These conditions are not a guarantee of vendor acceptance. Stop if ... Continue using USB updates instead.

### DEV-33

**Gap e: lulu-mirror-software-only licence** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 25 · affects: Sources, CLAUDE.md

- Plan: Gap e: lulu-mirror-software-only licence.
- Finding: No licence is declared. The repo has no LICENSE file, the GitHub API reports license null, and neither the README nor CONTRIBUTING.md states licence terms. With no licence grant, reusing its code cannot be assumed: the tool can be run and read, but its code should not be vendored into this monorepo. That fits the plan's rule to leave device-level work to the upstream projects, run by the owner.
- Source (1-primary): https://api.github.com/repos/Onemoremichael/lulu-mirror-software-only
- Quote:

  > "license":null

- Note: Repo created 2026-10-20, last push 2026-10-21, 5 stars, no releases or tags. The README says vendor firmware, keys and full Android source trees are excluded from the repo.

### DEV-34

**Gap e: lulu-mirror-software-only language and host requirements** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: Phase 1

- Plan: Gap e: lulu-mirror-software-only language and stated host requirements.
- Finding: The repo is mostly Python by GitHub's count (Python 122,501 bytes, then Shell, C, JavaScript, C++ and HTML). The README requires Python 3.10+ and Google's platform-tools (adb and fastboot) on PATH, with no Python packages. doctor reports the host OS and Python version and looks for adb, fastboot, git and docker. Building userdata on macOS needs e2fsprogs from Homebrew, using platform-tools' legacy mke2fs. STATUS.md records Docker image builds capped at two CPU cores and 4 GiB memory.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > Requirements: Python 3.10+ and Google's Android platform-tools (`adb`, `fastboot`) on your PATH. No Python packages are required.

- Note: recovery/cli.py doctor: "'tools': {t: shutil.which(t) for t in ['adb', 'fastboot', 'git', 'docker']}". RECOVERY.md: 'Install e2fsprogs (`brew install e2fsprogs` on macOS) for debugfs/e2fsck/dumpe2fs.' For comparison, lululemon-mirror-repurpose's host needs JDK 17, SDK 35, Python 3.9+, and Node.js 24 for its companion tests.

### DEV-35

**Gap e: lulu-mirror-software-only command list** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: Phase 1

- Plan: Gap e: lulu-mirror-software-only full command list.
- Finding: There are nine subcommands of 'python3 mirror.py'. doctor checks host prerequisites. devices lists ADB and fastboot devices. inspect reads device identity; --board records the owner's word on the printed label. configure finishes Android setup and sets the measured panel orientation. remote starts non-touch navigation and screen preview, by default on 127.0.0.1:8765. bundle validates locally supplied firmware. plan reads fastboot and writes an explicit recovery plan, with no device writes. flash executes a revalidated plan and replaces the listed partitions; it needs --confirm with the exact 'RECOVER SERIAL' text. verify checks boot, Android, launcher, storage, the Wi-Fi driver and ADB. The guided order for a new install is inspect → build → bundle → plan → flash → configure → verify; 'build' is a set of scripts under tools/ and build/, not a subcommand.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/recovery/cli.py
- Quote:

  > sub.add_parser('doctor', help='Check host prerequisites without changing anything') ... p = sub.add_parser('flash', help='Execute a revalidated plan; replaces the listed partitions') ... p = sub.add_parser('verify', help='Check boot, Android, launcher, storage, Wi-Fi driver and ADB')

- Note: Other help strings from cli.py: inspect 'Read device identity; --board attests the physical label'; configure 'Finish Android setup and set the measured panel orientation'; remote 'Start non-touch Android navigation and screen preview'; bundle 'Validate and describe locally supplied firmware'; plan 'Read fastboot and produce an explicit recovery plan; no writes'. README: 'the guided sequence is **inspect → build → bundle → plan → flash → configure → verify**.'

### DEV-36

**Gap e: what inspect reads** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: Phase 1, Build audit

- Plan: Gap e: What does lulu-mirror-software-only inspect read?
- Finding: Over ADB, inspect runs getprop for nine properties: ro.board.platform, ro.product.device, ro.build.version.release, ro.build.fingerprint, ro.build.type, ro.debuggable, ro.adb.secure, sys.boot_completed and ro.crypto.state. It also runs 'uname -r'. It marks the unit compatible only if the platform is in the profile and the kernel release matches exactly. In fastboot it reads getvar product, secure, unlocked, max-download-size and the partition sizes of system and userdata. Its report notes that a match is not proof of image compatibility or a full factory backup. It does not read RAM, the ABI list, density, WebView or panel, so the plan's Phase 1 read-out must add those. verify adds 'pm path com.android.launcher3', 'wm size', 'df /data' and wlan.driver.status, and marks speakers, microphone, camera quality, cold boot and internet as not measured.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/recovery/device.py
- Quote:

  > keys = ['ro.board.platform', 'ro.product.device', 'ro.build.version.release', 'ro.build.fingerprint', 'ro.build.type', 'ro.debuggable', 'ro.adb.secure', 'sys.boot_completed', 'ro.crypto.state']

- Note: device.py fastboot branch: "['product', 'secure', 'unlocked', 'max-download-size', 'partition-size:system', 'partition-size:userdata']"; compatibility note: 'not proof of image compatibility or a full factory backup.' verify.py manual_acceptance lists 'speakers_audible', 'microphone_usable' and 'camera_image_quality' as 'not_measured'.

### DEV-37

**Gap f: Gen 2 in the upstream projects** · gap-question · status `answered` · impact `plan-detail` · plan pp. 4, 24 · affects: Phase 1, Risks

- Plan: Gap f: Anything either project says about Gen 2 units.
- Finding: Neither project supports Gen 2. lululemon-mirror-repurpose says the later NXP i.MX8 units use 'a different SoC, bootloader, Android release, and trust chain', that compatibility must not be assumed, and that its Wi-Fi provisioning rejects Android 10 or newer. It points owners who would rather replace the electronics to the olm3ca board-swap project. lulu-mirror-software-only treats the NXP i.MX8M Mini family only as a research lead, with no executable profile and no validated software-only entry point. It records that family's fingerprint, RAM/eMMC, panel and parts as unresolved. If Phase 1 finds a Gen 2, the plan's Gen 1 path does not apply.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/supported-devices.md
- Quote:

  > Do not assume compatibility with later NXP i.MX8-based MIRROR revisions. Those devices use a different SoC, bootloader, Android release, and trust chain.

- Note: Software-only hardware/research/nxp.md (https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/hardware/research/nxp.md): 'Status: **researched external reports; no executable profile and no independently validated software-only entry point here**.' and 'Exact fingerprint, RAM/eMMC capacities, panel, camera/audio/radio parts, wiring and signing policy remain unresolved here.' supported-devices.md: 'The current Wi-Fi provisioning implementation intentionally uses Android 6's `WifiConfiguration` APIs and rejects Android 10 or newer'.

### DEV-38

**Gap g: camera for a non-system app after HOME replacement** · gap-question · status `answered` · impact `plan-detail` · plan pp. 24 · affects: Risks, Track C, Phase 4, Phase 2

- Plan: Gap g: Anything either project says about a third-party app opening the camera after the launcher is replaced. (Plan p.24: confirm your own app can open the OV5640 after the launcher is replaced.)
- Finding: Partly answered. lululemon-mirror-repurpose's Mirror Home is an ordinary APK installed over ADB and made the HOME app on stock firmware. It opens the built-in camera with the legacy android.hardware.Camera API (Camera.open) for a 160x120 local motion monitor that discards every frame. It needs the CAMERA runtime permission granted without a touchscreen, either with 'adb install -r -g' / 'pm grant' or by the OTA supervisor, which can grant permissions only to Home. If the permission or the camera is unavailable, presence automation fails open. Neither project reports another third-party app, or capture at full resolution or 1080p, on stock firmware after the launcher is replaced. lulu-mirror-software-only's camera work is a platform-level fix for its rebuilt image and is still awaiting hardware acceptance. So the plan's check has low-resolution support on stock; higher resolutions and frame rates are unshown.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/user-guide.md
- Quote:

  > The IFC6309 MIRROR reports no ambient-light sensor, but its built-in camera can run a 160x120 local motion monitor.

- Note: MotionDetectionManager.java: 'import android.hardware.Camera;' and 'Camera opened = Camera.open(cameraId);'. getting-started.md: 'installs it with `-r -g` (including runtime permission grants such as location and camera)'. ota-updates.md: 'Supervisor 1.2.0 can grant or revoke four runtime permissions for the same-certificate Mirror Home app: microphone, camera, fine location and coarse location. It cannot grant permissions to another app'. Software-only camera/README.md: 'clocks, the assistant and dashboards remain separate applications.'

### DEV-39

**GPU** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 11, 27 · affects: On-device hardware (p.11), Build audit

- Plan: GPU 'Adreno 306, integrated' (p.11); the audit lists it as inferred from the SoC (p.27).
- Finding: Qualcomm's APQ8016E product page names the GPU as the Adreno 306, which turns the plan's inference into a vendor-sourced fact for this SoC. It is still a property of the chip, not a reading from the unit, so the audit's 'confirm with dumpsys' still applies.
- Source (1-primary): https://www.qualcomm.com/products/technology/processors/application-processors/apq8016e
- Quote:

  > Qualcomm® Adreno™ 306

- Note: The page text came through a summarizer, which also gave 'Adreno A306 3D GPU (up to 400MHz)' and OpenGL ES 3.0. A direct curl of the page returned no usable text, and Qualcomm's 410E data sheet PDF was not machine-readable.

### DEV-40

**Upstream redistribution** · pdf-claim · status `confirmed` · impact `none` · plan pp. 24 · affects: Risks

- Plan: Upstream projects ... distribute no proprietary firmware, and a checksum does not prove redistribution rights.
- Finding: lulu-mirror-software-only excludes vendor firmware, keys and full Android source trees, and says a checksum does not establish an artifact's origin or permission to redistribute it. lululemon-mirror-repurpose says proprietary MIRROR APKs and firmware are never distributed.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/README.md
- Quote:

  > A checksum identifies an artifact; it does not establish its origin or permission to redistribute it.

- Note: Repurpose README: 'Proprietary MIRROR APKs and firmware are never distributed.' Software-only STATUS.md: '| Public firmware release | Not published; redistribution and owner authorization need review |'.

### Not found (device)

- Exact ro.product.cpu.abilist of the stock Mirror (looked: lululemon-mirror-repurpose docs (validation.md, supported-devices.md, protocol.md, os-replacement.md), tools/device-profiles, profiles/boards, tools/identify.py, HealthReport.java, GitHub code search for 'abilist'; lulu-mirror-software-only recovery/device.py, verify.py, hardware/research/qualcomm.md; lemon.glass hardware.md)
- Package name of the stock WebView (com.android.webview or com.google.android.webview) (looked: repurpose docs/validation.md, docs/protocol.md, HealthReport.java (checks both names); lulu-mirror-software-only docs and code)
- Any upstream report of an app other than Mirror Home opening the OV5640, or capture above 160x120, on stock firmware after HOME replacement (looked: repurpose user-guide.md, automation.md, getting-started.md, MotionDetectionManager.java; software-only camera/README.md, STATUS.md)
- An observed result that the vendor Settings HOME selection screen or chooser works on an untouched stock unit (looked: repurpose getting-started.md (says the Settings manifest 'does not prove this vendor image exposes a usable selection screen'; guide not clean-room tested) and validation.md (emulator only))
- Licence for lulu-mirror-software-only (looked: repo tree (no LICENSE file), GitHub API license field (null), README.md, CONTRIBUTING.md)
- Measured use of the CX20921 far-field processor by stock firmware (looked: mdthats.me teardown (author's belief only), repurpose docs/voice.md, software-only STATUS.md)
- Readable text of Qualcomm's Snapdragon 410E APQ8016E data sheet (looked: qualcomm.com data sheet PDF (compressed streams, unreadable when fetched); used the APQ8016E product page instead)
- Post date of the mdthats.me teardown (looked: mdthats.me page text (only an 'MD 2026' signature))

### Instructions seen in pages, not followed (device)

- https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/README.md (line addressed to agents: 'Coding agents: read AGENTS.md first.' Not followed.)

## Web engine, Android toolchain and HOME on Android 6.0.1 (`android-platform`)

28 findings; 81 tool calls.


### AND-01

**Android 5-6 WebView vs Chrome** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5, 26 · affects: WebView section, Build audit

- Plan: On Android 5-6, the WebView and Chrome are separate apps, each with its own copy of the engine.
- Finding: Chromium's WebView docs describe a 'Standalone WebView (Android L - M)' and say that WebView only became part of the Chrome APK (Monochrome) from Android N to P. Monochrome is described as one APK holding both full implementations, which is smaller than having a separate WebView APK and browser APK. So on L-M they are separate APKs, each carrying the full engine. The cited providers doc at commit 278fd13 supports this indirectly: its L-M rows allow only 'Standalone AOSP WebView' or 'Standalone Google WebView'. Chrome packages appear only from N-P.
- Source (1-primary): https://chromium.googlesource.com/chromium/src/+/08d828b920062e2b0be1f95b7d2416d163091745/android_webview/docs/legacy-os-behavior.md
- Quote:

  > ### Standalone WebView (Android L - M) ... For Android versions N - P, WebView is built as a part of the Chrome APK. ... Monochrome is a single APK which contains both the entire WebView implementation, and also an entire Chromium-based web browser. Since WebView and the Chromium browser share a lot of common source code, the Monochrome APK is much smaller than having a separate WebView APK and browser APK.

- Note: The doc was read at a Chromium commit dated 2026-01-30. The cited doc (278fd13) shows the same split in its table: L-M rows allow only Standalone AOSP or Google WebView, and N-P rows add com.android.chrome.

### AND-02

**WebView as an updatable component** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5, 26 · affects: WebView section, Build audit

- Plan: The WebView is a separately updatable system component (Chromium WebView docs).
- Finding: The cited Chromium doc states this directly. A separate Chromium doc says L-M Standalone WebView updates arrive through Google Play tracks. That fits the plan's inference that an offline, logged-out unit does not get them, but no fetched page says so about this unit.
- Source (1-primary): https://chromium.googlesource.com/chromium/src/+/278fd13f92cd28348c76ddda3e47dbf94de7d8fa/android_webview/docs/webview-providers.md
- Quote:

  > Since Android Lollipop, WebView has been an updateable system component, with the updateable part of the implementation distributed as an APK or App Bundle.

- Note: Legacy doc (08d828b): Standalone WebView 'utilizes the "tracks" API provided by Google Play'.

### AND-03

**GeckoView nature** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5, 22, 26 · affects: WebView section, Sources

- Plan: GeckoView (Mozilla) is a self-contained, standards-compliant web engine bundled with the app, so the engine you test is the engine that runs.
- Finding: The GeckoView docs state each part of the claim. The page gives no minimum Android version; see AND-09 to AND-13 for that limit, which changes the decision.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/index.html
- Quote:

  > GeckoView is a standalone library that you bundle with your application ... you can be confident that the code you test is the code that will actually run ... Like Firefox, GeckoView offers excellent support for modern Web standards.

- Note: The cited URL https://firefox-source-docs.mozilla.org/mobile/android/geckoview/index.html returns 301 to source.firefox.dev, so the Sources link should be updated.

### AND-04

**Option 2: sideload com.android.webview** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 5, 6 · affects: WebView section, System architecture, Decisions table, Risks

- Plan: Option 2: sideload an updated WebView provider APK (com.android.webview) onto the device so the system WebView is current.
- Finding: The package name is right: com.android.webview is the AOSP default provider on L-M, and AOSP 6.0.1 sets config_webViewPackageName to com.android.webview. The rest does not hold. (1) On L-M the provider is the single preinstalled package; provider switching exists only from Nougat. (2) A sideloaded com.android.webview replaces the preinstalled package and must carry the same signature, or AOSP 6.0.1 rejects it (AND-20). (3) Chromium dropped Android 6: Chrome M106 was the last supported release (AND-17), and the default min SDK moved to 24 at M109 (AND-18). So a 'current' WebView cannot run on API 23; the best case is a 2022-era build signed with the unit's own key. A GMS image would use com.google.android.webview instead (unknown for this unit).
- Source (1-primary): https://chromium.googlesource.com/chromium/src/+/278fd13f92cd28348c76ddda3e47dbf94de7d8fa/android_webview/docs/webview-providers.md
- Quote:

  > | L-M | AOSP | `com.android.webview` **(default, preinstalled)** | ... On Nougat and above, you can switch WebView providers

- Note: Whitespace in the table row is collapsed. Option 2 is neither 'lighter' nor 'current' on API 23. The architecture line 'Swap GeckoView for an updated WebView' assumes something that is not available.

- **Verifier:** upheld (high confidence).
  Source: https://chromium.googlesource.com/chromium/src/+/278fd13f92cd28348c76ddda3e47dbf94de7d8fa/android_webview/docs/webview-providers.md

  > | L-M | AOSP | `com.android.webview` **(default, preinstalled)** | | L-M | Has GMS | `com.google.android.webview` **(default, preinstalled)** | ... On Nougat and above, you can switch WebView providers [in developer settings]\(prerelease.md#switch-channel) or in your terminal [Also checked: AOSP android-6.0.1_r81 core/res/res/values/config.xml: <string name="config_webViewPackageName" translatable="false">com.android.webview</string>; Chromium build/config/android/config.gni has default_min_sdk_version = 23 on branch-heads/5359 (M108) and default_min_sdk_version = 24 on branch-heads/5414 (M109)]

### AND-05

**Crosswalk history** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5 · affects: WebView section

- Plan: Crosswalk historically bundled a modern Chromium WebView back to old Android (Chromium blog, 2014).
- Finding: The cited Chromium blog post says Crosswalk provided an embeddable Chromium WebView for Android back to Ice Cream Sandwich.
- Source (1-primary): https://blog.chromium.org/2014/09/now-with-faster-dev-workflow-and-modern.html
- Quote:

  > now you have a way to leverage the latest Chromium WebView on any device running Android versions back to Ice Cream Sandwich by bundling your Chrome App with an embeddable Chromium WebView, provided by the Crosswalk open source project.

- Note: Post dated Monday, September 22, 2014, titled 'Chrome Apps for Mobile: Now with a faster dev workflow and a modern WebView'. WebFetch's summary wrongly reported no Crosswalk mention; the quote comes from the raw page text.

### AND-06

**Crosswalk archived** · pdf-claim · status `confirmed` · impact `none` · plan pp. 5 · affects: WebView section

- Plan: The Crosswalk project was archived years ago.
- Finding: The GitHub repo crosswalk-project/crosswalk is archived (archived: true, last push 2019-11-29, description 'This project is currently unmaintained.'). Its README says development stopped in February 2017 and the last release was 23.
- Source (1-primary): https://github.com/crosswalk-project/crosswalk/blob/master/README.md
- Quote:

  > As of February 2017, Crosswalk is not being developed anymore. The last Crosswalk relase is 23.

- Note: License is BSD-3-Clause. The README text is as-of February 2017.

### AND-07

**adb install** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17, 18, 26 · affects: AirPlay route, End-to-end run and deploy flow, Sources

- Plan: adb install is documented ADB usage.
- Finding: The Android developer docs document adb install with the exact form the plan uses.
- Source (1-primary): https://developer.android.com/tools/adb
- Quote:

  > You can use `adb` to install an APK on an emulator or connected device with the `install` command: adb install path_to_apk

### AND-08

**am start** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17, 26 · affects: AirPlay route, Sources

- Plan: am start is documented ADB usage.
- Finding: The ADB docs document the activity manager's start command, issued through adb shell.
- Source (1-primary): https://developer.android.com/tools/adb
- Quote:

  > You can also issue an activity manager command directly from `adb` without entering a remote shell. For example: adb shell am start -a android.intent.action.VIEW

- Note: The table row reads 'start [options] intent | Start an Activity specified by intent'.

### AND-09

**GeckoView minimum Android today** · gap-question · status `answered` · impact `plan-changing` · plan pp. 2, 5, 22, 24 · affects: Decisions table, WebView section, CLAUDE.md, Risks, Phase 2, Build audit

- Plan: Gap a: GeckoView minimum supported Android version today (the plan's chosen engine targets Android 6.0.1, API 23).
- Finding: The current Firefox/GeckoView build config sets min SDK 26 (Android 8.0). MOZ_ANDROID_MIN_SDK_VERSION comes from this value, and GeckoView's build.gradle reads that variable. The current GeckoView release on Maven, 161.0.20261130185826, declares minSdkVersion 26 in its AAR manifest. So no current GeckoView supports the Mirror's API 23.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/main/build/moz.configure/android-sdk.configure
- Quote:

  > min_sdk_version="26", ... set_config("MOZ_ANDROID_MIN_SDK_VERSION", valid_android_min_sdk)

- Note: Main branch read 2026-12-08 (pushed_at). Mozilla blog, 2025-09-15: 'Beginning with Firefox 144, the minimum supported Android version will increase to 8.0 (Oreo)'. mobile/android/geckoview/build.gradle: buildConfigField 'int', 'MIN_SDK_VERSION', mozconfig.substs.MOZ_ANDROID_MIN_SDK_VERSION.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/mozilla-firefox/firefox/blob/main/build/moz.configure/android-sdk.configure

  > min_sdk_version="26", ... set_config("MOZ_ANDROID_MIN_SDK_VERSION", valid_android_min_sdk) [Maven org.mozilla.geckoview:geckoview maven-metadata.xml <release>161.0.20261130185826; that AAR's AndroidManifest.xml: <uses-sdk android:minSdkVersion="26" />; geckoview/build.gradle on main: buildConfigField 'int', 'MIN_SDK_VERSION', mozconfig.substs.MOZ_ANDROID_MIN_SDK_VERSION]

### AND-10

**Last GeckoView for Android 6** · gap-question · status `answered` · impact `plan-changing` · plan pp. 2, 5, 24 · affects: Decisions table, WebView section, CLAUDE.md, Risks, Phase 0, Phase 2

- Plan: Gap a: which GeckoView / Firefox for Android release was the last to support Android 6.0 (API 23).
- Finding: Firefox 143 is the last release for Android 7 and earlier, and it gets no updates after 144. In source, Bug 1981499 'Raise minSdkVersion to 26' landed 2025-08-20 at milestone 144.0a1, changing min_sdk_version from 21 to 26. On Maven the last 143 build is 143.0.20251003115653, and its AAR manifest declares minSdkVersion 21. On API 23 the bundled engine is therefore frozen at GeckoView 143 from October 2025, with no further fixes. 32-bit ARM stays supported.
- Source (1-primary): https://blog.mozilla.org/futurereleases/2025/09/15/raising-the-minimum-android-version-for-firefox/
- Quote:

  > If your device runs Android 7 or earlier, or if you rely on Firefox for a 32-bit x86 device, Firefox 143 will be the final version available to you. ... You will still be able to use that version, but it will no longer receive updates once Firefox 144 is released. ... Please note that 32-bit ARM devices will continue to be supported.

- Note: Post dated 2025-09-15. The post does not name GeckoView, but GeckoView reads the same MOZ_ANDROID_MIN_SDK_VERSION. Commit: https://github.com/mozilla-firefox/firefox/commit/771636f086f0 (config/milestone.txt at that commit reads 144.0a1). Pin to org.mozilla.geckoview:geckoview(-armeabi-v7a):143.0.20251003115653. The plan's 'long-lived, predictable target' becomes a pinned, unpatched engine.

- **Verifier:** not upheld (high confidence). Partly wrong. Firefox for Android 143 is the last Firefox app release for Android 7 and earlier (Mozilla blog, 2025-09-15). Bug 1981499 commit 771636f086f0 (2025-08-20T22:16Z) changed min_sdk_version in android-sdk.configure from "21" to "26"; Bugzilla shows target milestone '144 Branch', resolved 2025-08-21. Those parts hold. But the GeckoView library did not switch until 145. At tag FIREFOX_144_0_2_RELEASE, geckoview/build.gradle kept 'minSdkVersion 21 // this will be updated to project.ext.minSdkVersion: bug 1978592', and the native min_android_version was still "21". All three 144 AARs on maven.mozilla.org (144.0.20251009125714, 144.0.20251020122858, 144.0.20251027123126) declare <uses-sdk android:minSdkVersion="21" />. The first AAR that declares 26 is 145.0.20251106194447, and at FIREFOX_145_0_RELEASE build.gradle reads 'minSdkVersion project.ext.minSdkVersion'. So the newest GeckoView that still declares API 23 support is 144.0.20251027123126 (October 27, 2025), not 143.0.20251003115653. Caveat: Mozilla did not ship Firefox 144 to Android 7 or earlier, and 144's own build config already set min_sdk_version="26". Whether 144 actually runs on API 23 must be tested on the Mirror, with 143.0.20251003115653 as the fallback. Either way the engine freezes in October 2025 with no later fixes. 32-bit ARM stays supported (blog).
  Source: https://github.com/mozilla-firefox/firefox/blob/FIREFOX_144_0_2_RELEASE/mobile/android/geckoview/build.gradle

  > minSdkVersion 21 // this will be updated to project.ext.minSdkVersion: https://bugzilla.mozilla.org/show_bug.cgi?id=1978592 [maven.mozilla.org geckoview-144.0.20251027123126.aar AndroidManifest.xml: <uses-sdk android:minSdkVersion="21" />; geckoview-145.0.20251106194447.aar: <uses-sdk android:minSdkVersion="26" />]

### AND-11

**GeckoView ESR and API 23** · gap-question · status `answered` · impact `plan-changing` · plan pp. 2, 5, 24 · affects: Decisions table, Risks, WebView section

- Plan: Gap a: is any Firefox ESR line still shipping with API 23 support, and until when?
- Finding: No. The esr140 branch still has min_sdk_version="21" and contains mobile/android/geckoview, but ESR 140 has reached end of life; its last release was 140.17.0 on 2026-09-29. The current esr153 branch has min_sdk_version="26". No supported Mozilla line, ESR or otherwise, covers API 23 today.
- Source (1-primary): https://whattrainisitnow.com/release/?version=140
- Quote:

  > Firefox 140 was the basis for the ESR 140 branch End of life ... 23 ESR releases from June 2025 to September 2026 ... Last release: 140.17.0 on September 29, 2026

- Note: whattrainisitnow.com is Mozilla release management's calendar. Branch reads: https://github.com/mozilla-firefox/firefox/blob/esr140/build/moz.configure/android-sdk.configure ('min_sdk_version="21"', milestone 140.17.1); https://github.com/mozilla-firefox/firefox/blob/esr153/build/moz.configure/android-sdk.configure ('min_sdk_version="26"', milestone 153.10.0); release branch milestone 162.0.

- **Verifier:** not upheld (high confidence). Partly wrong. These parts hold: ESR 140 is end of life (last release 140.17.0 on 2026-09-29), the esr140 branch has min_sdk_version="21", and esr153 has min_sdk_version="26". But ESR 115 is still a supported line. whattrainisitnow lists ESR 115 as 'Supported', with '61 ESR releases from July 2023 to November 2026', extended for 'Windows 7-8.1 and macOS 10.12-10.14 up to March 2027'. Its esr115 branch has commits as of 2026-12-08 and tags up to FIREFOX_115_46_0esr_RELEASE. It still contains mobile/android/geckoview and sets min_sdk_version="16" if geckoview_lite else "21". So by the finding's own branch test, one supported Mozilla line still covers API 23 in source, until about March 2027. In practice it is not a shipped Android product: the extension covers old Windows/macOS, and maven.mozilla.org has no geckoview-esr artifact (maven-metadata.xml returns HTTP 404). Using it would mean self-building a GeckoView from the 2023-era esr115 sources.
  Source: https://whattrainisitnow.com/release/?version=115

  > Firefox 115 was the basis for the ESR 115 branch Supported ... 61 ESR releases from July 2023 to November 2026 [esr115 build/moz.configure/android-sdk.configure: min_sdk_version="16" if geckoview_lite else "21"; whattrainisitnow ?version=140: 'Windows 7-8.1 and macOS 10.12-10.14 up to March 2027' and 'End of life ... Last release: 140.17.0 on September 29, 2026']

### AND-12

**No ESR GeckoView artifacts** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: Decisions table, Risks

- Plan: Gap a/b: whether an ESR GeckoView is published.
- Finding: Mozilla's Maven has no ESR GeckoView artifact. The release artifact's 140.x versions stop at the July 2025 release-train builds, so no ESR 140.x GeckoView was published. An ESR-based GeckoView would have to be built from the esr140 source, which is now end of life.
- Source (1-primary): https://maven.mozilla.org/maven2/org/mozilla/geckoview/geckoview/maven-metadata.xml
- Quote:

  > <version>140.0.20250707120347</version> ... <release>161.0.20261130185826</release>

- Note: Metadata lastUpdated 20261202134342. The 140.x versions listed are 140.0.20250616215311, 140.0.20250630155423 and 140.0.20250707120347. The artifact list is from the Mozilla Maven S3 listing (AND-14).

### AND-13

**GeckoView 144 manifest caveat** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 22 · affects: Phase 0, Phase 2, CLAUDE.md

- Plan: Gap a: version pinning detail for GeckoView on API 23.
- Finding: The GeckoView 144.0.20251009125714 AAR still declares minSdkVersion 21, although 144 was built after the min-SDK-26 change and Mozilla says 144 requires Android 8.0. Every first build from 145.0 to 160.0 declares 26. Gradle would not block 144 in a minSdk-23 app, but 144 is outside Mozilla's support. Pin 143.0.20251003115653.
- Source (1-primary): https://maven.mozilla.org/maven2/org/mozilla/geckoview/geckoview-armeabi-v7a/144.0.20251009125714/geckoview-armeabi-v7a-144.0.20251009125714.aar
- Quote:

  > <uses-sdk android:minSdkVersion="21" />

- Note: The manifest was read in memory through HTTP range requests. 145.0.20251106194447 declares minSdkVersion="26".

### AND-14

**GeckoView Maven coordinates and channels** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 18 · affects: Phase 0, Phase 2

- Plan: Gap b: GeckoView Maven group/artifact names and channels.
- Finding: The repository is https://maven.mozilla.org/maven2/ and the group is org.mozilla.geckoview. There are three channels: stable 'geckoview', 'geckoview-beta' and 'geckoview-nightly'. Each has per-ABI variants (-arm64-v8a, -armeabi-v7a, -x86, -x86_64) and -omni variants, and there are geckoview-exoplayer2(-beta/-nightly) artifacts. There is no ESR artifact.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/consumer/geckoview-quick-start.html
- Quote:

  > Like Firefox, GeckoView has three release channels: Stable, Beta, and Nightly. ... url "https://maven.mozilla.org/maven2/" ... implementation "org.mozilla.geckoview:geckoview-${geckoviewChannel}:${geckoviewVersion}"

- Note: The artifact list comes from Mozilla's Maven bucket listing (https://maven-default-s3-serving-bucket-7i7fa3jmv07w.s3.amazonaws.com/?list-type=2&prefix=maven2/org/mozilla/geckoview/&delimiter=/). Example prefix: maven2/org/mozilla/geckoview/geckoview-armeabi-v7a/.

### AND-15

**GeckoView ABIs** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5, 27 · affects: Phase 1, Phase 2

- Plan: Gap b: supported ABIs and whether one artifact covers several.
- Finding: The multi-ABI 'geckoview' 143 AAR contains native libraries for arm64-v8a, armeabi-v7a, x86 and x86_64. The per-ABI artifact geckoview-armeabi-v7a 143 contains only armeabi-v7a. Pick the per-ABI artifact once Phase 1 reads the unit's ABI list (unknown per the plan); 32-bit ARM remains supported.
- Source (1-primary): https://maven.mozilla.org/maven2/org/mozilla/geckoview/geckoview/143.0.20251003115653/geckoview-143.0.20251003115653.aar
- Quote:

  > jni/arm64-v8a ... jni/armeabi-v7a ... jni/x86 ... jni/x86_64

- Note: Quoted strings are entry paths read from the AAR's ZIP central directory through a byte-range request (nothing saved). The quick-start page does not mention ABIs.

### AND-16

**GeckoView Java level** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 18 · affects: Phase 0, Languages and the lean stack

- Plan: Gap b/e: build requirements for embedding GeckoView in the Kotlin glass-host.
- Finding: GeckoView requires Java 17 source and target compatibility in the consuming app's build.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/consumer/geckoview-quick-start.html
- Quote:

  > As GeckoView uses some Java 17 APIs, it requires these compatibility flags: ... sourceCompatibility JavaVersion.VERSION_17 ... targetCompatibility JavaVersion.VERSION_17

- Note: The current docs page was read. The page does not state whether these flags differ for version 143.

### AND-17

**Last Chrome for Android 6.0** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5 · affects: WebView section, Risks

- Plan: Gap c: last Chrome release supporting Android 6.0.
- Finding: The Chrome team announced that M106 is the last release supporting Android 6.0 and that M107 would not ship to Marshmallow. The fetched post does not mention WebView.
- Source (1-primary): https://groups.google.com/a/chromium.org/g/chromium-dev/c/z_RvoPoIeoM/m/MeJH9UDQBQAJ
- Quote:

  > Chrome M106 is the last release that will support Android 6.0 Marshmallow.

- Note: chromium-dev PSA dated 2022-09-12, signed 'The Chrome team at Google'. It caps Option 2 at a 2022-era engine.

- **Verifier:** upheld (high confidence).
  Source: https://groups.google.com/a/chromium.org/g/chromium-dev/c/z_RvoPoIeoM/m/MeJH9UDQBQAJ

  > We have deprecated support for Android 6.0 Marshmallow, API level 23, in the Chromium code base. The minimum version supported going forward is Android 7.0 Nougat, API level 24. ... Chrome M106 is the last release that will support Android 6.0 Marshmallow. ... Chrome M107 will not be shipped to Android 6.0 Marshmallow

### AND-18

**Chromium min SDK 24** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: WebView section

- Plan: Gap c: last Android System WebView release supporting Android 6.0.
- Finding: Chromium raised its default Android min SDK from 23 to 24 'for most targets' in a commit relanded 2022-11-04, when chrome/VERSION was MAJOR=109. So M108 is the last milestone whose source defaulted to API 23. No fetched Google or Chromium page names the last WebView build for Marshmallow (see notFound).
- Source (1-primary): https://github.com/chromium/chromium/commit/9e1e0743612a
- Quote:

  > Reland "[Android] Update min SDK version to 24 (Android 7.0)" ... This CL changes the default minimum SDK version for most targets. ... -    default_min_sdk_version = 23 +    default_min_sdk_version = 24

- Note: chrome/VERSION at 9e1e0743612a reads MAJOR=109 MINOR=0 BUILD=5402. A related commit (a297b4db5e28, 2022-12-06) says 'With Android M support dropped'.

### AND-19

**WebView provider selection on Android 6** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5 · affects: WebView section, Phase 1, Risks

- Plan: Gap d: which packages may act as WebView provider on Android 6.
- Finding: On Android 5.x and 6.x the provider is one package named by the framework string resource config_webViewPackageName. AOSP 6.0.1 sets it to com.android.webview, and WebViewFactory.getWebViewPackageName() reads that resource. A vendor can override it with an overlay. Provider switching through developer settings or cmd webviewupdate exists only on Nougat and later. The unit's actual value must be read on the device.
- Source (1-primary): https://chromium.googlesource.com/chromium/src/+/08d828b920062e2b0be1f95b7d2416d163091745/android_webview/docs/legacy-os-behavior.md
- Quote:

  > ### Android 5.x (Lollipop) and 6.x (Marshmallow) The name of the WebView package is specified as a string resource in the framework. The default value is located in `frameworks/base/core/res/res/values/config.xml` under the resource name `config_webViewPackageName`

- Note: AOSP https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-6.0.1_r81/core/res/res/values/config.xml: '<string name="config_webViewPackageName" translatable="false">com.android.webview</string>'. Providers doc: 'On Nougat and above, you can switch WebView providers'.

- **Verifier:** upheld (high confidence).
  Source: https://chromium.googlesource.com/chromium/src/+/08d828b920062e2b0be1f95b7d2416d163091745/android_webview/docs/legacy-os-behavior.md

  > ### Android 5.x (Lollipop) and 6.x (Marshmallow) The name of the WebView package is specified as a string resource in the framework. The default value is located in `frameworks/base/core/res/res/values/config.xml` under the resource name `config_webViewPackageName` - you can either edit this file in place, or create a new configuration file for your product and include it as a resource overlay using the `PRODUCT_PACKAGE_OVERLAYS` build variable. [android-6.0.1_r81 WebViewFactory.java: public static String getWebViewPackageName() { return AppGlobals.getInitialApplication().getString( com.android.internal.R.string.config_webViewPackageName);]

### AND-20

**Signature rule for a sideloaded provider** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5 · affects: WebView section, Risks, Phase 1

- Plan: Gap d: can a provider APK be sideloaded onto a non-Google, logged-out device and selected?
- Finding: A sideloaded com.android.webview replaces the preinstalled system package. AOSP 6.0.1 rejects a replacement whose signature differs, with INSTALL_FAILED_UPDATE_INCOMPATIBLE. This check runs locally in the package manager, so being logged out or GMS-free does not matter. The update works only if signed with the same key as the unit's preinstalled WebView, or by changing /system, which needs root. Chromium's docs add that provider signatures are checked on user builds and the check is waived only on userdebug/eng.
- Source (1-primary): https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-6.0.1_r81/services/core/java/com/android/server/pm/PackageManagerService.java
- Quote:

  > // default to original signature matching ... res.setError(INSTALL_FAILED_UPDATE_INCOMPATIBLE, "New package has a different signature: " + pkgName);

- Note: Providers doc (278fd13): 'For security reasons, Android also checks the signature of WebView providers, only permitting apps signed with the expected release keys. This requirement is waived on userdebug/eng devices'. The unit's build type and signing keys are unknown until read on the device.

- **Verifier:** not upheld (medium confidence). Core holds, but one part is imprecise. In android-6.0.1_r81, PackageManagerService.replacePackageLI rejects an update to an installed package such as com.android.webview with INSTALL_FAILED_UPDATE_INCOMPATIBLE ('New package has a different signature') unless the signatures match, or the new APK matches upgrade key-sets that the installed package declares. The check runs locally, so being logged out or having no GMS does not matter. Without the OEM key, the only remaining route is changing /system. The imprecise part is the added Chromium-docs sentence (signatures checked on user builds, waived on userdebug/eng). That describes the WebView provider config, which the doc links to aosp-system-integration.md#Configuring-the-Android-framework. It does not apply to Android 6. On L-M the framework only names the provider through the config_webViewPackageName string, and WebViewFactory.java and WebViewUpdateService.java at android-6.0.1_r81 contain no signature check (zero matches for 'signature'). The package-manager rule has no build-type exception, so even a userdebug/eng Mirror build would reject a differently signed WebView update.
  Source: https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-6.0.1_r81/services/core/java/com/android/server/pm/PackageManagerService.java

  > } else { // default to original signature matching if (compareSignatures(oldPackage.mSignatures, pkg.mSignatures) != PackageManager.SIGNATURE_MATCH) { res.setError(INSTALL_FAILED_UPDATE_INCOMPATIBLE, "New package has a different signature: " + pkgName); return; }

### AND-21

**AndroidX default minSdk** · gap-question · status `answered` · impact `plan-changing` · plan pp. 9, 18, 22 · affects: Languages and the lean stack, Engineering principles, Phase 0, Phase 2, CLAUDE.md

- Plan: Gap e: can a new Kotlin app still target minSdk 23 with current AndroidX?
- Finding: New AndroidX releases now default to minSdk 24, above the Mirror's API 23. Libraries already released keep their lower minSdk. A minSdk-23 glass-host must pin AndroidX versions released before this change and gate upgrades.
- Source (1-primary): https://developer.android.com/jetpack/androidx/versions
- Quote:

  > AndroidX libraries have the default `minSdk` of 24. Individual libraries might use a higher `minSdk` in cases when supporting the lowest API version is impossible or prohibitively expensive. ... The default value is updated at a yearly cadence. The default `minSdk` only affects new library releases, so already released artifacts aren't affected and might support a lower `minSdk`.

- Note: Page 'Last updated: December 03, 2026'. The earlier step is in the activity release notes: 'The default `minSdk` for the AndroidX has been moved from API 21 to API 23'.

- **Verifier:** upheld (high confidence).
  Source: https://developer.android.com/jetpack/androidx/versions

  > AndroidX libraries have the default minSdk of 24. Individual libraries might use a higher minSdk in cases when supporting the lowest API version is impossible or prohibitively expensive. ... The default value is updated at a yearly cadence. The default minSdk only affects new library releases, so already released artifacts aren't affected and might support a lower minSdk. (page 'Last updated: December 03, 2026')

### AND-22

**Per-library minSdk (core, appcompat, activity, Compose)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9 · affects: Languages and the lean stack, Phase 0, Phase 2

- Plan: Gap e: AndroidX core, appcompat, activity, compose at minSdk 23.
- Finding: AAR manifests on Google Maven give: core 1.19.1 at 23, appcompat 1.8.0 at 23 and activity 1.13.0 at 23 (each the latest stable on the versions page). Compose UI (ui-android) 1.13.1, the latest stable, is at 24, while 1.12.1 is at 23. With minSdk 23, core, appcompat and activity work at their latest stable versions, but Compose must stay on 1.12.x.
- Source (1-primary): https://dl.google.com/dl/android/maven2/androidx/compose/ui/ui-android/1.13.1/ui-android-1.13.1.aar
- Quote:

  > minSdkVersion="24"

- Note: Manifests were read in memory with range requests. Earlier values: ui-android 1.10.6 and 1.11.4 at 23, 1.9.5 at 21. No Compose release note naming the move to 24 was found (see notFound).

### AND-23

**AGP and Kotlin toolchain** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 18, 22 · affects: Phase 0, Engineering principles, CLAUDE.md

- Plan: Gap e: does the current Android Gradle Plugin / Kotlin raise minSdk above 23?
- Finding: The AGP 9.0.0, 9.4.0 and 9.5.0 release notes contain no minSdk floor. AGP 9.5 requires Gradle 9.6.0, SDK Build Tools 36.0.0 and JDK 17, with NDK 28.2.13676358 as default. AGP 9.0 adds a runtime dependency on the Kotlin Gradle plugin, minimum 2.2.10. On this evidence AGP does not block minSdk 23; that is drawn from absence in the notes, not an explicit statement.
- Source (1-primary): https://developer.android.com/build/releases/agp-9-5-0-release-notes
- Quote:

  > The maximum API level that Android Gradle plugin 9.5 supports is API level 37. ... | Gradle | 9.6.0 | 9.6.0 | ... | JDK | 17 | 17 |

- Note: AGP 9.5.0 is dated October 2026 (search title). AGP 9.0 notes: '| Kotlin Gradle plugin (KGP) | 2.2.10 | 2.2.10 |'. They also say AGP 9.6 builds default to KGP 2.4.20.

### AND-24

**set-home-activity on API 23** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6, 9, 18, 21 · affects: Device access, Phase 2, End-to-end run and deploy flow, Languages and the lean stack

- Plan: Gap f: set the default HOME over ADB on Android 6.0 without a touchscreen; set-home-activity and the API level that introduced it.
- Finding: set-home-activity first appears in Nougat's PackageManagerShellCommand (API 24). In AOSP 6.0 and 6.0.1 (marshmallow-release, android-6.0.1_r1, android-6.0.1_r81), Pm.java has no set-home-activity and PackageManagerShellCommand.java does not exist. Neither 'pm set-home-activity' nor 'cmd package set-home-activity' is available on the Mirror's API 23, so the plan's 'sanctioned flow' needs another method (AND-25 to AND-27).
- Source (1-primary): https://android.googlesource.com/platform/frameworks/base/+/refs/heads/nougat-release/services/core/java/com/android/server/pm/PackageManagerShellCommand.java
- Quote:

  > pw.println("  set-home-activity [--user USER_ID] TARGET-COMPONENT"); pw.println("    set the default home activity (aka launcher).");

- Note: In Nougat, Pm.java forwards to the service: 'return runShellCommand("package", mArgs);'. The M Pm.java usage lists disable, disable-user, hide and unhide, but not set-home-activity.

- **Verifier:** upheld (high confidence).
  Source: https://android.googlesource.com/platform/frameworks/base/+/refs/heads/nougat-release/services/core/java/com/android/server/pm/PackageManagerShellCommand.java

  > case "set-home-activity": return runSetHomeActivity(); ... pw.println("  set-home-activity [--user USER_ID] TARGET-COMPONENT"); pw.println("    set the default home activity (aka launcher)."); [PackageManagerShellCommand.java returns HTTP 404 at marshmallow-release, android-6.0.1_r1 and android-6.0.1_r81; cmds/pm Pm.java at those refs has no 'set-home-activity']

### AND-25

**pm disable-user from adb shell on API 23** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5, 6, 18, 21 · affects: Phase 2, Device access, End-to-end run and deploy flow, Risks

- Plan: Gap f: alternative of disabling the stock launcher with pm disable-user.
- Finding: On AOSP 6.0.x, changing another package's enabled state requires CHANGE_COMPONENT_ENABLED_STATE, otherwise the call throws. The Shell app (the adb shell user) does not request that permission at marshmallow-release, android-6.0.1_r1 or android-6.0.1_r81; it was added in nougat-release. So 'pm disable-user com.android.launcher3' from a non-root adb shell should fail with a permission denial on stock 6.0.x. The code comment mentions root, but whether adb root is available on this unit is unknown.
- Source (1-primary): https://android.googlesource.com/platform/frameworks/base/+/refs/heads/marshmallow-release/services/core/java/com/android/server/pm/PackageManagerService.java
- Quote:

  > android.Manifest.permission.CHANGE_COMPONENT_ENABLED_STATE); ... if (!allowedByPermission && !UserHandle.isSameApp(uid, pkgSetting.appId)) { throw new SecurityException( "Permission Denial: attempt to change component state from pid="

- Note: nougat-release packages/Shell/AndroidManifest.xml line 114: '<uses-permission android:name="android.permission.CHANGE_COMPONENT_ENABLED_STATE" />'. That line is absent in the M and 6.0.1 Shell manifests. The vendor build may differ, so test on the unit.

- **Verifier:** upheld (high confidence).
  Source: https://android.googlesource.com/platform/frameworks/base/+/refs/heads/marshmallow-release/services/core/java/com/android/server/pm/PackageManagerService.java

  > final int permission = mContext.checkCallingOrSelfPermission( android.Manifest.permission.CHANGE_COMPONENT_ENABLED_STATE); ... // Allow root and verify that userId is not being specified by a different user if (!allowedByPermission && !UserHandle.isSameApp(uid, pkgSetting.appId)) { throw new SecurityException( "Permission Denial: attempt to change component state from pid=" [packages/Shell/AndroidManifest.xml has <uses-permission android:name="android.permission.CHANGE_COMPONENT_ENABLED_STATE" /> only at nougat-release, not at marshmallow-release, android-6.0.1_r1 or android-6.0.1_r81; data/etc/platform.xml at 6.0.x assigns no extra permissions to the shell uid; 6.0.1 Pm.java 'disable-user' calls mPm.setApplicationEnabledSetting]

### AND-26

**pm hide from adb shell on API 23** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5, 6, 18, 21 · affects: Phase 1, Phase 2, Risks

- Plan: Gap f: alternative of hiding the stock launcher with pm hide.
- Finding: 'pm hide' exists on 6.0.x and needs MANAGE_USERS. The Shell app holds MANAGE_USERS at android-6.0.1_r1, but at android-6.0.1_r81 that line reads CREATE_USERS, while PMS at r81 still requires MANAGE_USERS. Whether 'pm hide com.android.launcher3' works from adb depends on which 6.0.1 code base the unit's build carries; read the build and patch level in Phase 1, then test.
- Source (1-primary): https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-6.0.1_r81/packages/Shell/AndroidManifest.xml
- Quote:

  > <uses-permission android:name="android.permission.CREATE_USERS" />

- Note: At android-6.0.1_r1 the same line 92 reads '<uses-permission android:name="android.permission.MANAGE_USERS" />'. PMS r81 setApplicationHiddenSettingAsUser has 'mContext.enforceCallingOrSelfPermission(android.Manifest.permission.MANAGE_USERS, null);'. M Pm.java usage: 'pm hide [--user USER_ID] PACKAGE_OR_COMPONENT'. The commit that made the change was not found (gitiles history needs sign-in).

- **Verifier:** upheld (high confidence).
  Source: https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-6.0.1_r81/packages/Shell/AndroidManifest.xml

  > <uses-permission android:name="android.permission.CREATE_USERS" /> [r81 PackageManagerService.setApplicationHiddenSettingAsUser: mContext.enforceCallingOrSelfPermission(android.Manifest.permission.MANAGE_USERS, null); Shell manifest still reads MANAGE_USERS at android-6.0.1_r55 (security patch level 2016-07-05 per source.android.com build-numbers) and reads CREATE_USERS from android-6.0.1_r57 (patch level 2016-08-05) through r81]

### AND-27

**Single HOME and the chooser on API 23** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 21 · affects: Phase 2, End-to-end run and deploy flow

- Plan: Gap f: HOME chooser alternative.
- Finding: In 6.0, when exactly one activity matches an intent, PMS returns it with no chooser. A single enabled HOME app therefore becomes HOME automatically. With two or more, the system resolver offers 'Just once' and 'Always'. The 6.0.1 'input' tool supports keyevent, so choosing our launcher and 'Always' by key events over ADB is a plausible no-touch path. That is an inference and has not been verified on a device.
- Source (1-primary): https://android.googlesource.com/platform/frameworks/base/+/refs/heads/marshmallow-release/services/core/java/com/android/server/pm/PackageManagerService.java
- Quote:

  > final int N = query.size(); if (N == 1) { return query.get(0);

- Note: android-6.0.1_r81 strings.xml: '<string name="activity_resolver_use_always">Always</string>' and 'Just once'. Input.java usage: 'keyevent [--longpress] <key code number or name> ...'.

### AND-28

**adb shell cmd on Android 6** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 22 · affects: Phase 2, CLAUDE.md

- Plan: Gap g: is the adb shell 'cmd' service available on Android 6.0; when was it added?
- Finding: No. AOSP frameworks/native/cmds has no 'cmd' at marshmallow-release, android-6.0.1_r1 or android-6.0.1_r81, and 'cmd' first appears at nougat-release (Android 7.0, API 24). Recipes such as 'cmd package ...' and 'cmd webviewupdate ...' do not apply to the Mirror. Chromium's docs also limit 'cmd webviewupdate' to Nougat and above.
- Source (1-primary): https://android.googlesource.com/platform/frameworks/native/+/refs/heads/nougat-release/cmds/
- Quote:

  > atrace bugreport bugreportz cmd dumpstate dumpsys flatland installd ip-up-vpn rawbu service servicemanager

- Note: marshmallow-release and both 6.0.1 tags list: atrace bugreport dumpstate dumpsys flatland installd ip-up-vpn rawbu service servicemanager (no cmd). The quote is the gitiles directory listing's entry names.

### Not found (android-platform)

- A Google/Chromium statement naming the last Android System WebView build that supports Android 6.0 (looked: chromium-dev Marshmallow PSA (mentions Chrome M106 only), android_webview/docs at HEAD (no Marshmallow mention), legacy-os-behavior.md, webview-providers.md; only an APKMirror listing (tier 4, not used) labels WebView 107 as API 23+)
- Any ESR GeckoView artifact, or a Mozilla statement on ESR for Android 5-7 users (looked: maven.mozilla.org org/mozilla/geckoview listing (no ESR artifact), Mozilla Future Releases blog 2025-09-15 (no ESR mention), SUMO 'End of support for Android 5, 6 and 7' (blocked by JS challenge))
- A release note announcing Compose's move to minSdk 24 (looked: compose-ui, compose-runtime, compose-foundation, compose-material3 release notes (.md.txt); only AAR manifests show the change at 1.13.x)
- A minSdk floor in AGP, or Kotlin-specific (stdlib/KGP) minSdk statements (looked: AGP 9.0.0, 9.4.0, 9.5.0 release notes and the main AGP release page; Kotlin docs not checked)
- The commit or security bulletin that replaced MANAGE_USERS with CREATE_USERS in the 6.0.1 Shell manifest (looked: android.googlesource.com gitiles +log (403, sign-in required))
- Android docs on driving the HOME chooser with adb shell input keyevent (looked: developer.android.com/tools/adb (no input section); only the AOSP 6.0.1 Input.java usage text was found)
- Minimum Android version or ABI list in GeckoView's own docs (looked: source.firefox.dev GeckoView index and consumer quick-start pages)

## UI bases and web tooling (`web-stack`)

30 findings; 66 tool calls.


### WEB-01

**ios-homescreen: what it is** · pdf-claim · status `confirmed` · impact `none` · plan pp. 13, 25 · affects: Home view and preloaded apps, Sources, Track A

- Plan: ios-homescreen: a React iOS-style springboard with grid, pages, and drag-and-drop. The cleanest starting point for our web-first approach.
- Finding: Confirmed from the repo's code. It is a React/TypeScript iOS-style home screen. Each page is a 4-column CSS grid. Pages scroll sideways with snap points and page dots, and there is a dock. Icons can be dragged to reorder through react-beautiful-dnd. Two qualifiers: (1) each page wraps its own DragDropContext, so icons reorder within a page but not between pages; (2) it is a Next.js 9 SSR/PWA app, not a plain React bundle. 'Cleanest starting point' is the plan's judgement and is not tested here. See WEB-05 (license), WEB-07 (stack), WEB-08 (drag-and-drop library) and WEB-09 (artwork).
- Source (1-primary): https://github.com/erickbogarin/ios-homescreen/blob/develop/components/SpringBoard.tsx
- Quote:

  > display: grid; | grid-template-columns: repeat(4, 1fr); | } from 'react-beautiful-dnd' | <DragDropContext

- Note: Paging evidence: HomeStyles.tsx has 'scroll-snap-type: x mandatory;' (https://github.com/erickbogarin/ios-homescreen/blob/develop/components/HomeStyles.tsx). shared/data/apps.json is an array of two page objects. Navigation.tsx draws one dot per page. pages/index.tsx renders '<SpringBoard key={index} apps={appRow} />' once per page, each with its own DragDropContext. The README Features list includes 'Drag and drop'. Repo description: 'A very simple copy of iOS home screen made with web technologies'. Last push 2020-07-18.

### WEB-02

**iOS26: cited repository** · pdf-claim · status `not-found` · impact `plan-changing` · plan pp. 14, 25 · affects: Home view and preloaded apps, Sources

- Plan: iOS26: a more complete iOS 'Liquid Glass' springboard with dock, folders, and Control Center, built on a tokenized design system. It assumes a rooted phone, so treat it as a reference for structure and tokens, not a drop-in.
- Finding: The cited URL does not resolve. GitHub returns 404 to a plain web request and to the authenticated API. The account's public repository list has two forks (claude-directory, doop) and no iOS26. The Wayback Machine has no snapshot, and GitHub and web searches found no project matching the description. No part of the claim could be checked: the Liquid Glass springboard, dock, folders, Control Center, tokenized design system, or the rooted-phone assumption. The plan cannot rely on this source as written.
- Source (none): https://github.com/OpenJawCode/iOS26
- Quote:

  > curl: "404 https://github.com/OpenJawCode/iOS26" | API: {"message":"Not Found", ... "status":"404"}

- Note: Checked 2026-12-07. Wayback availability API returned "archived_snapshots": {} and CDX returned []. GitHub repo searches tried: 'iOS26', 'liquid glass springboard', 'iOS26 springboard', 'liquid glass launcher', 'ios homescreen liquid glass', 'iOS 26 launcher control center dock folders'. The plan needs to drop or replace this reference. If a working URL turns up, WEB-10 (license, stack, artwork) still has to be answered before use.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/OpenJawCode/iOS26

  > curl: "404 https://github.com/OpenJawCode/iOS26" | gh api repos/OpenJawCode/iOS26: {"message":"Not Found","documentation_url":"https://docs.github.com/rest/repos/repos#get-a-repository","status":"404"} | users/OpenJawCode/repos lists only {"name":"claude-directory","fork":true} and {"name":"doop","fork":true} (public_repos: 2) | Wayback: {"url": "github.com/OpenJawCode/iOS26", "archived_snapshots": {}}, CDX query empty | the owner's public events list no iOS26 repo; GitHub code search for "OpenJawCode/iOS26" returns 0 results; repository searches for Liquid Glass springboards or launchers with Control Center or root found no project matching the description. The plan PDF's link annotation is /URI (https://github.com/OpenJawCode/iOS26).

### WEB-03

**HMLauncherView: what it is** · pdf-claim · status `confirmed` · impact `none` · plan pp. 14, 25 · affects: Home view and preloaded apps, Sources

- Plan: HMLauncherView: an older springboard component, useful only as a behavior reference
- Finding: Confirmed. It is a 2012 Objective-C UIKit component that copies SpringBoard behaviour. Icons can be reordered and removed, and dragged between launcher instances. The cited URL (xxhp/HMLauncherView) is a fork of heikomaass/HMLauncherView.
- Source (1-primary): https://github.com/xxhp/HMLauncherView/blob/master/README
- Quote:

  > HMLauncherView is a UI component which mimics the iOS homescreen (a.k.a SpringBoard) behaviour. Added icons can be reordered and removed. In addition the HMLauncherView supports drag&drop of icons between several HMLauncherView instances.

- Note: Fork metadata (https://api.github.com/repos/xxhp/hmlauncherview): created 2012-08-08, pushed_at 2012-07-15, "fork":true, parent full_name heikomaass/HMLauncherView. The upstream README says the datasource supplies 'the grid dimensions (columns/rows), the number of pages'.

### WEB-04

**HMLauncherView: archived?** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 14 · affects: Home view and preloaded apps, Sources

- Plan: HMLauncherView: an older springboard component, useful only as a behavior reference (archived).
- Finding: Neither the cited fork nor its upstream is archived on GitHub: both report archived false. The upstream's own description calls it abandoned. Its last push was 2014-07-05, and the cited fork's last push was 2012-07-15. 'Abandoned' or 'unmaintained since 2014' is accurate; 'archived' is not. Only the wording is affected; no decision changes.
- Source (1-primary): https://api.github.com/repos/xxhp/hmlauncherview
- Quote:

  > "archived":false ... "fork":true ... parent full_name "heikomaass/HMLauncherView"

- Note: Upstream (https://api.github.com/repos/heikomaass/HMLauncherView): "archived":false, "description":"[ABANDONED] UI component for buttons like Apple's SpringBoard", "pushed_at":"2014-07-05T11:03:34Z". This is a wording fix in the plan text.

- **Verifier:** upheld (high confidence).
  Source: https://api.github.com/repos/heikomaass/HMLauncherView

  > Cited fork (the PDF links https://github.com/xxhp/hmlauncherview): "archived":false,"fork":true,"full_name":"xxhp/HMLauncherView","parent":"heikomaass/HMLauncherView","pushed_at":"2012-07-15T09:33:17Z" | Upstream: "archived":false,"description":"[ABANDONED] UI component for buttons like Apple's SpringBoard","disabled":false,"pushed_at":"2014-07-05T11:03:34Z"

### WEB-05

**ios-homescreen: license** · gap-question · status `answered` · impact `plan-changing` · plan pp. 13, 25 · affects: Home view and preloaded apps, Sources, Track A, Phase 3, Repository scaffold

- Plan: ios-homescreen - React iOS springboard (primary fork candidate). / The cleanest starting point for our web-first approach.
- Finding: No license. GitHub's API reports license null, the repo's /license endpoint returns 404, and the file tree has no LICENSE file. GitHub's docs say that without a license no one may reproduce, distribute, or create derivative works from the code, though users may view it and fork it on GitHub. That conflicts with the plan's 'primary fork candidate' role: its code cannot be copied into this repo unless the author grants a license.
- Source (1-primary): https://api.github.com/repos/erickbogarin/ios-homescreen
- Quote:

  > "license":null

- Note: GitHub Docs, 'Licensing a repository' (https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository): 'However, without a license, the default copyright laws apply, meaning that you retain all rights to your source code and no one may reproduce, distribute, or create derivative works from your work.' and 'other users of GitHub.com have the right to view and fork your repository.' GET /repos/erickbogarin/ios-homescreen/license returned {"message":"Not Found"}.

- **Verifier:** upheld (high confidence).
  Source: https://api.github.com/repos/erickbogarin/ios-homescreen

  > "license":null | GET /repos/erickbogarin/ios-homescreen/license -> {"message":"Not Found",...,"status":"404"} | no LICENSE, COPYING or NOTICE file on any branch (develop, master, nextjs); package.json has no license field ("private": true); README has no license section | GitHub Docs, Licensing a repository (https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository): "However, without a license, the default copyright laws apply, meaning that you retain all rights to your source code and no one may reproduce, distribute, or create derivative works from your work." ... "If you publish your source code in a public repository on GitHub, according to the Terms of Service, other users of GitHub.com have the right to view and fork your repository."

### WEB-06

**ios-homescreen: archived flag and last push** · gap-question · status `answered` · impact `plan-detail` · plan pp. 13 · affects: Sources, Home view and preloaded apps

- Plan: ios-homescreen ... The cleanest starting point for our web-first approach.
- Finding: Not archived, but inactive since 2020-07-18 (last commit 'docs: update demo link'). Created 2020-05-18. The default branch is 'develop', not main. It had 45 stars and 6 forks when checked.
- Source (1-primary): https://api.github.com/repos/erickbogarin/ios-homescreen
- Quote:

  > "archived":false,"created_at":"2020-05-18T01:07:12Z","default_branch":"develop" ... "pushed_at":"2020-07-18T05:59:48Z"

- Note: Latest commit cccf601, dated 2020-07-18 (https://api.github.com/repos/erickbogarin/ios-homescreen/commits?sha=develop). The README states its purpose: 'the purpose of this project was just to learn more about web capabilities using react.js'.

### WEB-07

**ios-homescreen: framework and versions** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 13 · affects: Home view and preloaded apps, Languages and the lean stack, Track A

- Plan: Home view + apps: React + TypeScript ... forkable iOS-style bases exist / ios-homescreen: a React iOS-style springboard
- Finding: Next.js 9.4.4 with React and react-dom 16.13.1 and TypeScript ^3.9.3. Styling uses Emotion 10, with next-pwa ^2.5.0 and react-beautiful-dnd ^13.0.0. The build tool is Next.js (scripts next dev / next build / next start), not Vite. The README lists SSR and PWA as features. Basing the home view on it would mean leaving Next 9 and React 16; the current React is 19 (WEB-25).
- Source (1-primary): https://github.com/erickbogarin/ios-homescreen/blob/develop/package.json
- Quote:

  > "build": "next build", ... "next": "9.4.4", ... "react": "16.13.1", ... "typescript": "^3.9.3"

- Note: The repo commits both package-lock.json and yarn.lock, and no pnpm lockfile. README prerequisite: 'Node 8.10.0 or later'. On desktop it draws a phone frame: HomeStyles.tsx '@media (min-width: 480px) { max-height: 600px; width: 300px; }'.

### WEB-08

**ios-homescreen: drag-and-drop dependency** · gap-question · status `answered` · impact `plan-detail` · plan pp. 13 · affects: Home view and preloaded apps, Track A

- Plan: ios-homescreen: a React iOS-style springboard with grid, pages, and drag-and-drop.
- Finding: Its drag-and-drop comes from react-beautiful-dnd, which Atlassian has archived on GitHub and deprecated on npm. The README points users to Pragmatic drag and drop. Reusing this drag-and-drop approach would need a different library.
- Source (1-primary): https://github.com/atlassian/react-beautiful-dnd/blob/master/README.md
- Quote:

  > This project is now archived and is deprecated on npm.

- Note: API (https://api.github.com/repos/atlassian/react-beautiful-dnd): "archived":true, last push 2025-08-18. Per the plan (p13), the glass has no touchscreen and every action must be reachable from the phone remote, so pointer drag-and-drop would only matter in the browser preview.

### WEB-09

**ios-homescreen: Apple artwork** · gap-question · status `answered` · impact `plan-changing` · plan pp. 13, 14, 23 · affects: CLAUDE.md, Designs, Home view and preloaded apps, Track A

- Plan: Original artwork only. Icons and layouts on the device are original; no Apple icons or screens ship in the build. / CLAUDE.md: No Apple icons, screens or other Apple artwork in this repo.
- Finding: Yes, by every sign in the repo. A commit titled 'add ios 14 wallpaper' changed public/img/homescreen.webp, which HomeStyles.tsx uses as the full-screen background. public/img/ holds icons named and labelled as Apple's own apps: App Store, FaceTime, Wallet, Health, Home, TV, Books, Settings, Notes, Reminders, Stocks, News, Maps, Messages, Calculator, Camera, Clock, Weather, Photos and Calendar. One file is named 'find my iphone,ios,ios 13,ios13,ipad os,ui,iphone os,1575949.png'. There are also third-party brand logos (Instagram, YouTube, Slack, Spotify, PayPal and others). Forking it would bring Apple artwork into the repo, which the plan's CLAUDE.md forbids.
- Source (1-primary): https://api.github.com/repos/erickbogarin/ios-homescreen/commits/bb172e5
- Quote:

  > "msg":"feat: add ios 14 wallpaper" ... {"filename":"public/img/homescreen.webp","status":"modified"}

- Note: Commit dated 2020-07-18. Icon labels come from https://github.com/erickbogarin/ios-homescreen/blob/develop/shared/data/apps.json, e.g. '"image": "img/app-store.webp", "label": "App Store"' and '"image": "img/apple-tv.webp", "label": "TV"'. The file list is from https://api.github.com/repos/erickbogarin/ios-homescreen/git/trees/develop?recursive=1. HomeStyles.tsx: "background-image: url('img/homescreen.webp');". The images were judged from names, labels and the commit message only; they were not opened, because the rules forbid saving downloads.

- **Verifier:** upheld (high confidence).
  Source: https://api.github.com/repos/erickbogarin/ios-homescreen/commits/bb172e5

  > "msg":"feat: add ios 14 wallpaper" ... {"filename":"public/img/homescreen.webp","status":"modified"} (sha bb172e5bf15acfc627bba908ddae87a7a5bc667e, 2020-07-18) | components/HomeStyles.tsx: "background-image: url('img/homescreen.webp'); background-size: cover;" | shared/data/apps.json labels: "Facetime", "Calendar", "Photos", "Camera", "Calculator", "Clock", "Maps", "Weather", "Reminders", "Notes", "Stocks", "News", "Books", "App Store", "TV", "Health", "Home", "Wallet", "Settings" | components/Dock.tsx: "import messages from 'public/img/messages.png'" ... "label: 'messages'" (also phone, mail, spotify) | tree contains "public/img/find my iphone,ios,ios 13,ios13,ipad os,ui,iphone os,1575949.png". Inspected visually: settings.png (48x48) is the grey gear Settings icon, and homescreen.webp (600x1000) is the orange, red and blue curved iOS 14-style wallpaper.

### WEB-10

**iOS26: license, status, stack, artwork** · gap-question · status `unanswered` · impact `plan-detail` · plan pp. 14, 25 · affects: Sources, Home view and preloaded apps

- Plan: iOS26 ... built on a tokenized design system. It assumes a rooted phone, so treat it as a reference for structure and tokens
- Finding: Unanswered. The repo returns 404 and has no archived copy, so its license, archived flag, last push, language, framework versions and any Apple artwork are all unknown.
- Source (none): https://github.com/OpenJawCode/iOS26
- Quote:

  > 404 https://github.com/OpenJawCode/iOS26

- Note: See WEB-02 for where I looked. Its structure or tokens cannot be reused until a reachable source with a known license is found.

### WEB-11

**HMLauncherView: license** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 25 · affects: Sources

- Plan: HMLauncherView: an older springboard component, useful only as a behavior reference (archived). [cited URL: github.com/xxhp/hmlauncherview]
- Finding: The upstream, heikomaass/HMLauncherView, is Apache-2.0: its LICENSE has a 2014 copyright with the Apache 2.0 notice, the README says Apache 2.0, and the podspec says license 'Apache 2.0'. GitHub's API shows NOASSERTION because the file holds only the short notice. The fork the plan cites, xxhp/HMLauncherView, has no license (license null, no LICENSE file). Its last push, 2012-07-15, predates the upstream's 2014 license. The Sources entry should point to the upstream.
- Source (1-primary): https://github.com/heikomaass/HMLauncherView/blob/master/LICENSE
- Quote:

  > Licensed under the Apache License, Version 2.0 (the "License");

- Note: Upstream README: 'HMLauncherView is available under the Apache 2.0 license. See the LICENSE file for more info.' Fork: https://api.github.com/repos/xxhp/hmlauncherview returns "license":null. Upstream API license field: "NOASSERTION". Upstream LICENSE copyright year: 2014.

### WEB-12

**HMLauncherView: archived flag and last push** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Sources

- Plan: HMLauncherView ... (archived).
- Finding: Cited fork: archived false, last push 2012-07-15, 0 stars. Upstream: archived false, last push 2014-07-05, 190 stars and 24 forks, described as '[ABANDONED]'. Neither has been updated in over 12 years.
- Source (1-primary): https://api.github.com/repos/heikomaass/HMLauncherView
- Quote:

  > "archived":false ... "description":"[ABANDONED] UI component for buttons like Apple's SpringBoard" ... "pushed_at":"2014-07-05T11:03:34Z"

- Note: Fork: https://api.github.com/repos/xxhp/hmlauncherview returns "pushed_at":"2012-07-15T09:33:17Z". The fork's latest commit is 20443bd, dated 2012-07-15.

### WEB-13

**HMLauncherView: language and framework** · gap-question · status `answered` · impact `none` · plan pp. 14 · affects: Sources, Home view and preloaded apps

- Plan: HMLauncherView: an older springboard component, useful only as a behavior reference
- Finding: Objective-C, for UIKit on iOS. The upstream is CocoaPods pod 1.0.3 with a minimum platform of iOS 6.1, uses ARC, and ships an Xcode example project. It is not web code, so for a React home view it can only be a behaviour reference, which is how the plan already uses it.
- Source (1-primary): https://github.com/heikomaass/HMLauncherView/blob/master/HMLauncherView.podspec
- Quote:

  > s.version          = "1.0.3" ... s.platform     = :ios, '6.1' ... s.requires_arc = true

- Note: GitHub reports the language as Objective-C for both the fork and the upstream. Upstream VERSION file: 1.0.3.

### WEB-14

**HMLauncherView: Apple artwork** · gap-question · status `answered` · impact `none` · plan pp. 14, 23 · affects: CLAUDE.md, Sources

- Plan: No Apple icons or screens ship on the device. / CLAUDE.md: No Apple icons, screens or other Apple artwork in this repo.
- Finding: No sign of Apple artwork. The example images are named 1.png to 14.png, a.png to m.png, close.png and icon_border_bold_dark/light.png. Their GIMP sources are named number.xcf and number_retina.xcf, which points to author-made number and letter tiles. No file is named after an Apple app or wallpaper. The images were not opened.
- Source (1-primary): https://api.github.com/repos/heikomaass/HMLauncherView/git/trees/master?recursive=1
- Quote:

  > Example/HMLauncherViewExample/images/number.xcf | Example/HMLauncherViewExample/images/icon_border_bold_dark.png

- Note: The cited fork (xxhp) has the same image set under HMLauncherViewExample/images/. Judged from file names only.

### WEB-15

**wasm-pack: rustwasm org sunset** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 23 · affects: End-to-end run and deploy flow, CLAUDE.md, Track C, Phase 0

- Plan: Build. pnpm build produces the static web bundle; wasm-pack builds the Rust pipeline to WASM / CLAUDE.md: `pnpm wasm` build native/rust to WASM
- Finding: Confirmed. The Rust project's Inside Rust blog announced that the rustwasm GitHub organization would be archived in September 2025. wasm-bindgen would move to a new wasm-bindgen organization with new maintainers. The other repos would be archived or handed to their existing maintainers; wasm-pack is in that list. Every public repo left in the rustwasm org is now archived, including the Rust and WebAssembly book and wasm-pack-template, so tutorials and templates there are frozen.
- Source (1-primary): https://blog.rust-lang.org/inside-rust/2025/07/21/sunsetting-the-rustwasm-github-org
- Quote:

  > In September of 2025 the rustwasm GitHub organization will be archived to cease all activity within the organization. | The wasm-bindgen repository is going to be transferred to a new wasm-bindgen organization with new additional maintainers. | All other repositories in the rustwasm organization will be archived or transferred to their existing maintainers if needed.

- Note: Post dated 2025-07-21. Org listing (https://api.github.com/orgs/rustwasm/repos): all 21 repos show archived=true, e.g. book, wasm-pack-template, create-wasm-app, rust-webpack-template.

### WEB-16

**wasm-pack and wasm-bindgen: current home and maintenance** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 23 · affects: End-to-end run and deploy flow, CLAUDE.md, Phase 0, Track C

- Plan: wasm-pack builds the Rust pipeline to WASM
- Finding: Both are maintained and now live in the wasm-bindgen GitHub organization; the old rustwasm URLs redirect there. wasm-pack (wasm-bindgen/wasm-pack) is not archived, was last pushed 2026-12-03, and GitHub lists it as Apache-2.0. Its latest release is v0.15.1 (2026-10-30), after v0.15.0 (2026-05-15) and v0.14.0 (2026-01-20). wasm-bindgen (wasm-bindgen/wasm-bindgen) released 0.2.130 on 2026-10-30. wasm-pack's docs moved to wasm-bindgen.github.io/wasm-pack.
- Source (1-primary): https://api.github.com/repos/rustwasm/wasm-pack
- Quote:

  > "archived":false ... "full_name":"wasm-bindgen/wasm-pack" ... "pushed_at":"2026-12-03T02:38:18Z"

- Note: Releases: https://api.github.com/repos/wasm-bindgen/wasm-pack/releases (v0.15.1 published 2026-10-30T05:44:08Z). https://api.github.com/repos/wasm-bindgen/wasm-bindgen/releases (0.2.130 published 2026-10-30T06:16:00Z). The wasm-pack README links 'https://wasm-bindgen.github.io/wasm-pack/book'. Current versions to pin as of 2026-12-07: wasm-pack 0.15.1, wasm-bindgen 0.2.130.

### WEB-17

**Rust to WASM for browsers: current recommended route** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10, 18, 23 · affects: End-to-end run and deploy flow, CLAUDE.md, Track C, Repository scaffold

- Plan: Perf-critical native: Rust ... compiled to WASM for the browser / wasm-pack builds the Rust pipeline to WASM
- Finding: The wasm-bindgen guide ties deployment to the --target flag. To load directly in a browser with no bundler, use --target web. The default 'bundler' output needs a bundler: webpack is the only one listed as fully compatible, and Rolldown works with rolldown-plugin-wasm. For publishing to npm, the guide names wasm-pack as the tool. Vite 8 builds with Rolldown and can import .wasm files directly as ES modules, which needs top-level await. The plan's wasm-pack step is still valid, but the plan should say which output target the web bundle uses: web, or bundler plus a plugin.
- Source (1-primary): https://github.com/wasm-bindgen/wasm-bindgen/blob/main/guide/src/reference/deployment.md
- Quote:

  > For this use case you'll want to use the `--target web` flag. | Currently the only known bundler known to be fully compatible with `wasm-bindgen` is [webpack]. Rolldown is also compatible with [`rolldown-plugin-wasm`].

- Note: Live guide (https://wasm-bindgen.github.io/wasm-bindgen/reference/deployment.html): 'If you'd like to deploy compiled WebAssembly to NPM, then the tool for the job is `wasm-pack`.' Vite: 'A build command that bundles your code with Rolldown' (https://github.com/vitejs/vite/blob/main/docs/guide/index.md). Vite: 'a directly imported `.wasm` file behaves as an async module and requires top-level `await` support' (https://github.com/vitejs/vite/blob/main/docs/guide/features.md). The sunset post itself recommends nothing beyond forking repos you rely on.

### WEB-18

**pnpm: current major** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 23 · affects: Phase 0, CLAUDE.md, Engineering principles

- Plan: Package manager: pnpm. / Reproducible and lean. Pinned toolchains, a single package manager
- Finding: pnpm 12 is the current major. On npm, 'latest' is 12.26.0 and 'next-12' is 12.28.0, released 2026-12-07. pnpm 12 is a native executable that needs Node.js only to install from npm, not to run. pnpm 11.29.0 was also released on 2026-11-22.
- Source (1-primary): https://registry.npmjs.org/-/package/pnpm/dist-tags
- Quote:

  > "latest-12":"12.26.0","latest":"12.26.0","next-12":"12.28.0"

- Note: pnpm docs (https://github.com/pnpm/pnpm.io/blob/main/docs/installation.md): 'pnpm 12 is the current release line. The `latest` tag on npm points at it' and 'pnpm 12 is a native executable and does not require Node.js after it is installed.' GitHub releases (https://api.github.com/repos/pnpm/pnpm/releases): v12.28.0 published 2026-12-07; v12.26.0, marked latest, published 2026-12-02. The compatibility table marks pnpm 12 as working with Node.js 18 through 26.

### WEB-19

**pnpm: how a repo pins it** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 22 · affects: Phase 0, CLAUDE.md, Engineering principles

- Plan: Reproducible and lean. Pinned toolchains, a single package manager / Phase 0: pin toolchains
- Finding: Put an exact version in the packageManager field of package.json, for example "packageManager": "pnpm@12.x.y". If a command runs under a different pnpm version, pnpm switches to the pinned one. That behaviour is set by pmOnFail, whose default is 'download'. To allow a version range instead, use devEngines.packageManager; pnpm records the resolved version in pnpm-lock.yaml. Corepack reads the same packageManager field, but pnpm 12 enforces the pin without Corepack.
- Source (1-primary): https://github.com/pnpm/pnpm.io/blob/main/docs/package_json.md
- Quote:

  > Names the project's package manager and its exact version: ... "packageManager": "pnpm@12.0.0" ... When a command runs with a different pnpm version, pnpm switches to the pinned one, as set by [`pmOnFail`]\(./settings/cli.md#pmonfail). To allow a range of versions, use [`devEngines.packageManager`]\(#devenginespackagemanager).

- Note: pnpm settings (https://github.com/pnpm/pnpm.io/blob/main/docs/settings/cli.md): '`download`: download and run the declared pnpm version (this is the default and matches the previous `managePackageManagerVersions: true` behavior).' pmOnFail replaces the removed managePackageManagerVersions, packageManagerStrict and packageManagerStrictVersion settings and the COREPACK_ENABLE_STRICT variable. devEngines.runtime can also pin Node; the docs example is node ^24.4.0 with onFail 'download'. Corepack README: 'Set your package's manager with the `packageManager` field in `package.json`'.

### WEB-20

**Corepack: bundled with Node.js?** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 22 · affects: Phase 0, CLAUDE.md

- Plan: Pinned toolchains, a single package manager / CLAUDE.md: Run `pnpm install` then `pnpm dev`
- Finding: No longer. Corepack shipped with Node.js from 14.19.0 up to, but not including, 25.0.0. On the current LTS, Node 26, it must be installed separately with npm, and Node's own Corepack docs page now redirects to the Corepack repo. Corepack itself is still maintained: MIT license, last push 2026-12-07, npm latest 0.37.0. It is not needed to pin pnpm, because pnpm 12 enforces packageManager itself (WEB-19). The CLAUDE.md bootstrap should not assume 'corepack enable' works on a fresh Node install.
- Source (1-primary): https://github.com/nodejs/corepack/blob/main/README.md
- Quote:

  > Corepack is distributed with Node.js from version 14.19.0 up to (but not including) 25.0.0. ... npm install -g corepack

- Note: https://nodejs.org/api/corepack.html returned '308 Permanent Redirect' to https://github.com/nodejs/corepack#readme. npm (https://registry.npmjs.org/-/package/corepack/dist-tags): "latest":"0.37.0". Repo metadata: archived false, pushed_at 2026-12-07T20:42:14Z.

### WEB-21

**Node.js: current LTS line** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 18, 22 · affects: Phase 0, CLAUDE.md, Engineering principles

- Plan: Pinned toolchains / Develop (Mac). pnpm dev serves the home view locally
- Finding: Node.js 26 ('Lithium') is the Active LTS line. It entered LTS on 2026-10-28, moves to maintenance on 2027-10-20, and reaches end of life on 2029-04-30. The newest LTS release is v26.14.0 (2026-11-30). Node 24 ('Krypton') has been in maintenance since 2026-10-20 and reaches end of life on 2028-04-30. Node 22 reaches end of life on 2027-04-30. Node 27 is in alpha.
- Source (1-primary): https://github.com/nodejs/Release/blob/main/schedule.json
- Quote:

  > "v26": { "start": "2026-05-05", "lts": "2026-10-28", "maintenance": "2027-10-20", "end": "2029-04-30", "codename": "Lithium" }

- Note: https://nodejs.org/dist/index.json: {"version":"v26.14.0","date":"2026-11-30", ... lts "Lithium". The first Lithium release was v26.13.0, dated 2026-10-28. v27.0.0-alpha.0.2.0 is dated 2026-11-25.

### WEB-22

**Playwright: toHaveScreenshot and where baselines come from** · gap-question · status `answered` · impact `plan-changing` · plan pp. 13, 21, 23 · affects: Testing and audit strategy, Phase 6, Designs, CLAUDE.md, Repository scaffold

- Plan: Visual regression at device resolution. Snapshot the home view and every app at 1080x1920; any unintended pixel change fails the build. ... The first baselines are the design boards, exported at 1080x1920. / Native pixels. Boards are drawn at 1080 x 1920, so a built screen can be compared with its board pixel for pixel.
- Finding: The feature exists: expect(page).toHaveScreenshot() compares a page against a stored reference PNG. Playwright makes that reference itself on the first run and compares later runs against it. The docs warn that rendering varies with host OS, browser version, settings, hardware and headless mode, and that screenshots differ between browsers and platforms because of rendering and fonts. They advise running tests in the same environment that made the baseline. A board exported from a design tool comes from a different environment than the browser render Playwright compares. So the plan's 'first baselines are the design boards' and its pixel-for-pixel board comparison conflict with how the tool documents baselines, and the visual-regression gate needs restating.
- Source (1-primary): https://github.com/microsoft/playwright/blob/main/docs/src/test-snapshots-js.md
- Quote:

  > On first execution, Playwright test will generate reference screenshots. Subsequent runs will compare against the reference. | For consistent screenshots, run tests in the same environment where the baseline screenshots were generated. | Screenshots differ between browsers and platforms due to different rendering, fonts and more, so you will need different snapshots for them.

- Note: The live page (https://playwright.dev/docs/test-snapshots) lists tolerance options: '`threshold` defines which pixels are considered different.' and '`maxDiffPixels` is an acceptable amount of pixels that could be different.' Update command: 'npx playwright test --update-snapshots'. @playwright/test npm latest is 1.65.2 (https://registry.npmjs.org/-/package/@playwright/test/dist-tags).

- **Verifier:** upheld (high confidence).
  Source: https://github.com/microsoft/playwright/blob/main/docs/src/test-snapshots-js.md

  > "Playwright Test includes the ability to produce and visually compare screenshots using `await expect(page).toHaveScreenshot()`. On first execution, Playwright test will generate reference screenshots. Subsequent runs will compare against the reference." | "Browser rendering can vary based on the host OS, version, settings, hardware, power source (battery vs. power adapter), headless mode, and other factors. For consistent screenshots, run tests in the same environment where the baseline screenshots were generated." | "Screenshots differ between browsers and platforms due to different rendering, fonts and more, so you will need different snapshots for them." | Also: "`threshold` ... between `0` (strict) and `1` (lax). Defaults to `0.2`." The file was last changed 2026-09-29 (commit 0bd86d523f). The plan PDF does not name Playwright; it says "The first baselines are the design boards, exported at 1080x1920."

### WEB-23

**Playwright: 1080x1920 viewport config** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21, 23 · affects: Testing and audit strategy, Phase 6, CLAUDE.md, Repository scaffold

- Plan: `pnpm test:visual` visual regression at 1080x1920 / Target render surface: 1080x1920 portrait. Always test at this size.
- Finding: Set the viewport for each project in playwright.config under use: { ...devices['Desktop Chrome'], viewport: { width, height } }. The viewport line must come after the devices spread, because device presets set their own viewport. A single test file can override it with test.use({ viewport: {...} }). For this plan the setting would be viewport: { width: 1080, height: 1920 }. deviceScaleFactor is a separate context option; the docs' high-DPI example sets it to 2.
- Source (1-primary): https://github.com/microsoft/playwright/blob/main/docs/src/emulation.md
- Quote:

  > // It is important to define the `viewport` property after destructuring `devices`, // since devices also define the `viewport` for that device. viewport: { width: 1280, height: 720 }, ... test.use({ viewport: { width: 1600, height: 1200 }, });

- Note: The 1080 and 1920 values come from the plan; the key format comes from the docs. page.setViewportSize() is also documented for resizing a single page.

### WEB-24

**Playwright: bundled Firefox version** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21, 22, 23 · affects: Testing and audit strategy, Phase 6, Risks

- Plan: This is how you prove it renders exactly as designed before it reaches the glass. / The glass renders a BUNDLED web engine (GeckoView)
- Finding: Playwright 1.65 (npm latest 1.65.2) runs Firefox 159.0, Chromium 158.0.8127.18 and WebKit 27.2. Visual tests in CI therefore render in a current desktop browser build. If the glass runs an older pinned GeckoView, passing CI screenshots do not prove what the glass shows, so the plan's 'renders exactly as designed before it reaches the glass' also needs an on-device check.
- Source (1-primary): https://github.com/microsoft/playwright/blob/main/docs/src/release-notes-js.md
- Quote:

  > ## Version 1.65 ... ### Browser Versions ... - Chromium 158.0.8127.18 - Mozilla Firefox 159.0 - WebKit 27.2

- Note: The inference rests on the test-snapshots doc saying rendering varies with browser 'version' and between browsers (WEB-22). Which GeckoView version the glass runs is a question for the android-platform lens.

### WEB-25

**React: current major** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6, 7, 9 · affects: Languages and the lean stack, Phase 0, Track A

- Plan: Home view + apps: React + TypeScript
- Finding: React 19 is the current major. npm 'latest' is 19.3.1. react.dev shows 'Latest version: 19.3', with v19.3.0 released September 9, 2026.
- Source (1-primary): https://registry.npmjs.org/-/package/react/dist-tags
- Quote:

  > "latest":"19.3.1"

- Note: https://react.dev/versions: 'Latest version: 19.3' and 'v19.3.0 (September 9, 2026)'.

### WEB-26

**React: supported browsers** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22, 23 · affects: Languages and the lean stack, Risks

- Plan: The glass renders a BUNDLED web engine (GeckoView), NOT the device WebView. Never assume the stock Android 6 WebView can run the UI.
- Finding: React publishes no list of minimum browser versions, and react.dev/versions has no browser statement. The standing requirement dates from React 18. React dropped Internet Explorer because new features rely on modern browser features such as microtasks, and React needs Promise, Symbol and Object.assign. No React page fetched gives a minimum Firefox version.
- Source (1-primary): https://react.dev/blog/2022/03/08/react-18-upgrade-guide
- Quote:

  > In this release, React is dropping support for Internet Explorer ... new features introduced in React 18 are built using modern browser features such as microtasks which cannot be adequately polyfilled in IE. | React now depends on modern browsers features including `Promise`, `Symbol`, and `Object.assign`.

- Note: The React 18 upgrade guide is dated 2022-03-08. In practice, the bundler's build target sets the engine floor (WEB-27, WEB-28).

### WEB-27

**Vite: default build target** · gap-question · status `answered` · impact `plan-changing` · plan pp. 18, 22, 23 · affects: Phase 0, Phase 2, End-to-end run and deploy flow, Risks, Track A, Track B

- Plan: pnpm build produces the static web bundle / The glass renders a BUNDLED web engine (GeckoView)
- Finding: Vite 8 (8.4.1, released 2026-12-02) sets build.target to 'baseline-widely-available' by default. That is chrome111, edge111, firefox114, safari16.4 and ios16.4: browsers that were Baseline Widely Available as of 2026-01-01, a date fixed for each Vite major. A default Vite build expects Firefox 114 or later. If the bundled GeckoView is pinned below Gecko 114, build.target must be set to that engine. The plan names neither a bundler nor a build target, so the engine version and the web build target have to be pinned together. That ties Track A's toolchain pin to Track B's engine choice and belongs in the Phase 0 pins and the Phase 2 gate.
- Source (1-primary): https://github.com/vitejs/vite/blob/main/docs/config/build-options.md
- Quote:

  > The default value is a Vite special value, `'baseline-widely-available'`, which targets the minimum browser versions compatible with Baseline Widely Available as of a date fixed for each major release (2026-01-01 for this major). Specifically, it is `['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4']`.

- Note: The same values appear on https://vite.dev/config/build-options and in https://vite.dev/guide/build ('Firefox >=114'). Vite main is at 8.4.1, which is also npm latest (https://registry.npmjs.org/-/package/vite/dist-tags). Whether the GeckoView that runs on Android 6 is older than 114 is for the android-platform lens.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/vitejs/vite/blob/main/docs/config/build-options.md

  > "Browser compatibility target for the final bundle. The default value is a Vite special value, `'baseline-widely-available'`, which targets the minimum browser versions compatible with [Baseline](https://web-platform-dx.github.io/baseline/) Widely Available as of a date fixed for each major release ([2026-01-01 for this major]\(...)). Specifically, it is `['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4']`." The text is identical on main and at tag v8.4.1. npm registry (https://registry.npmjs.org/vite): "latest":"8.4.1", "8.4.1": "2026-12-02T03:26:07.850Z". The plan PDF's text names no Vite, webpack, esbuild, rollup, bundler, build target or GeckoView version; Phase 0 says "pin toolchains".

### WEB-28

**Vite: lowest Firefox it can target; polyfills** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 22, 23 · affects: Phase 2, Risks, Track A

- Plan: pnpm build produces the static web bundle / The glass renders a BUNDLED web engine (GeckoView)
- Finding: build.target can be set as low as es2015, but Vite's output still needs Firefox 67 or later (Chrome 64, Safari 11.1, Edge 79), because it relies on native ESM dynamic import and import.meta. By default Vite only transforms syntax and adds no polyfills. Older browsers are served through @vitejs/plugin-legacy, which emits legacy chunks with polyfills for browsers without native ESM. An engine below Gecko 67 would need that plugin, and web APIs missing from an older engine need their own polyfills.
- Source (1-primary): https://github.com/vitejs/vite/blob/main/docs/guide/build.md
- Quote:

  > You can specify custom targets via the build.target config option, where the lowest target is es2015. If a lower target is set, Vite will still require these minimum browser support ranges as it relies on native ESM dynamic import, and import.meta: ... - Firefox >=67 ... Note that by default, Vite only handles syntax transforms and does not cover polyfills. ... Legacy browsers can be supported via @vitejs/plugin-legacy, which will automatically generate legacy chunks and corresponding ES language feature polyfills.

- Note: From the Vite 8 docs on main (version 8.4.1). This becomes plan-changing only if the pinned GeckoView is older than Gecko 67, which is for the android-platform lens to settle.

### WEB-29

**Inter (Google Fonts): license** · gap-question · status `answered` · impact `plan-detail` · plan pp. 2, 11, 12, 13 · affects: Designs, Phase 0, Repository scaffold

- Plan: Designs: six design boards exist, with every mirror screen at the panel's native 1080x1920 (the plan text does not name the font; the brief says the boards use Inter from Google Fonts)
- Finding: Inter uses the SIL Open Font License 1.1 (SPDX OFL-1.1). That holds both upstream (rsms/inter) and in Google Fonts' copy (google/fonts ofl/inter, where METADATA gives license 'OFL'). Google Fonts ships it as two variable TTFs: Inter[opsz,wght].ttf and Inter-Italic[opsz,wght].ttf.
- Source (1-primary): https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt
- Quote:

  > Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter) | This Font Software is licensed under the SIL Open Font License, Version 1.1.

- Note: The upstream LICENSE.txt (https://github.com/rsms/inter/blob/master/LICENSE.txt) says the same, and GitHub's SPDX is 'OFL-1.1'. rsms/inter was last pushed 2024-11-19. Google Fonts METADATA.pb: license: "OFL", date_added: "2020-01-24". The plan text never names the font; the brief supplied it.

### WEB-30

**Inter: bundling the font files offline in the app** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 9 · affects: Designs, Engineering principles, Phase 0, Repository scaffold

- Plan: Local-first, cloud-optional ... The device works with no internet beyond those. / packages/ui design system
- Finding: Allowed. The OFL lets anyone use, copy, embed and redistribute the fonts, and lets them be bundled with any software. The conditions: each copy carries the copyright notice and the license, the font is never sold by itself, and any modified version stays under the OFL. So Inter's files can ship inside the web bundle and the glass-host APK for offline use, as long as OFL.txt with the copyright line ships with them. The rsms/inter LICENSE names no Reserved Font Name after its copyright line.
- Source (1-primary): https://github.com/rsms/inter/blob/master/LICENSE.txt
- Quote:

  > Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions: | 1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself. | 2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license.

- Note: OFL text version dated 26 February 2007. Condition 5: the font 'must be distributed entirely under this license, and must not be distributed under any other license.' The preamble says fonts 'can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works.'

### Not found (web-stack)

- The iOS26 repository cited in the PDF (github.com/OpenJawCode/iOS26): its content, license, framework, artwork, and the 'assumes a rooted phone' claim (looked: The cited URL (HTTP 404 via curl and via the authenticated gh API). The account's public repo list (2 forks, neither iOS26). A path grep of the claude-directory fork's tree. GitHub repo searches for 'iOS26', 'liquid glass springboard', 'iOS26 springboard', 'liquid glass launcher', 'ios homescreen liquid glass', 'iOS 26 launcher control center dock folders'. The Wayback Machine availability API and CDX (no snapshots). One generic web search for an iOS 26 Liquid Glass springboard recreation.)
- A React 19 list of minimum browser versions (e.g. a minimum Firefox) (looked: react.dev/versions; a web search for React 19 supported browsers; the React 18 upgrade guide, which only drops IE and lists the required JS features.)
- Visual confirmation that the ios-homescreen and HMLauncherView image files are, or are not, Apple artwork (looked: Judged from repo file names, apps.json labels and commit messages only. The image files were not opened, because the rules forbid saving downloads.)
- A Rust-project statement after the sunset on the recommended way to build Rust to WASM for browsers (looked: The Inside Rust sunset post (recommends only forking repos you rely on). Answered instead from the wasm-bindgen guide (deployment.md) and the wasm-pack README.)

## Try-on, vision and add-on compute (`vision`)

27 findings; 76 tool calls.


### VIS-01

**MediaPipe Tasks: on-device, web via WASM, optional GPU delegate** · pdf-claim · status `confirmed` · impact `none` · plan pp. 10, 11, 14 · affects: Track C, Languages table (Vision/ML row), The Closet try-on (Tier 1 tooling)

- Plan: MediaPipe Tasks runs pose landmarking and segmentation on-device, in the web layer via WASM, with an optional GPU delegate.
- Finding: Confirmed. Google's MediaPipe page (the PDF's cited URL) says Tasks run on-device on the Web with CPU and GPU acceleration through WebGL, WebAssembly and WebGPU. The web setup guide says the delegate option picks WebGL/WebGPU (GPU) or WebAssembly (CPU), and CPU is the default, so the GPU delegate is optional as the plan says. Pose Landmarker can output a segmentation mask, and there is also a separate Image Segmenter task.
- Source (1-primary): https://developers.google.com/edge/mediapipe
- Quote:

  > Run vision, text, audio, retrieval, and decision models directly in your app across Web, Android, iOS, Python, and Flutter with on-device CPU and GPU acceleration. ... Web & JavaScript npm / CDN · WebGL, WebAssembly & WebGPU

- Note: Also fetched: https://developers.google.com/edge/mediapipe/solutions/setup_web ('delegate Enables hardware acceleration through WebGL/WebGPU ( GPU ) or WebAssembly ( CPU ). Default value: CPU') and https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker ('outputSegmentationMasks Whether Pose Landmarker outputs a foreground segmentation mask for each detected pose. Boolean false'; 'Runs in your browser with WebAssembly.'). No page dates shown.

### VIS-02

**MediaPipe data egress (privacy notice)** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 11, 14, 26 · affects: Engineering principles (Local-first), Using the on-device hardware (privacy pattern), Build audit, Track C, Risks

- Plan: MediaPipe does not send the camera to any server; audit: 'MediaPipe running on-device without sending data to Google'.
- Finding: Partly true. Google's MediaPipe Tasks Privacy Notice says input data (images, video) is processed on the device and is not sent to Google servers, so 'does not send the camera to any server' holds for MediaPipe itself. But the same notice says the Tasks APIs send performance and usage metrics to Google, and it makes the app developer responsible for getting user consent where the law requires it. So the audit line 'without sending data to Google' is wrong as written. The Local-first principle ('the network is used only for the optional photoreal render and for data feeds') does not account for this metrics traffic. The PDF's cited page (developers.google.com/edge/mediapipe) says nothing about data; the notice is linked from the npm package description.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/privacy
- Quote:

  > When you use MediaPipe Tasks, processing of the input data (e.g. images, video, text) takes place on device, and MediaPipe does not send that input data to Google servers. As a result, you can use our MediaPipe Tasks APIs for processing data that shouldn't leave the device. MediaPipe Tasks APIs send metrics about the performance and utilization of the APIs in your app to Google.

- Note: Notice dated 'Last modified: June 5, 2026'. It also says: 'You are responsible for obtaining informed consent from your app users about Google's processing of MediaPipe metrics data as required by applicable law.' The npm description links https://goo.gle/mediapipe-privacy, which now redirects to an anchor on the tasks page that no longer holds the text. The notice gives no way to turn the metrics off. The plan needs a decision (consent, block at the network, or accept), and someone should check on the device what the bundled engine actually sends.

- **Verifier:** upheld (high confidence).
  Source: https://developers.google.com/edge/mediapipe/solutions/privacy

  > When you use MediaPipe Tasks, processing of the input data (e.g. images, video, text) takes place on device, and MediaPipe does not send that input data to Google servers. As a result, you can use our MediaPipe Tasks APIs for processing data that shouldn't leave the device. MediaPipe Tasks APIs send metrics about the performance and utilization of the APIs in your app to Google. Google uses this metrics data to measure performance, usage, debug, maintain and improve the MediaPipe Tasks, as further described in our Privacy Policy. You are responsible for obtaining informed consent from your app users about Google's processing of MediaPipe metrics data as required by applicable law.

### VIS-03

**Web package and lite pose model** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 11, 14 · affects: Track C, packages/vision, Engineering principles (Reproducible, Local-first)

- Plan: The web package is @mediapipe/tasks-vision with the lite pose model.
- Finding: Confirmed. The Pose Landmarker web guide installs @mediapipe/tasks-vision, and its examples load pose_landmarker_lite.task with the GPU delegate. The guide's examples fetch the WASM from cdn.jsdelivr.net using the @latest tag and the model from Hugging Face. A device meant to work offline has to bundle both files and pin their versions.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker/web_js
- Quote:

  > npm install @mediapipe/tasks-vision ... FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm") ... modelAssetPath: "pose_landmarker_lite.task", delegate: "GPU"

- Note: Sizes to bundle: tasks-vision 1.3.0 ships wasm/vision_wasm_internal.wasm at 14,936,533 bytes (jsDelivr listing https://data.jsdelivr.com/v1/packages/npm/@mediapipe/tasks-vision@1.3.0). pose_landmarker_lite.task is '5.78 MB (5,777,746 B)', SHA-256 59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a (https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite). The guide shows no date.

### VIS-04

**Drape as a MediaPipe try-on reference** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 14, 25 · affects: The Closet try-on (Tier 1 tooling), Sources, Track C

- Plan: Reference try-on builds: Drape (MediaPipe).
- Finding: Wrong. Drape does not use MediaPipe. Its README and code use TensorFlow.js MoveNet (SINGLEPOSE_LIGHTNING) on one still photo to estimate body measurements, then show a parametric Three.js mannequin. Its 'AR mode' is a 3D model you drag and scale over the camera view, with no tracking. It is an Expo/React Native phone app, not a web or mirror build. package.json has no @mediapipe dependency; the lockfile lists @mediapipe/pose only as a peer dependency of @tensorflow-models/pose-detection. Its license grants no reuse rights (VIS-18).
- Source (1-primary): https://github.com/Eren-Ozcan/drape/blob/master/README.md
- Quote:

  > `@tensorflow-models/pose-detection` (MoveNet) + `@tensorflow/tfjs-react-native` for on-device photo-based measurement estimation

- Note: README also says: 'The AR mode overlays the 3D model on the live camera feed and lets you drag/scale it into position — it is **not** full ARKit/ARCore world-tracking'. src/lib/poseEstimation.ts: 'poseDetection.createDetector(poseDetection.SupportedModels.MoveNet'. Repo created 2026-07-03, last push 2026-09-14.

- **Verifier:** not upheld (high confidence). The main claim holds: Drape (github.com/Eren-Ozcan/drape) does not use MediaPipe. It estimates body measurements from one photo with TensorFlow.js MoveNet (SINGLEPOSE_LIGHTNING) and renders a parametric Three.js mannequin. package.json has no @mediapipe dependency. The lockfile lists @mediapipe/pose only as a peerDependency of @tensorflow-models/pose-detection. metro.config.js maps '@mediapipe/pose' to an empty stub, listed among the 'modules we don't ship'. It is an Expo SDK 54 / React Native phone app (repo description: 'Virtual try-on mobile app'), and its license grants no reuse rights. One correction: AR mode does have some tracking. Besides drag and pinch-to-scale, ARViewScreen passes deviceStabilized to AvatarScene, which turns the model against phone tilt using expo-sensors DeviceMotion. That is 3-DoF phone-orientation tracking only. There is no body tracking and no world/SLAM tracking, so the garment never follows the person. One other GitHub try-on repo by that name exists (naveedkhan52u/Drape-virtual-try-on, a static web page); it has no MediaPipe references either.
  Source: https://github.com/Eren-Ozcan/drape/blob/master/src/three/AvatarScene.tsx

  > Counter-rotates the camera against device tilt (read from the gyro/accelerometer fusion in expo-sensors) so the model feels anchored in space as you move the phone, instead of stuck flat to the screen. This is a 3DOF approximation, not real SLAM/world tracking — Expo Go has no access to ARKit/ARCore plane or body tracking.

### VIS-05

**Meta-Closet as a VITON-HD try-on reference** · pdf-claim · status `confirmed` · impact `none` · plan pp. 14, 25 · affects: Sources, The Closet try-on (Tier 2)

- Plan: Reference try-on builds: Meta-Closet (VITON-HD).
- Finding: Confirmed. Meta-Closet's README names VITON-HD for the outfit overlay, and its models/ folder holds VITON-HD's inference code (SegGenerator, GMM, ALIASGenerator, VITONDataset). It works offline on still images, not as a live overlay (see VIS-19).
- Source (1-primary): https://github.com/Yuvan-1166/Meta-Closet/blob/main/README.md
- Quote:

  > VITON-HD – Realistic outfit overlay

- Note: models/test.py: 'from networks import SegGenerator, GMM, ALIASGenerator'; models/datasets.py: 'class VITONDataset(data.Dataset):'. Last push 2025-02-23.

### VIS-06

**Decart as a single-frame photoreal render** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 14, 15, 25 · affects: The Closet try-on (Tier 2 tooling), Decisions table (Try-on realism), Engineering principles (Local-first), services/tryon, Track C

- Plan: Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame.
- Finding: Partly true. Decart does offer hosted photoreal try-on, but not on a single frame. The cited repo and Decart's docs show Lucy VTON as a realtime model: it takes the live camera stream over WebRTC and streams video back. There is also a batch mode, but it takes pre-recorded video. No single-image try-on endpoint is documented. A single captured frame could only go to Decart's general image-edit model, lucy-image-2 (it accepts an optional reference image; $0.02 per 720p image), which is not a try-on model. The repo's own one-snapshot step ('extreme precision') uses FAL.AI Flux Klein 9B with a try-on LoRA, not Decart. Using Decart's try-on as designed means streaming the camera off the device continuously. That conflicts with the plan's 'capture one frame and send it' hybrid and its privacy framing, and it needs WebRTC and getUserMedia in the bundled engine.
- Source (1-primary): https://github.com/DecartAI/tryon-examples
- Quote:

  > Decart's `lucy-vton-latest` model takes a live camera feed and a garment reference image, then streams back video of the person wearing that garment - all through a WebRTC connection with no server-side rendering.

- Note: Decart VTON doc (https://docs.platform.decart.ai/models/realtime/virtual-try-on.md): 'Lucy VTON is also available as a batch/queue model for processing pre-recorded videos asynchronously.' Image-edit doc (https://docs.platform.decart.ai/models/image/image-editing.md): '`reference_image` (**optional**) — A reference image to guide the edit.' Repo README: 'The pipeline captures a snapshot from the camera, generates the precision image, then sends that to `setImage()` instead of the raw garment.' Repo last push 2026-10-06.

- **Verifier:** not upheld (high confidence). Partly right, but the conclusion goes too far. Confirmed: Decart's try-on models (lucy-vton-3.6/3.5, alias lucy-vton-latest) accept only a live WebRTC camera stream or, in batch mode, an uploaded MP4 ('data (required) — Input video of the person to dress'). No single-image try-on endpoint is documented. The repo's snapshot step ('extreme precision') uses FAL.AI Flux Klein 9B with a try-on LoRA, not Decart. Overstated: Decart does document a single-frame route that fits the plan. lucy-image-2 is a plain REST call: POST /v1/generate/lucy-image-2 with a required image ('data') and prompt and an optional reference_image, at $0.02 per 720p image. Decart files it under 'Image editing', not try-on, but its docs name 'Clothing Changes' as its best-performing edit type. So the plan's 'capture one frame and send it' step can use Decart without WebRTC and without continuous streaming. The plan should name lucy-image-2, not Lucy VTON. How well it reproduces a specific garment from a reference image is not documented and needs testing. If the realtime try-on route is chosen instead, note that Decart's native Android SDK requires Android API 24+ (Android 7.0). On the Android 6.0.1 Mirror, that route would need WebRTC and getUserMedia inside the bundled web engine.
  Source: https://docs.platform.decart.ai/models/image/image-editing.md

  > #### 1. Clothing Changes Lucy Image excels at swapping outfits while preserving motion, pose, and identity. This is where the model truly shines. ... * `reference_image` (**optional**) — A reference image to guide the edit. Use this to show the model exactly what you want to add or change (e.g., a specific pair of sunglasses, a logo, or a style reference).

### VIS-07

**Arduino cannot run vision models** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 15 · affects: Add-on compute

- Plan: An Arduino is a microcontroller for sensors, motors, and LEDs, with no GPU or neural engine, so it cannot run vision models.
- Finding: Wrong as a blanket statement. Arduino's own docs list boards that do this. The UNO Q pairs a Qualcomm Dragonwing QRB2210 processor (quad-core Cortex-A53 at 2.0 GHz, Adreno GPU, full Debian Linux) with an STM32 microcontroller, and Arduino markets it for 'AI-powered vision'. The Nicla Vision is sold as a standalone camera that processes images on the board and is suited to object recognition. The classic microcontroller-only boards were not checked against a primary page here. The plan's choice to keep Arduino out of the try-on compute path can still stand: the UNO Q has the same quad-core A53 class as the Mirror's 4x A53 @ 1.2 GHz. But the stated reason needs rewording.
- Source (1-primary): https://docs.arduino.cc/hardware/uno-q/
- Quote:

  > blending robust computing power from Qualcomm's advanced Dragonwing™ QRB2210 MPU running a full Debian Linux OS ... Quad-core Arm® Cortex®-A53 @ 2.0 GHz Adreno GPU 3D graphics accelerator ... From AI-powered vision and sound solutions that react intelligently to their environment

- Note: Nicla Vision (https://docs.arduino.cc/hardware/nicla-vision/): 'The Arduino® Nicla Vision is a ready-to-use, standalone camera for analyzing and processing images on the edge.' and 'it is suitable for asset tracking, object recognition and predictive maintenance.' Both pages show only '© 2026 Arduino'.

- **Verifier:** upheld (high confidence).
  Source: https://docs.arduino.cc/hardware/uno-q/

  > blending robust computing power from Qualcomm's advanced Dragonwing™ QRB2210 MPU running a full Debian Linux OS with upstream support, and the real-time responsiveness of a dedicated STM32U585 MCU ... Quad-core Arm® Cortex®-A53 @ 2.0 GHz Adreno GPU 3D graphics accelerator ... From AI-powered vision and sound solutions that react intelligently to their environment

### VIS-08

**Google Coral USB as an add-on accelerator** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 15 · affects: Add-on compute, Track C, Risks

- Plan: An external AI accelerator (for example a USB NPU/TPU such as a Google Coral), if the device can host and power it.
- Finding: Partly true. The Coral USB Accelerator is a USB add-on that 'adds an Edge TPU coprocessor' (4 TOPS int8), so the category is right. But its documented hosts are Linux (Debian 10-derived, on x86-64, Armv7 or Armv8), macOS and Windows. Android is not listed, the runtime library (libedgetpu) has no Android build, and the runtime repos are archived (VIS-24, VIS-26). So on the Android 6.0.1 Mirror, 'if the device can host it' has no documented way to be met. Coral only fits the plan's other option: a Linux mini-PC or single-board computer on the LAN, behind the vision contract. Power: it needs at least 500 mA at 5 V and peaks at 900 mA (VIS-27).
- Source (1-primary): https://gweb-coral-full.uc.r.appspot.com/static/files/Coral-USB-Accelerator-datasheet.pdf
- Quote:

  > The Coral USB Accelerator adds an Edge TPU coprocessor to your system. ... Supports Linux, Mac, and Windows on host CPU

- Note: Datasheet v1.4 (August 2020). coral.ai/docs/accelerator/datasheet/ now redirects to this appspot mirror. WebFetch cached the PDF in the session's tool-results folder on its own; I read it there and saved nothing myself.

- **Verifier:** upheld (high confidence).
  Source: https://gweb-coral-full.uc.r.appspot.com/static/files/Coral-USB-Accelerator-datasheet.pdf

  > The Coral USB Accelerator adds an Edge TPU coprocessor to your system. ... 4 TOPS total peak performance (int8) ... Supports Linux, Mac, and Windows on host CPU ... The device should be connected to a host computer with a USB cable that provides at least 500 mA at 5 V. Please note that when the device runs at maximum speed, it can draw a peak current of 900 mA.

### VIS-09

**Qualcomm on-device AI mirror** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 15 · affects: Add-on compute, Sources

- Plan: Qualcomm is now shipping an on-device AI mirror with modular third-party agents (PDF cites no source).
- Finding: Only partly supported. The one Qualcomm source found mentions 'an interactive smart mirror' as one of several demos at the Qualcomm and Arduino trade-show booths (blog post, 9 Mar 2026). It does not say Qualcomm is shipping a mirror, and it does not mention modular third-party agents, so neither of those claims has a primary source. A low-grade news article (emergent.sh, 10 Oct 2026, no link to Qualcomm) calls a 'Qualcomm AI Smart Mirror' shown at IMC 2026 a 'hardware prototype' and 'reference design', with partner products in 2027 and a modular agent design. If that is accurate, 'now shipping' is wrong. The PDF should cite a source and say 'demoed' rather than 'shipping'.
- Source (1-primary): https://www.qualcomm.com/news/onq/2026/03/how-qualcomm-dragonwing-powers-industrial-edge-ai
- Quote:

  > including an interactive smart mirror, an engaging chatbot, an AMR and more.

- Note: Qualcomm article dated March 9, 2026. Lead only, not used as a source: https://emergent.sh/news/qualcomm-ai-smart-mirror-debuts-imc-2026 (dated October 10, 2026).

### VIS-10

**tasks-vision current version and date** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track C, packages/vision, Engineering principles (Reproducible), CLAUDE.md (pinned toolchains)

- Plan: Gap a: @mediapipe/tasks-vision current version and its release date.
- Finding: The latest stable version is 1.3.0, published 2026-12-03 (4 days before today). A nightly channel publishes a release candidate every day (1.3.1-rc.20261207 today). The plan should pin 1.3.0 rather than the guides' @latest tag.
- Source (1-primary): https://registry.npmjs.org/@mediapipe/tasks-vision
- Quote:

  > "dist-tags":{"latest":"1.3.0","nightly":"1.3.1-rc.20261207"} ... "1.3.0":"2026-12-03T20:05:33.462Z"

- Note: Registry last modified 2026-12-07. Package description: 'MediaPipe Vision Tasks. See the privacy notice at https://goo.gle/mediapipe-privacy.'

### VIS-11

**tasks-vision browser requirements and Firefox** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track C, Track B (bundled engine), Risks (bundled-engine performance)

- Plan: Gap a: browser requirements; is Firefox supported?
- Finding: The web setup guide requires a modern browser with WebAssembly and names Chrome, Edge, Safari and Firefox. Firefox is supported, which matters for the GeckoView engine choice; the GeckoView version on Android 6 is for the android-platform lens to check. No minimum browser versions are given. The GPU delegate uses WebGL/WebGPU, the CPU delegate uses WebAssembly, and CPU is the default.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/setup_web
- Quote:

  > Modern browser with WebAssembly support (Chrome, Edge, Safari, or Firefox; WebGPU-enabled browser recommended for large generative, retrieval, and decision models)

- Note: Same page: 'delegate Enables hardware acceleration through WebGL/WebGPU ( GPU ) or WebAssembly ( CPU ). Default value: CPU'. No page date shown.

### VIS-12

**WASM SIMD requirement** · gap-question · status `unanswered` · impact `plan-detail` · plan pp. 14 · affects: Track C, Risks (bundled-engine performance)

- Plan: Gap a: is WebAssembly SIMD required?
- Finding: Unanswered. No MediaPipe page I fetched says whether WebAssembly SIMD is required. Indirect evidence only: tasks-vision 1.3.0 ships a single WASM build (plus an ES-module copy) with no 'nosimd' variant, and the current source that picks the WASM file has no SIMD fallback. That suggests a browser without WASM SIMD may not be supported, but no source states it. Test it in the device's engine.
- Source (none): (none)
- Quote:

  > (none)

- Note: Evidence: the jsDelivr listing (https://data.jsdelivr.com/v1/packages/npm/@mediapipe/tasks-vision@1.3.0) shows only vision_wasm_internal.wasm and vision_wasm_module_internal.wasm. https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/core/fileset_resolver.ts.template has 'const suffix = `wasm${moduleSuffix}_internal`;' and no SIMD check.

### VIS-13

**WebGL2 for the GPU delegate** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Track C, Hardware table (GPU row), Risks

- Plan: Gap a: is WebGL2 required for the GPU delegate?
- Finding: WebGL2 is not a hard requirement in the source code. MediaPipe's web graphics code tries WebGL 2 first, and if that fails it logs a warning and falls back to WebGL 1. The docs say only that the GPU delegate uses WebGL/WebGPU. Whether every task's GPU inference works on WebGL 1 is not stated, so test it in the device's engine. CPU (WASM) is the documented default.
- Source (1-primary): https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/gpu/gl_context_webgl.cc
- Quote:

  > ABSL_LOG(WARNING) << "Creating a context with WebGL 2 failed: " << status; ... ABSL_LOG(WARNING) << "Fall back on WebGL 1.";

- Note: Also https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/web/graph_runner/graph_runner.ts accepts a canvas through getContext('webgl2') || getContext('webgl'). platform_utils.ts: 'Starting with version 17, Safari supports OffscreenCanvas with WebGL2 contexts.' Repo last pushed 2026-12-07.

### VIS-14

**Pose landmarker model variants** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Track C, Hardware table (GPU row), Phase 4 (fps gate)

- Plan: Gap a: pose landmarker model variants (lite/full/heavy).
- Finding: There are three bundles: pose_landmarker_lite.task, pose_landmarker_full.task and pose_landmarker_heavy.task. All use a 224x224x3 detector input and a 256x256x3 landmarker input in float16, and output 33 3D landmarks plus an optional segmentation mask. The page has no speed figures for any of them, so the plan's 'prefer the lite models' rests only on the names until it is measured on the 410E.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker
- Quote:

  > This bundle uses a convolutional neural network similar to MobileNetV2 and is optimized for on-device, real-time fitness applications.

- Note: Input shapes and float16 come from the page's model table as read by WebFetch ('Pose detector: 224 x 224 x 3 Pose landmarker: 256 x 256 x 3'). The Hugging Face card confirms [1, 224, 224, 3] / [1, 256, 256, 3] and gives the lite size as 5.78 MB. No page date shown.

### VIS-15

**Segmentation models** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track C, The Closet try-on (Tier 1), Phase 4 (fps gate)

- Plan: Gap a: the segmentation models.
- Finding: Image Segmenter models: SelfieSegmenter square (256x256, fp16), SelfieSegmenter landscape (144x256, fp16), HairSegmenter (512x512, fp32), SelfieMulticlass (256x256, fp32; classes are background, hair, body-skin, face-skin, clothes and accessories) and DeepLab-V3 (257x257, fp32). Pose Landmarker can also output a mask per person. Speed figures exist only for a Pixel 6 phone (for example SelfieMulticlass: 217.76 ms on CPU, 71.24 ms on GPU), so they say nothing about the 410E. The multiclass model's 'clothes' class is the one that matters for overlaying garments.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter
- Quote:

  > 0 background 1 hair 2 body-skin 3 face-skin 4 clothes 5 others (accessories) ... The latency result is the average latency on Pixel 6 using CPU / GPU. ... SelfieMulticlass (256 x 256) Pixel 6 217.76ms 71.24ms

- Note: The page's code examples use deeplab_v3.tflite with delegate GPU. No page date shown.

### VIS-16

**tasks-vision library license** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track C, packages/vision, CLAUDE.md (dependency reasons)

- Plan: Gap a: license of the library.
- Finding: @mediapipe/tasks-vision 1.3.0 is licensed Apache-2.0, the same as the google-ai-edge/mediapipe repo. The package ships a NOTICE file of third-party notices (about 1.36 MB) that has to ship with the bundle.
- Source (1-primary): https://registry.npmjs.org/@mediapipe/tasks-vision/1.3.0
- Quote:

  > "license":"Apache-2.0"

- Note: GitHub API reports google-ai-edge/mediapipe as Apache-2.0, last pushed 2026-12-07. The jsDelivr listing shows /NOTICE at 1,363,782 bytes.

### VIS-17

**Model licenses (model cards)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track C, Sources

- Plan: Gap a: licenses of the models (model cards).
- Finding: Google's MediaPipe pages link Hugging Face repos as the model cards. Those repos declare apache-2.0 for all three pose bundles (lite, full, heavy) and all five segmenters (Selfie square, Selfie landscape, Selfie multiclass, Hair, DeepLab-V3). The repos also hold model-card PDFs, which I did not read. The MediaPipe guide pages themselves state no model license.
- Source (1-primary): https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite
- Quote:

  > license: apache-2.0

- Note: Hugging Face API metadata shows license apache-2.0 for all eight repos; created 2026-11-18, last modified 2026-11-19. Model-card PDFs present: 'Model Card BlazePose GHUM 3D.pdf', 'Model Card MediaPipe Selfie Segmentation.pdf', 'Model Card Multiclass Segmentation.pdf', 'Model Card - Hair Segmentation.pdf'.

### VIS-18

**Drape: license, function, stack, activity** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 25 · affects: Sources, The Closet try-on (Tier 1 tooling), Track C, CLAUDE.md (no vendoring)

- Plan: Gap b: Drape license, what it does, stack, last push date.
- Finding: License: proprietary, all rights reserved. It says 'NO LICENSE IS GRANTED' and forbids using the work in any other application, commercial or not. GitHub shows NOASSERTION and package.json says UNLICENSED. What it does: a phone app where you type in or photo-estimate your body measurements and preview how a garment fits on a 3D mannequin. It also has a drag-and-scale AR overlay and an optional photoreal preview that calls an endpoint you supply; code comments suggest a Replicate IDM-VTON/OOTDiffusion deployment or a Hugging Face endpoint, reached through @gradio/client. Stack: Expo SDK 54, React Native 0.81.5, React 19.1, Three.js/expo-three, TensorFlow.js MoveNet, Zustand. Created 2026-07-03, last push 2026-09-14, 1 star. At most it is something to read for ideas; none of its code can be reused.
- Source (1-primary): https://github.com/Eren-Ozcan/drape/blob/master/LICENSE
- Quote:

  > NO LICENSE IS GRANTED. ... use the Work, in whole or in part, in any other product, game, application, or service, whether commercial or non-commercial;

- Note: THIRD-PARTY-NOTICES.md says the Expo template's MIT text 'sat in the repository's root `LICENSE` file, where it incorrectly appeared to be the license of this project as a whole.' The repo also contains CLAUDE.md, AGENTS.md and .claude/settings.json, which were not opened.

- **Verifier:** not upheld (high confidence). Mostly confirmed. License: proprietary ('NO LICENSE IS GRANTED'; no use in any other application, commercial or not). GitHub shows NOASSERTION and package.json says UNLICENSED. Stack: Expo ^54.0.35, React Native 0.81.5, React 19.1.0, three/expo-three, TensorFlow.js MoveNet, Zustand. Created 2026-07-03, last push 2026-09-14, 1 star. None of the code can be reused. One detail is wrong: the photoreal preview has two providers, and the default is not an endpoint you supply. By default (src/store/useSettingsStore.ts: aiProvider: 'hf-space') it sends the person and garment photos through @gradio/client to the public 'yisol/IDM-VTON' Hugging Face Space, a community demo on a shared free GPU quota. The other provider, 'custom', sends a JSON POST with fetch() to an endpoint you supply; code comments suggest a Replicate deployment of IDM-VTON/OOTDiffusion or a Hugging Face Inference Endpoint. The AR overlay also turns with phone tilt (3-DoF, expo-sensors), on top of drag and scale.
  Source: https://github.com/Eren-Ozcan/drape/blob/master/src/lib/aiTryOn.ts

  > The free path: yisol/IDM-VTON, a public Hugging Face Space running on shared ZeroGPU quota (a few minutes/day, unauthenticated or free-account). There's no dedicated API — this calls the same Gradio function the Space's own web UI calls

### VIS-19

**Meta-Closet: license, function, stack, activity** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 25 · affects: Sources, The Closet try-on (Tier 2), Track C

- Plan: Gap b: Meta-Closet license, what it does, stack, last push date.
- Finding: License: MIT (both the root LICENSE and models/LICENSE). What the code does: a Flask backend with one /upload route that stores images in a local MongoDB (GridFS); a React+Vite page that posts to localhost:5000; a Chrome extension manifest whose popup points at a .jsx source file; preprocessing that calls an OpenPose program, plus rembg and a U2Net cloth extractor; and VITON-HD's offline inference code in models/, with weights hosted on Google Drive. The files I checked have no live-camera or real-time AR code, even though the README claims 'Real-Time Virtual Try-On'. Stack: Python (Flask, PyTorch) and React/Vite. Created 2025-02-20, last push 2025-02-23, so a few days of work. The models/ code copies VITON-HD, whose own license is CC BY-NC 4.0 (VIS-20), so the repo's MIT label does not make that code or the weights usable commercially.
- Source (1-primary): https://github.com/Yuvan-1166/Meta-Closet/blob/main/Backend/routes.py
- Quote:

  > Endpoint to handle image uploads. The image is saved in MongoDB using GridFS.

- Note: Frontend/screens/src/ImageUpload.jsx: "fetch('http://localhost:5000/api/upload'". Preprocessing/keypoints.py: 'os.path.join(openpose_path, "build/examples/openpose/openpose.bin")'. manifest.json: '"default_popup": "Frontend/screens/src/ClothAnimation.jsx"'. I read selected files, not the whole repo.

### VIS-20

**VITON-HD license (code, model, dataset)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: The Closet try-on (Tier 2), Sources, Track C

- Plan: Gap b: VITON-HD's own license terms for code, model and dataset.
- Finding: VITON-HD's official repo puts all of its material (code, pre-trained models and dataset) under CC BY-NC 4.0: non-commercial use only, with credit (cite the paper) and any changes noted. The dataset was collected for research only. It turns a person photo and a clothing photo into a 1024x768 try-on image, offline. A commercial or 'order' flow built on VITON-HD weights would break the license; a personal, non-commercial build is allowed.
- Source (1-primary): https://github.com/shadow2496/VITON-HD/blob/main/README.md
- Quote:

  > All material is made available under [Creative Commons BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). You can **use, redistribute, and adapt** the material for **non-commercial purposes**, as long as you give appropriate credit by **citing our paper** and **indicate any changes** that you've made. ... We collected a 1024×768 virtual try-on dataset for **research purposes only**.

- Note: Repo last push 2025-04-27; README notice: '2025-04-27: The link to the dataset has been updated.' GitHub license field is NOASSERTION. Paper (not fetched): https://arxiv.org/abs/2103.16874.

### VIS-21

**Decart tryon-examples: API, realtime vs single image, SDK** · gap-question · status `answered` · impact `plan-detail` · plan pp. 15, 25 · affects: The Closet try-on (Tier 2), Phone remote, services/tryon, Track C

- Plan: Gap c: what the tryon-examples repo shows (API, realtime vs single image, SDK).
- Finding: The repo (MIT, created 2026-02-24, last push 2026-10-06) has eight Next.js examples of Decart's realtime try-on, all built on the @decartai/sdk package. The flow: a server route creates a short-lived client token (client.tokens.create()); the browser opens the camera with getUserMedia and calls client.realtime.connect(stream, { model: models.realtime('lucy-vton-latest'), onRemoteStream }); then setImage(garmentBlob, { prompt, enhance }) swaps garments without reconnecting. Everything is realtime video; there is no single-image call. One example, 'Digital Mirror', has the same shape as this project: a portrait display, a phone controller paired by QR code, a crop from 1280x720 to 720x1280, and a Decart connection only while a phone is active ('no credits used while idle'). The SDK also reports connection quality, which matters on the Mirror's Wi-Fi.
- Source (1-primary): https://github.com/DecartAI/tryon-examples/blob/main/README.md
- Quote:

  > Eight production-ready Next.js examples that show how to integrate Decart's realtime virtual try-on. ... Two-device - display + phone controller via QR code, portrait cropping for vertical screens

- Note: SDK @decartai/sdk latest is 0.2.14, published 2026-10-25, MIT (npm registry). The docs disagree with the repo on token lifetime: the README says 'Client tokens have a 10-minute TTL', while current docs (https://docs.platform.decart.ai/models/realtime/virtual-try-on.md) say 'Client tokens expire 60 seconds after minting by default.' Per WebFetch, the docs list JavaScript, Python, Android and Swift SDKs.

### VIS-22

**Decart pricing** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 15 · affects: The Closet try-on (Tier 2), services/tryon, Track C

- Plan: Gap c: Decart's published pricing.
- Finding: Lucy VTON 3.6 (the latest) and 3.5 cost $0.02 per second in realtime, $0.04 per second in fast mode, and $0.04 per second as batch video. The general image-edit model lucy-image-2 costs $0.01 or $0.02 per image ($0.02 at 720p, per the page's worked example). $1 buys 100 credits, and new accounts get free credits. The API Terms let Decart change prices at any time without notice.
- Source (1-primary): https://docs.platform.decart.ai/getting-started/pricing.md
- Quote:

  > | **Lucy VTON 3.6** | `lucy-vton-3.6` | \$0.02/sec | \$0.04/sec | Virtual try-on (latest) | ... * One 720p image edit with `lucy-image-2`: `$0.02` ... New accounts receive free credits so you can test the API before paying.

- Note: Pricing page has no date. The platform model page (https://platform.decart.ai/models/lucy-vton), per WebFetch: realtime 720p '2 Credits' per 1s, fast mode '4 Credits', batch 720p '4 Credits'. API Terms 5.5: 'Decart.ai may update Credit pricing, consumption rates, or Credit packages at any time, with or without notice.'

### VIS-23

**Decart data retention and privacy terms** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 15 · affects: The Closet try-on (Tier 2), Engineering principles (Local-first), Using the on-device hardware (privacy pattern), Risks, services/tryon

- Plan: Gap c: Decart's data-retention and privacy terms.
- Finding: Decart's API Terms give Decart a permanent, irrevocable license to whatever you send and get back, explicitly including training its AI models on it, and they say inputs and outputs are not confidential. Developers must not send personal or sensitive data unless they accept the risk of disclosure, and must have consent from anyone whose likeness they send. The Privacy Policy keeps personal data until Decart deletes it or receives a valid deletion request; no fixed retention period is given. Under these terms, a shopper's camera frames or video sent for Tier 2 become Decart training data. The plan's 'privacy tradeoff' and opt-in wording does not cover this, so either the opt-in consent text or the choice of Tier 2 provider has to change.
- Source (1-primary): https://docs.platform.decart.ai/resources/api-terms.md
- Quote:

  > You acknowledge the foregoing means Decart.ai may use Inputs and Outputs to train and improve our artificial intelligence models, algorithms, and related technology, products, and services and may reuse and generate the Input and Output as part of its training data in its sole discretion. ... Developer acknowledges and agrees that Input and Output are not considered confidential information.

- Note: API Terms dated 'Last Updated: July 26, 2026'. Privacy Policy (https://docs.platform.decart.ai/resources/privacy-policy.md), dated 'Last Updated: August 20, 2026': 'Your Personal Data will be stored until we delete the record and we proactively delete it or you send a valid deletion request'. Terms 4.3: 'if you upload a photograph, image, video, or likeness of any person to the Services, you represent and warrant that you have obtained any and all required permissions or consent'. Terms 6.4: Decart's license to Input and Output 'shall survive termination'.

- **Verifier:** not upheld (high confidence). The quoted API Terms text is accurate (last updated July 26, 2026). Decart gets a perpetual, irrevocable, sublicensable license to Inputs and Outputs, which 'means Decart.ai may use Inputs and Outputs to train'. Inputs and Outputs are 'not considered confidential'. Personal or sensitive data may be sent only if the developer accepts the risk of disclosure, and consent is required for any person's likeness. The Privacy Policy (Aug 20, 2026) keeps data 'until we delete the record ... or you send a valid deletion request', with no fixed period. Three things need amending. (1) The terms allow training use ('may use ... in its sole discretion'). They do not say every frame becomes training data. (2) The finding leaves out the Data Processing Agreement (DPA, May 28, 2026). It is part of the Agreement and takes effect at first API use. API Terms §8.1 says personal data in Input 'will be processed subject to the DPA', with Decart as 'processor'. DPA §3.1 limits processing of Inputs and Outputs that contain personal data to 'solely for the purpose of providing the Services, in accordance with the Instructions'. DPA §10.2 deletes that data on written request after termination, again with no fixed period. However, API Terms §15.1 ranks the API Terms above the DPA when they conflict. So whether frames containing a person can be used for training is legally unclear, not settled either way. (3) The API Terms allow use 'only for business and professional purposes and not for personal, household or other consumer use'. Read literally, that may exclude a personal home-mirror project from Decart's API entirely. At minimum, the opt-in text must say that frames may be kept and used for training. Point (3) is a separate reason to reconsider the Tier 2 provider.
  Source: https://docs.platform.decart.ai/resources/api-terms.md

  > You may access and use the API and the Services only for business and professional purposes and not for personal, household or other consumer use. ... **8.1** Privacy. If the Input includes personal data, it will be processed subject to the DPA, Decart.ai shall collect, process and use such personal data as the "processor" or "service provider" as applicable. ... In the event of any conflict or inconsistency between the components of the Agreement, the following order of precedence will apply (in descending order): (a) any Order Form (solely with respect to commercial terms); (b) these API Terms; (c) the DPA;

### VIS-24

**Coral USB Accelerator: support status in 2026** · gap-question · status `answered` · impact `plan-changing` · plan pp. 15 · affects: Add-on compute, Track C, Risks

- Plan: Gap d: is the Google Coral USB Accelerator still supported in 2026?
- Finding: No longer maintained. The Edge TPU runtime repo, google-coral/libedgetpu, is archived; its last push was 2024-08-11 and its last release ('Grouper') was 2021-07-26. The pycoral, tflite and edgetpu repos are archived too. coral.ai/products/accelerator now redirects to developers.google.com/coral, whose products page lists only Coralboard SL/SR built on the new 'Coral NPU' and never mentions the Edge TPU or the USB Accelerator. The old Android get-started page returns 404.
- Source (1-primary): https://api.github.com/repos/google-coral/libedgetpu
- Quote:

  > archived: true; pushed_at: 2024-08-11T10:05:04Z (GitHub API fields)

- Note: Releases via gh api: 'release-grouper' published 2021-07-26. libedgetpu README: 'Current version of tensorflow supported is `2.16.1`.' Products page (https://developers.google.com/coral/products): 'Coralboard features an integrated Coral NPU for fast, efficient on-device AI acceleration'.

- **Verifier:** upheld (high confidence).
  Source: https://api.github.com/repos/google-coral/libedgetpu

  > archived: true; pushed_at: 2024-08-11T10:05:04Z; latest release name 'Grouper', tag release-grouper, published_at: 2021-07-26T21:37:43Z (GitHub API fields for google-coral/libedgetpu)

### VIS-25

**Coral USB Accelerator: still sold in 2026** · gap-question · status `unanswered` · impact `plan-detail` · plan pp. 15 · affects: Add-on compute

- Plan: Gap d: is the Google Coral USB Accelerator still sold in 2026?
- Finding: Unanswered. No 2026 primary source says whether the USB Accelerator is still sold. Google's current Coral products page leaves it out. The old product page on the archived appspot mirror (© 2020) still shows $59.99 (was $74.99), a list of retailers and a chip-shortage stock notice, so it says nothing about availability in 2026.
- Source (none): (none)
- Quote:

  > (none)

- Note: Old page https://gweb-coral-full.uc.r.appspot.com/products/accelerator/: 'Due to industry-wide chip shortages, some Coral products are out of stock and facing manufacturing delays.' Retailer stock was not checked.

### VIS-26

**Edge TPU runtime: Android and Linux-on-ARM hosts** · gap-question · status `answered` · impact `plan-changing` · plan pp. 15 · affects: Add-on compute, Track C, Risks

- Plan: Gap d: does the Edge TPU runtime support Android, or Linux on ARM hosts?
- Finding: Linux on ARM: yes. Supported hosts are Debian 10-based Linux on x86-64, Armv7 (32-bit) or Armv8 (64-bit), including Raspberry Pi, plus macOS 10.15/11 and Windows 10, with Python 3.6-3.9. Android: not listed. The libedgetpu README documents only Linux, macOS and Windows builds plus ARM cross-compiles on Linux, and the repo has no Android files. There is no documented way to drive a Coral from the Mirror's Android 6.0.1, so plugging one into the Mirror is off the table unless proven otherwise. The documented route is a Linux host on the LAN.
- Source (1-primary): https://gweb-coral-full.uc.r.appspot.com/docs/accelerator/get-started/
- Quote:

  > Linux Debian 10, or a derivative thereof (such as Ubuntu 18.04), and a system architecture of either x86-64, Armv7 (32-bit), or Armv8 (64-bit) (includes support for Raspberry Pi 3 Model B+, Raspberry Pi 4, and Raspberry Pi Zero 2) macOS 10.15 (Catalina) or 11 (Big Sur), with either MacPorts or Homebrew installed Windows 10 One available USB port (for the best performance, use a USB 3.0 port) Python 3.6 - 3.9

- Note: Page shows only 'Copyright 2020'. libedgetpu README (https://github.com/google-coral/libedgetpu): 'Cross-compile for ARMv7-A (32 bit), and ARMv8-A (64 bit) on Linux'. https://coral.ai/docs/android/get-started/ redirects to an appspot URL that returns 404.

- **Verifier:** upheld (high confidence).
  Source: https://gweb-coral-full.uc.r.appspot.com/docs/accelerator/get-started/

  > Linux Debian 10, or a derivative thereof (such as Ubuntu 18.04), and a system architecture of either x86-64, Armv7 (32-bit), or Armv8 (64-bit) (includes support for Raspberry Pi 3 Model B+, Raspberry Pi 4, and Raspberry Pi Zero 2) macOS 10.15 (Catalina) or 11 (Big Sur), with either MacPorts or Homebrew installed Windows 10 One available USB port (for the best performance, use a USB 3.0 port) Python 3.6 - 3.9

### VIS-27

**Coral USB Accelerator power requirements** · gap-question · status `answered` · impact `plan-detail` · plan pp. 15 · affects: Add-on compute, Risks

- Plan: Gap d: Coral USB Accelerator USB power requirements.
- Finding: It draws 5 V from USB. The host must supply at least 500 mA at 5 V, and at maximum clock speed it can peak at 900 mA. The interface is USB 3.0 (USB 3.1 Gen 1, 5 Gbps); it also works on USB 2.0, more slowly. Recommended maximum room temperature is 35 °C at the reduced clock and 25 °C at the maximum clock, and the datasheet warns it can get hot enough to burn. Whether the Mirror's USB port can deliver 500-900 mA is a question for the device lens.
- Source (1-primary): https://gweb-coral-full.uc.r.appspot.com/static/files/Coral-USB-Accelerator-datasheet.pdf
- Quote:

  > The device should be connected to a host computer with a USB cable that provides at least 500 mA at 5 V. Please note that when the device runs at maximum speed, it can draw a peak current of 900 mA.

- Note: Datasheet v1.4 (August 2020). Table 3: Reduced '35 °C', Maximum '25 °C'. USB 2.0 note from the old product page: 'Compatible with USB 2.0 but inferencing speed is slower.'

### Not found (vision)

- A primary Qualcomm source saying Qualcomm is shipping an AI mirror with modular third-party agents (looked: qualcomm.com site search ('smart mirror' IMC 2026), a general web search, and Qualcomm's 9 Mar 2026 Dragonwing blog post (which describes a demo only))
- A stated WebAssembly SIMD requirement for @mediapipe/tasks-vision (looked: MediaPipe setup_web guide, pose_landmarker web_js guide, fileset_resolver.ts.template source, jsDelivr file listing for 1.3.0)
- Minimum browser versions for MediaPipe Tasks on the web (looked: MediaPipe setup_web guide and pose_landmarker web_js guide)
- Speed benchmarks for the pose_landmarker lite/full/heavy models, and any figures for Snapdragon 410E / Adreno 306 (looked: MediaPipe pose_landmarker guide (no benchmark table) and image_segmenter guide (Pixel 6 only))
- A Decart single-image (non-video) virtual try-on endpoint (looked: Decart VTON docs, the docs llms.txt index, platform.decart.ai/models/lucy-vton, tryon-examples README)
- A fixed retention period for data sent to the Decart API (looked: Decart API Terms (26 Jul 2026) and Privacy Policy (20 Aug 2026))
- A 2026 primary statement that the Coral USB Accelerator is still sold (looked: developers.google.com/coral, developers.google.com/coral/products, the old gweb-coral-full product page (© 2020))
- How to turn off MediaPipe Tasks metrics on the web (looked: MediaPipe Tasks Privacy Notice (Last modified June 5, 2026) and the tasks overview page)
- Contents of the MediaPipe model-card PDFs (intended use, limitations) (looked: Only the Hugging Face repo file lists and license metadata; the PDFs were not read)

## Data services (`backend`)

13 findings; 39 tool calls.


### BAK-01

**NWS API as the authoritative US government weather feed** · pdf-claim · status `confirmed` · impact `none` · plan pp. 14 (also Sources, 25) · affects: Home view and preloaded apps, Sources, Track D

- Plan: "For weather, use the US National Weather Service API (api.weather.gov), the authoritative government feed, behind our weather-proxy service so we cache and normalize it." Sources: "National Weather Service API - authoritative US weather feed."
- Finding: Confirmed. NWS documents api.weather.gov as its own API, which gives access to NWS forecasts, alerts and observations as a public service of the US Government. The NWS About page calls NWS information "the authoritative information needed by Americans". One caveat, for observations (current conditions) only: most observation stations are not NWS-maintained (ASOS stations are the exception), data quality varies by provider, and observations can lag up to 20 minutes behind the upstream MADIS QC step. Forecasts and alerts are NWS products.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > The National Weather Service (NWS) API allows developers access to critical forecasts, alerts, and observations, along with other weather data. ... As a public service of the United States Government, we do not charge any fees for the usage of this service

- Note: Docs page stamp: 'Updated 3/24/2026'; latest changelog entry '17 Mar 2026'. Second primary source, https://www.weather.gov/about/ : "NWS offices in communities across the United States and its territories, supported by regional and national centers, provide the authoritative information needed by Americans". The cited root https://api.weather.gov/ shows only "An official website of the United States government" (no API description). Observation caveat, same docs page: "Data quality can vary by provider. Most stations are not maintained by the NWS, except the ASOS stations." and "Observations may be delayed up to 20 minutes from MADIS, the upstream source, due to QC processing."

### BAK-02

**Apple Weather's data sources versus NWS** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 14 · affects: Home view and preloaded apps, Sources

- Plan: "Note Apple's own weather does not run on NWS, so we are using the national source directly rather than imitating Apple's data pipe." (no source cited)
- Finding: Contradicted by Apple's own pages. Apple's support page for the Weather app lists "National Weather Service/National Oceanic and Atmospheric Administration (NOAA)" among its data sources. It also says US severe-weather information comes from national weather services, and that US next-hour precipitation uses data from national weather services. Apple's WeatherKit Data Sources page lists NWS/NOAA under Weather Models, Weather Station Data and Radar, and NWS under Severe Weather Alerts. Apple does say its 10-day forecast is 'provided by Apple Weather'. So the accurate statement is that Apple makes its own forecast with NWS/NOAA among several inputs, not that it does not run on NWS. The decision to call NWS directly is unaffected, but the sentence and its 'rather than imitating Apple's data pipe' rationale are false and should be corrected or removed.
- Source (1-primary): https://support.apple.com/en-us/105038
- Quote:

  > Severe weather information is available from national weather services for Australia, Brazil, Canada, Hong Kong, India, Japan, Mexico, New Zealand, Thailand, the United States, and most countries and regions in Europe. ... Data sources ... National Weather Service/National Oceanic and Atmospheric Administration (NOAA)

- Note: Apple support page 'Feature availability and data sources in the Weather app', Published Date: June 05, 2026. The search-listed URL https://support.apple.com/en-us/102594 redirects to /en-us/105038. Same page: "Unless otherwise specified, the 10-day forecast data is provided by Apple Weather." and "Next-hour precipitation forecasts and precipitation notifications are available for Australia, Ireland, Japan, the United Kingdom, and the United States. The information is provided by Apple using data from national weather services." Second primary source, https://developer.apple.com/weatherkit/data-source-attribution/ ('WeatherKit - Data Sources', undated, copyright 2026) lists "Weather Models", "Weather Station Data" and "Radar", each with "National Weather Service/National Oceanic and Atmospheric Administration (NOAA)", and "Severe Weather Alerts" with "National Weather Service". This is plan-changing only because it contradicts plan text: the NWS choice itself stands.

- **Verifier:** upheld (high confidence).
  Source: https://support.apple.com/en-us/105038

  > Apple Support 105038 (Published Date: June 05, 2026): "Unless otherwise specified, the 10-day forecast data is provided by Apple Weather." ... "Severe weather information is available from national weather services for Australia, Brazil, Canada, Hong Kong, India, Japan, Mexico, New Zealand, Thailand, the United States, and most countries and regions in Europe." ... "Next-hour precipitation forecasts and precipitation notifications are available for Australia, Ireland, Japan, the United Kingdom, and the United States. The information is provided by Apple using data from national weather services." ... "Data sources ... National Weather Service/National Oceanic and Atmospheric Administration (NOAA)". Also https://developer.apple.com/weatherkit/data-source-attribution/ (the same page is served at weatherkit.apple.com/legal-attribution.html): "Weather Models: National Weather Service/National Oceanic and Atmospheric Administration (NOAA) ... Weather Station Data: National Weather Service/National Oceanic and Atmospheric Administration (NOAA) ... Radar: National Weather Service/National Oceanic and Atmospheric Administration (NOAA) ... Severe Weather Alerts: National Weather Service". The plan PDF (p. ~19, Preloaded apps) says word for word: "Note Apple's own weather does not run on NWS, so we are using the national source directly rather than imitating Apple's data pipe."

### BAK-03

**NWS API usage: User-Agent header** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Repository scaffold, Phase 3

- Plan: Gap (a). The plan puts NWS behind services/weather-proxy ("caches + normalizes NWS") but states no NWS usage rules. This finding covers the User-Agent requirement.
- Finding: Every request must carry a User-Agent header that identifies the application. Any string is accepted; NWS recommends a unique one and suggests contact details (website or email) so it can reach you after a security event. The OpenAPI spec says the rule exists because of abusive scripts, and that no limits are tied to the User-Agent string. The weather-proxy must therefore set a User-Agent on all upstream calls.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > A User Agent is required to identify your application. This string can be anything, and the more unique to your application the less likely it will be affected by a security event. If you include contact information (website or email), we can contact you if your string is associated to a security event. This will be replaced with an API key in the future.

- Note: Docs example: "User-Agent: (myweatherapp.com, contact@myweatherapp.com)". The spec at https://api.weather.gov/openapi.json (securitySchemes.userAgent) says: "We require that all consumers of the API include a User-Agent header in requests. This is due to a high number of scripts exhibiting abusive behavior (intentional or unintentional). We recommend setting the value to something that identifies your application and includes a contact email." and "The API remains open and free to use and there are no limits imposed based on the User-Agent string." Docs page updated 3/24/2026.

### BAK-04

**NWS API usage: authentication / API key** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Engineering principles, Risks

- Plan: Gap (a), authentication: none, or an API key? The plan names no key or credential for NWS.
- Finding: No account or key is required today; the User-Agent header is the only identifier. NWS says this will be replaced with an API key in the future. The live OpenAPI spec already declares a second scheme, an 'API-Key' request header that NWS is 'testing' on 'certain endpoints', citing 'a large change in the weather.gov site'. The spec lists the User-Agent and API-Key schemes as alternatives at the top level, and no endpoint overrides that. If a key becomes mandatory, it touches the plan's 'No secrets in the repo' principle: the proxy would need the key supplied from outside version control.
- Source (1-primary): https://api.weather.gov/openapi.json
- Quote:

  > We are testing including a more traditional API Key system on certain endpoints. This is due to a large change in the weather.gov site. The API remains open and free to use and there are no limits imposed based on the X-Api-Key string.

- Note: Spec fetched 2026-12-07: "openapi": "3.1.2", info.version "3.12.2". Top-level security is [{userAgent}, {apiKeyAuth}], with no per-path security across 69 paths. The spec is inconsistent: the scheme's header name is "API-Key", but its description says "X-Api-Key". The docs page (Updated 3/24/2026) also says: "This will be replaced with an API key in the future." No date for a mandatory key was found.

### BAK-05

**NWS API usage: rate limits** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Repository scaffold

- Plan: Gap (a), rate limits. The plan's weather-proxy calls NWS on the device's behalf.
- Finding: NWS does not publish the number. It says the limit is generous for typical use; a request over the limit returns an error and can be retried once the limit clears, typically within 5 seconds. NWS specifically says proxies are more likely than direct clients to hit the limit. That is the plan's architecture, so the weather-proxy needs its cache and a retry-after-error path.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > The rate limit is not public information, but allows a generous amount for typical use. If the rate limit is execeed a request will return with an error, and may be retried after the limit clears (typically within 5 seconds). Proxies are more likely to reach the limit, whereas requests directly from clients are not likely.

- Note: 'execeed' is the source's own spelling. Same paragraph: "there are reasonable rate limits in place to prevent abuse and help ensure that everyone has access." Docs page updated 3/24/2026.

### BAK-06

**NWS API usage: caching guidance** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Repository scaffold, Phase 3

- Plan: Gap (a), caching. The plan says the weather-proxy 'caches + normalizes NWS' but gives no cache rules.
- Finding: NWS designed the API to be cache-friendly, with content expiring on the information's life cycle. A location's point-to-grid mapping (office, gridX, gridY) may be cached, but it can change, so the proxy must re-query /points periodically rather than store grid coordinates permanently. Live responses fetched on 2026-12-07 carried these headers: /points 'cache-control: public, max-age=67286, s-maxage=86400'; the 12h forecast 'cache-control: public, max-age=3600, s-maxage=3600', plus last-modified and expires. The NWS site guidelines say not to poll a location more often than its data updates. The proxy can follow the upstream Cache-Control instead of inventing TTLs.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > Applications may cache the grid for a location to improve latency and reduce the additional lookup request; however, it is important to note that while it generally does not occur often, the gridX and gridY values (and even the office) for a given coordinate may occasionally change. For this reason, it is necessary to check back to the /points endpoint periodically for the latest office/grid mapping.

- Note: Same page: "The API was designed with a cache-friendly approach that expires content based upon the information life cycle." From https://www.weather.gov/disclaimer : "if the forecast data is updated no more than once an hour; you should not request data for the same location more than once an hour." Live observation: the docs' points example 39.7456,-97.0892 returned gridpoints TOP/32,81, while the docs' separate gridpoint example is TOP/31,80. The docs do not pair the two examples, but grid values should come from a live /points call. The header values are observed at one moment and are not documented guarantees. The docs changelog note that gridpoints omit Last-Modified sits inside an HTML comment (hidden, and stale), so it is not cited.

### BAK-07

**NWS API usage: terms of use / data license** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Home view and preloaded apps, Repository scaffold

- Plan: Gap (a), terms of use / data license. The plan's weather-proxy 'normalizes' NWS data for display on the mirror.
- Finding: NWS says API data is open, free for any purpose, with no fees. NWS web information is public domain unless noted otherwise, and may be used for any lawful purpose with three limits: do not claim it as your own, do not imply NOAA/NWS endorsement or affiliation, and do not modify it and then present it as official government material. The NWS name and visual identifier are trademark-protected and need permission, except to identify unaltered NWS content. For the plan: the weather app should not present normalized output as official NWS material, and should not use the NWS logo without permission.
- Source (1-primary): https://www.weather.gov/disclaimer
- Quote:

  > The information on National Weather Service (NWS) Web pages are in the public domain, unless specifically noted otherwise, and may be used without charge for any lawful purpose so long as you do not: 1) claim it is your own (e.g., by claiming copyright for NWS information -- see below), 2) use it in a manner that implies an endorsement or affiliation with NOAA/NWS, or 3) modify its content and then present it as official government material.

- Note: API docs page (https://www.weather.gov/documentation/services-web-api, updated 3/24/2026): "All of the information presented via the API is intended to be open data, free to use for any purpose." Disclaimer page: "Use of the NWS name ("National Weather Service") and/or visual identifier are protected under trademark law and may not be used without permission from the NWS." The disclaimer page showed no date in the fetched text.

### BAK-08

**NWS API usage: endpoint flow (points -> forecast / gridpoints)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 14 · affects: Track D, Phase 3, Repository scaffold

- Plan: Gap (a), endpoint flow. The plan names api.weather.gov but no endpoints.
- Finding: The flow is GET /points/{lat},{lon}, whose response properties give the forecast endpoints: forecast (12h periods, 7 days), forecastHourly (hourly, 7 days) and forecastGridData (raw grid data, 7 days). The forecast URL takes the form /gridpoints/{office}/{gridX},{gridY}/forecast. Coastal marine grid forecasts come only from forecastGridData. /points also returns observationStations; observations are then read from /stations/{stationId}. A live /points call on 2026-12-07 returned exactly forecast, forecastHourly, forecastGridData and observationStations, as application/geo+json. NWS's own machine spec is OpenAPI 3.1.2, which can drive client generation for the proxy.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > To obtain the grid forecast for a point location, use the /points endpoint to retrieve the current grid forecast endpoint by coordinates: https://api.weather.gov/points/{latitude},{longitude} ... This will provide the grid forecast endpoints for three format options in these properties: forecast - forecast for 12h periods over the next seven days forecastHourly - forecast for hourly periods over the next seven days forecastGridData - raw forecast data over the next seven days

- Note: Same page: "https://api.weather.gov/gridpoints/{office}/{gridX},{gridY}/forecast" and "Note: at this time coastal marine grid forecasts are only available from the forecastGridData property." Spec https://api.weather.gov/openapi.json: "openapi": "3.1.2", "version": "3.12.2". Docs page updated 3/24/2026.

### BAK-09

**NWS API coverage area** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14 · affects: Decisions table, Home view and preloaded apps, Phase 3, Track D, Risks

- Plan: Gap (b). The plan assumes NWS for weather but does not state the device's location.
- Finding: Not worldwide. NWS covers the United States, its territories, adjacent waters and ocean areas. Live checks on 2026-12-07: /points for a London coordinate returned HTTP 404 'Data Unavailable For Requested Point', while a San Juan, Puerto Rico coordinate returned a forecast URL (office SJU). The plan's weather choice therefore holds only if the mirror is inside NWS coverage. The plan should state the location assumption; the Decisions table lists none. Outside coverage, the weather data-source decision would have to change.
- Source (1-primary): https://www.weather.gov/about/
- Quote:

  > NWS provides weather, water, and seasonal forecasts and warnings for the United States, its territories, adjacent waters and ocean areas, for the protection of life and property and the enhancement of the national economy.

- Note: Live API response from https://api.weather.gov/points/51.5074,-0.1278 : "title": "Data Unavailable For Requested Point", "status": 404, "detail": "Unable to provide data for requested point 51.5074,-0.1278". https://api.weather.gov/points/18.4655,-66.1057 returned forecast "https://api.weather.gov/gridpoints/SJU/162,132/forecast". The spec's StateTerritoryCode enum (alerts) includes AS, GU, PR, VI, MP, PW, FM and MH alongside the states. Plan-changing only conditionally: if the unit is inside coverage, nothing changes beyond recording the assumption.

- **Verifier:** upheld (high confidence).
  Source: https://www.weather.gov/about/

  > "NWS provides weather, water, and seasonal forecasts and warnings for the United States, its territories, adjacent waters and ocean areas, for the protection of life and property and the enhancement of the national economy." Live checks of api.weather.gov/points on 2026-12-07: 51.5074,-0.1278 (London) returned HTTP 404 {"title": "Data Unavailable For Requested Point", "type": "https://api.weather.gov/problems/InvalidPoint"}. 18.4655,-66.1057 returned HTTP 200 with gridId SJU, forecast https://api.weather.gov/gridpoints/SJU/162,132/forecast, city San Juan, PR. Extra checks: Guam (GUM) and Honolulu (HFO) returned forecasts, while Vancouver and Toronto returned 404 "Data Unavailable For Requested Point". The plan PDF's 'Decisions and open questions' table has eight rows (app lineup, store, Apple device for AirPlay, target unit, Apple's interface on glass, how the UI runs, home view look, try-on realism) and none gives the device's location. The only hint is "For weather, use the US National Weather Service API (api.weather.gov)".

### BAK-10

**FastAPI current version** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 10 · affects: Languages and the lean stack, Phase 0, Track D, Engineering principles

- Plan: Gap (c). Backend services are 'Python (FastAPI)' with 'clean OpenAPI'; catalog/ is '(Python, FastAPI)'.
- Finding: The current FastAPI release is 0.165.2, published 2026-12-05. It is MIT licensed and the repo is active (not archived). It is still a 0.x version line with frequent releases: 0.165.0 on 2026-11-18, 0.165.1 on 2026-12-03, 0.165.2 on 2026-12-05. The plan's 'pinned toolchains' rule should pin an exact version.
- Source (1-primary): https://github.com/fastapi/fastapi/blob/master/fastapi/__init__.py
- Quote:

  > __version__ = "0.165.2"

- Note: gh releases API: tag 0.165.2 published_at 2026-12-05T12:53:02Z. PyPI JSON https://pypi.org/pypi/fastapi/json: version 0.165.2, license_expression MIT, uploaded 2026-12-05T12:53:14Z. Repo: default_branch master, pushed_at 2026-12-05.

### BAK-11

**FastAPI minimum Python version** · gap-question · status `answered` · impact `plan-detail` · plan pp. 7, 10 · affects: Languages and the lean stack, Phase 0, Track D

- Plan: Gap (c). The backend is Python (FastAPI); the plan pins toolchains but names no Python version.
- Finding: FastAPI requires Python 3.11 or newer, and its classifiers list 3.11 through 3.15. The services' pinned Python, and any service container base image, must be 3.11+.
- Source (1-primary): https://github.com/fastapi/fastapi/blob/master/pyproject.toml
- Quote:

  > requires-python = ">=3.11"

- Note: PyPI JSON for the 0.165.2 release (https://pypi.org/pypi/fastapi/json): requires_python ">=3.11". pyproject classifiers include "Programming Language :: Python :: 3.11" through "Programming Language :: Python :: 3.15". Fetched 2026-12-07.

### BAK-12

**OpenAPI version FastAPI emits** · gap-question · status `answered` · impact `plan-detail` · plan pp. 8, 10 (also CLAUDE.md bootstrap, 22) · affects: CLAUDE.md, Track D, Engineering principles, Phase 0

- Plan: Gap (c). 'Track D ships services behind OpenAPI specs that A and C consume'; CLAUDE.md: 'Services expose OpenAPI specs in services/<name>/openapi.yaml. Consume the spec, never the implementation.'
- Finding: FastAPI generates OpenAPI 3.1.0 by default; the version string can be changed only as an attribute, which its own docs call a hack. It serves the schema at the URL '/openapi.json' by default. The plan's contract convention is a services/<name>/openapi.yaml file, but FastAPI produces its schema from code and serves it at that URL. The plan should therefore say whether the YAML is written first (spec-first) or exported from the service, and TypeScript consumers must accept OpenAPI 3.1.0.
- Source (1-primary): https://github.com/fastapi/fastapi/blob/master/fastapi/applications.py
- Quote:

  > FastAPI will generate OpenAPI version 3.1.0, and will output that as the OpenAPI version. But some tools, even though they might be compatible with OpenAPI 3.1.0, might not recognize it as a valid.

- Note: Same file (master, fetched 2026-12-07; last push 2026-12-05): the openapi_version default is `] = "3.1.0"` (line 947). The openapi_url docstring reads "The URL where the OpenAPI schema will be served from.", with default `] = "/openapi.json",` (line 246). The spec-first versus export point is an inference from these defaults plus the plan's openapi.yaml rule; no FastAPI page was found that states YAML output.

### BAK-13

**Docker Desktop license for personal use** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: End-to-end run and deploy flow, Phase 0, Track D

- Plan: Gap (d). 'Services run locally via Docker.' (develop step on the Mac)
- Finding: Docker's license docs say Docker Desktop is free for personal use, for small businesses (fewer than 250 employees and under $10M revenue), for education and for non-commercial open source. A paid subscription is needed for professional use in larger organizations, for government entities, and for commercial use beyond those limits. The terms are not macOS-specific. The governing agreement (last updated August 26, 2026) is narrower in wording. It defines personal subscriptions as individual, non-institutional use: one developer acting in a personal, non-commercial capacity to develop open source software or free applications, excluding work for an employer. A personal, non-commercial project fits the free case. The plan does not state the repo's license or visibility, or whether it will ever be commercial.
- Source (1-primary): https://docs.docker.com/subscription-billing/desktop-license/
- Quote:

  > The Docker Subscription Service Agreement states: Docker Desktop is free for: Small businesses (fewer than 250 employees AND less than $10 million in annual revenue) Personal use Education Non-commercial open source projects

- Note: Fetched https://docs.docker.com/subscription/desktop-license/, which redirected to /subscription-billing/desktop-license/; page dateModified 2026-09-28. Same page: "Docker Desktop requires a paid subscription for: Professional use in larger organizations Government entities Commercial use beyond the free tier limits". Agreement https://www.docker.com/legal/docker-subscription-service-agreement/ ('Last updated on August 26, 2026'): "Subscriptions for "personal" Services ("Personal Service Subscriptions") are intended for individual, non-institutional use" and "Developer Use. Use is limited to a single, individual developer acting in a personal, non-commercial capacity to develop Open Source Software or free applications as further described under this Agreement." Also: "The use of Docker Desktop without a paid subscription for Services, is further restricted (i) to use for a non-commercial open source project and/or (ii) use in a commercial undertaking with fewer than 250 employees and less than US $10,000,000 (or equivalent local currency) in annual revenue."

### Not found (backend)

- The numeric NWS API rate limit (requests per second or minute) (looked: https://www.weather.gov/documentation/services-web-api (says 'The rate limit is not public information'); https://api.weather.gov/openapi.json)
- A date or Service Change Notice making an NWS API key mandatory, and the list of endpoints in the API-Key trial (looked: NWS API docs page (Updated 3/24/2026) and its changelog; https://api.weather.gov/openapi.json security schemes (no per-endpoint overrides); web search for NWS API key service change notices (no matching notice))
- Which model or provider Apple Weather uses for US 10-day forecasts specifically (looked: https://support.apple.com/en-us/105038 (10-day data 'provided by Apple Weather'; NWS/NOAA listed among sources); https://developer.apple.com/weatherkit/data-source-attribution/ (sources by category, not by region))
- A FastAPI statement on emitting the OpenAPI schema as a YAML file (looked: fastapi/applications.py on master (only openapi_url default '/openapi.json' and openapi_version '3.1.0' found))

## AirPlay route, Apple HomeView and Apple policy (`apple`)

36 findings; 66 tool calls.


### APL-01

**AirPlay same-Wi-Fi rule for iPhone/iPad (Apple Support 102661)** · pdf-claim · status `confirmed` · impact `none` · plan pp. 16, 18, 25, 26 · affects: AirPlay route, AirPlay test steps, Sources

- Plan: AirPlay screen mirroring needs the Apple device and the receiver on the same Wi-Fi network (Apple Support 102661).
- Finding: Confirmed. Apple's steps under 'Mirror your iPhone or iPad to a TV or Mac' start by putting the iPhone or iPad on the same Wi-Fi network as the target. Then Control Center, Screen Mirroring, and pick the device from the list. This section names only Apple TV, an AirPlay-compatible smart TV, or a Mac as targets. A third-party Android receiver is not named, which fits the plan's 'receiver untested' framing.
- Source (1-primary): https://support.apple.com/102661
- Quote:

  > Connect your iPhone or iPad to the same Wi-Fi network as your Apple TV, AirPlay-compatible smart TV, or Mac | Tap the Screen Mirroring button | Select your TV or Mac from the list

- Note: Page shows 'Published Date: November 12, 2026'. Same page: 'Your iPhone or iPad and your AirPlay-enabled device must be on the same Wi-Fi network before you can get automatic and suggested AirPlay connections'.

### APL-02

**AirPlay same-Wi-Fi rule for Vision Pro (Apple Support 119944)** · pdf-claim · status `confirmed` · impact `none` · plan pp. 16, 25, 26 · affects: AirPlay route, AirPlay test steps, Sources

- Plan: Vision Pro view mirroring needs the Apple device and the receiver on the same Wi-Fi network (Apple Support 119944).
- Finding: Confirmed. The page says it twice: in the steps and in a 'make sure' line.
- Source (1-primary): https://support.apple.com/en-al/119944
- Quote:

  > Connect your Vision Pro to the same Wi-Fi network as your other device | Make sure that your Vision Pro and your other device are connected to the same Wi-Fi network

- Note: Page shows 'Published Date: September 18, 2026'. Corroborated by the Vision Pro User Guide (https://support.apple.com/guide/apple-vision-pro/view-mirroring-and-airplay-receiver-tanf4ca9ada2/visionos): 'Only devices that are connected to the same Wi-Fi network as your Apple Vision Pro appear in the list.'

### APL-03

**Vision Pro view mirroring: resolution and targets** · pdf-claim · status `confirmed` · impact `none` · plan pp. 16, 24, 25, 26 · affects: AirPlay route, Designs (AirPlay: Vision Pro board), Decisions table, Risks

- Plan: Vision Pro view mirroring goes to other devices at up to 1080p (119944).
- Finding: 'Up to 1080p' is confirmed. Apple lists the receivers as an iPhone (iOS 17.2+), an iPad (iPadOS 17.2+), a supported Mac (macOS Monterey+), an Apple TV 4K (2nd gen+), or an AirPlay-compatible smart TV. A third-party Android receiver is not named. Neither 119944 nor the Vision Pro User Guide states the feed's aspect ratio or whether the surroundings are included. The plan is right to flag 16:9 and 'room in the feed' as assumptions.
- Source (1-primary): https://support.apple.com/en-al/119944
- Quote:

  > Mirroring shares your view in up to 1080p resolution to your AirPlay-enabled device

- Note: Published Date: September 18, 2026. Target list on the same page: 'To mirror your view from Apple Vision Pro, you need an iPhone with iOS 17.2 or later, an iPad with iPadOS 17.2 or later, a supported Mac with macOS Monterey or later, an Apple TV 4K (2nd generation or later), or an AirPlay-compatible smart TV'. The User Guide says only 'Your view on Apple Vision Pro is shared on the screen you selected'.

### APL-04

**iPhone 17 display resolution** · pdf-claim · status `confirmed` · impact `none` · plan pp. 16, 25, 26 · affects: Designs (AirPlay: iPhone board), AirPlay route, Sources

- Plan: The iPhone 17 display is 2622-by-1206 pixels.
- Finding: Confirmed by Apple's iPhone 17 tech specs.
- Source (1-primary): https://www.apple.com/qa/iphone-17/specs/
- Quote:

  > 2622-by-1206-pixel resolution at 460 ppi

- Note: The page uses non-breaking hyphens in the figure. Same section: '6.3-inch (diagonal) all-screen OLED display'.

### APL-05

**airplay-tv-receiver: license, fork status, declared minimum** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17, 24 · affects: Receiver candidates table

- Plan: airplay-tv-receiver: open source GPL-3.0 fork; declared minimum Android 6.0 (API 23).
- Finding: Confirmed. The README says it is a fork of jqssun/android-airplay-server, keeps GPL v3, and declares Android 6.0 / API 23. The GitHub API agrees: fork of jqssun/android-airplay-server, license GPL-3.0. app/build.gradle.kts has 'minSdk = 23'.
- Source (1-primary): https://github.com/Jheenz/airplay-tv-receiver/blob/main/README.md
- Quote:

  > This project is a fork of android-airplay-server by jqssun and its contributors. | The declared minimum is Android 6.0 / API 23. | This fork retains the original project's GNU GPL v3 license.

- Note: Repo created 2026-10-21; last push 2026-10-28; not archived.

### APL-06

**airplay-tv-receiver: release APK signing** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates table, AirPlay test steps

- Plan: airplay-tv-receiver: its release APK is a debug-signed preview.
- Finding: Confirmed. The latest release, v0.1.8, ships only airplay-tv-receiver-v0.1.8-debug.apk, and its notes call it a debug-signed preview for Android 6.0+. Releases v0.1.4 to v0.1.8 are all '-debug.apk' 'Preview' builds. The README says the first preview release is debug-signed, and that its signed-release workflow needs the user's own signing setup and is not triggered by preview tags.
- Source (1-primary): https://github.com/Jheenz/airplay-tv-receiver/releases/tag/v0.1.8
- Quote:

  > This is a debug-signed preview for Android 6.0+ with arm64-v8a, armeabi-v7a, and x86_64 support. Package ID: io.github.jqssun.airplay.

- Note: v0.1.8 'AirPlay TV Receiver v0.1.8 — Preview', published 2026-10-28T06:31:21Z. Its notes give SHA-256 bd54d5ffa14b7e0408b10960028181f2b0d9eac3e6ea725dfc5d74f2a0acca5d. README: 'The first preview release is debug-signed.'

### APL-07

**airplay-tv-receiver: what its author tested** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 17, 24 · affects: Receiver candidates table, Risks

- Plan: airplay-tv-receiver: its author tested one Mi TV.
- Finding: The README does state testing on a Mi TV. But 'one Mi TV' is not the whole picture. The screenshots were captured on a TCL Smart TV, the README calls the phone layout unverified, and the latest release notes say the v0.1.8 UI changes 'have not been verified on a physical device'. No test on Android 6.x or on a portrait-mounted display is stated.
- Source (1-primary): https://github.com/Jheenz/airplay-tv-receiver/blob/main/README.md
- Quote:

  > The redesigned interface has been tested on a Mi TV with a directional-pad remote. | Captured from the app running on a TCL Smart TV. | The redesigned phone experience has not yet been verified.

- Note: Release-notes quote (https://github.com/Jheenz/airplay-tv-receiver/releases/tag/v0.1.8, 2026-10-28): 'These UI changes have not been verified on a physical device.'

### APL-08

**android-airplay-server (eoleedi fork): license, fork status, declared minimum** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17, 24 · affects: Receiver candidates table

- Plan: android-airplay-server, eoleedi fork: GPL-3.0 fork; minimum Android 6.0 (API 23).
- Finding: Confirmed. The README names the fork's parent, the Android 6.0 (API 23) minimum, and GPLv3. The GitHub API shows fork of jqssun/android-airplay-server, license GPL-3.0. app/build.gradle.kts has 'minSdk = 23'.
- Source (1-primary): https://github.com/eoleedi/android-airplay-server/blob/main/README.md
- Quote:

  > This repository is a fork of jqssun/android-airplay-server, the original AirPlay Receiver for Android project. | The APK's minimum Android version is Android 6.0 (API 23), including Android TV | This fork remains licensed under GPLv3.

- Note: Repo created 2026-11-22; last push 2026-11-29; not archived.

### APL-09

**android-airplay-server (eoleedi fork): how to get it** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates table, AirPlay test steps

- Plan: android-airplay-server, eoleedi fork: build from source.
- Finding: The README still says to build the fork, but the repo now publishes a prebuilt APK. Release v0.1.0 (published 2026-11-22T17:49:09Z) has airplay-tv-receiver-v0.1.0.apk, airplay-tv-receiver-v0.1.0.aab and SHA256SUMS. On version tags, the CI workflow runs a 'Build signed optimized release' step with a keystore from repo secrets, verifies the APK with apksigner, and copies app-release.apk to airplay-tv-receiver-${RELEASE_TAG}.apk. So v0.1.0 is a release-signed build under the fork's own key, not a debug preview. Building from source remains an option.
- Source (1-primary): https://github.com/eoleedi/android-airplay-server/blob/main/README.md ; https://github.com/eoleedi/android-airplay-server/blob/main/.github/workflows/apk.yml
- Quote:

  > To use this fork's TV interface, build the APK from this repository using the instructions below. | - name: Build signed optimized release | cp app/build/outputs/apk/release/app-release.apk "dist/airplay-tv-receiver-${RELEASE_TAG}.apk"

- Note: Release page: https://github.com/eoleedi/android-airplay-server/releases/tag/v0.1.0 (body is only a changelog link). The commit 'ci: prepare signed tag-only releases for v0.1.0' is dated 2026-11-22T17:16:11Z, after the README commits (15:39-15:45Z the same day).

### APL-10

**android-airplay-server (eoleedi fork): ABIs** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17 · affects: Receiver candidates table, AirPlay test steps

- Plan: android-airplay-server, eoleedi fork: builds for arm64-v8a, armeabi-v7a and x86_64.
- Finding: Confirmed by the README and the build file. Debug and release builds both apply allAbis = arm64-v8a, armeabi-v7a, x86_64. Only the 'sanitize' build type narrows to arm64-v8a. The jqssun and Jheenz build files carry the same list.
- Source (1-primary): https://github.com/eoleedi/android-airplay-server/blob/main/README.md
- Quote:

  > Builds include arm64-v8a, armeabi-v7a, and x86_64 architectures.

- Note: https://github.com/eoleedi/android-airplay-server/blob/main/app/build.gradle.kts: 'val allAbis = listOf("arm64-v8a", "armeabi-v7a", "x86_64")'.

### APL-11

**android-airplay-server (jqssun): license and UxPlay base** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17 · affects: Receiver candidates table

- Plan: android-airplay-server (jqssun): GPL-3.0, built on UxPlay.
- Finding: Confirmed. The README says it is based on UxPlay and carries a GPLv3 badge. The GitHub API reports license GPL-3.0, and F-Droid lists 'GNU General Public License v3'.
- Source (1-primary): https://github.com/jqssun/android-airplay-server/blob/main/README.md
- Quote:

  > A fully featured free and open-source implementation of AirPlay for Android that turns your device into an AirPlay-compatible display and speaker, based on UxPlay.

- Note: Not a fork; created 2026-04-08; last push 2026-10-19; not archived.

### APL-12

**android-airplay-server (jqssun): actual minimum Android** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 17, 24, 26 · affects: Receiver candidates table, AirPlay route, Risks, Build audit, Sources

- Plan: android-airplay-server (jqssun): minimum Android 7.0+ (README copy of 31 Oct 2026); 'Above this unit's Android as last read'.
- Finding: The README line is stale. It still says 'Android 7.0+', but the app as built declares Android 6.0. app/build.gradle.kts has minSdk = 23, lowered from 24 by commit 3e1f192a22 ('api', 2026-10-19T10:19:18Z); minSdk had been 26 until commit 915dfe9f2e on 2026-06-20. The v0.0.36 tag carries minSdk = 23. F-Droid lists v0.0.36 (added Oct 25, 2026) as 'requires Android 6.0 or newer', while v0.0.33 and v0.0.31 required 7.0. So the upstream is a third Android 6.0 candidate, and it is the one distributed through F-Droid, Google Play and GitHub. These plan lines need revising: 'The two forks that declare Android 6.0 are the first to try', the Risks line 'Two open-source forks declare Android 6.0 support', and the Build audit's 'each receiver's declared minimum Android'.
- Source (1-primary): https://f-droid.org/packages/io.github.jqssun.airplay/ ; https://github.com/jqssun/android-airplay-server/blob/main/app/build.gradle.kts
- Quote:

  > Version 0.0.36 (36) suggested Added on Oct 25, 2026 arm64-v8a armeabi-v7a x86_64 This version requires Android 6.0 or newer | minSdk = 23 | (README) Android 7.0+, including Android TV

- Note: The repo's last push was 2026-10-19, so the README the plan read on 31 Oct 2026 is the current one. F-Droid already listed v0.0.36 as Android 6.0+ from Oct 25, 2026. F-Droid lists arm64-v8a, armeabi-v7a and x86_64 for each version.

- **Verifier:** upheld (high confidence).
  Source: https://f-droid.org/packages/io.github.jqssun.airplay/ ; https://github.com/jqssun/android-airplay-server/blob/main/app/build.gradle.kts ; https://github.com/jqssun/android-airplay-server/commit/3e1f192a228e55aea0f5eed997fede6b6f39e7db ; https://github.com/jqssun/android-airplay-server/issues/59 ; https://play.google.com/store/apps/details?id=io.github.jqssun.airplay

  > F-Droid: "Version 0.0.36 (36) suggested Added on Oct 25, 2026 ... This version requires Android 6.0 or newer." vs "Version 0.0.33 (33) ... Added on Oct 22, 2026 ... This version requires Android 7.0 or newer." | app/build.gradle.kts (main and tag v0.0.36): "minSdk = 23" / versionName = "0.0.36" | commit 3e1f192a22 ('api', 2026-10-19T10:19:18Z, = tag v0.0.34): "-        minSdk = 24" "+        minSdk = 23" | commit 915dfe9f2e ('api', committed 2026-06-20T01:24:06Z): "-        minSdk = 26" "+        minSdk = 24" | README.md line 19 (unchanged since 2026-10-17): "- Android 7.0+, including Android TV" | Issue #59 'Support Android 6.0 (API 23)?' owner, 2026-10-19: "API 23 should be supported in the latest build now :)" | Google Play listing data: "141":[[["0.0.36"]],[[[37]],[[[23,"6.0"]]]]]

### APL-13

**android-airplay-server (jqssun): distribution channels** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17 · affects: Receiver candidates table

- Plan: android-airplay-server (jqssun): available on Google Play, F-Droid and GitHub.
- Finding: Confirmed. The README links all three, and each was checked. Google Play: 'AirPlay Receiver & Server' by jqssun, 'Updated on Oct 19, 2026'. F-Droid: v0.0.36, added Oct 25, 2026. GitHub: release v0.0.36 (2026-10-19T12:59:22Z) with app-release.apk and app-release.aab.
- Source (1-primary): https://github.com/jqssun/android-airplay-server/blob/main/README.md
- Quote:

  > Get it on Google Play | Get it on F-Droid | Get it on GitHub

- Note: The quotes are the README badge alt texts. They link to play.google.com/store/apps/details?id=io.github.jqssun.airplay, f-droid.org/packages/io.github.jqssun.airplay and the GitHub latest release.

### APL-14

**Open-source receivers: shared code base, codecs, DRM** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17 · affects: Receiver candidates table, AirPlay route

- Plan: The three open-source receivers share one code base; mirroring is decoded as H.264 or H.265 through Android MediaCodec; DRM-protected video is not supported (their READMEs).
- Finding: Confirmed. Both forks are GitHub forks of jqssun/android-airplay-server and say so in their READMEs. They keep its applicationId, minSdk, ABI list and resolution code. eoleedi's README repeats the upstream's codec, MediaCodec and DRM lines word for word. Jheenz's README says 'Screen mirroring with H.264 and H.265/HEVC decoding.' and 'MediaCodec for hardware decoding'. It also says 'DRM-protected content, including protected Apple TV content, is not supported.'
- Source (1-primary): https://github.com/jqssun/android-airplay-server/blob/main/README.md
- Quote:

  > Screen mirroring with H.264 and H.265 (HEVC) video decoding | mirroring video is decoded via MediaCodec and rendered to a SurfaceView | DRM content (e.g. from the Apple TV application) is not supported.

- Note: Fork READMEs: https://github.com/Jheenz/airplay-tv-receiver/blob/main/README.md and https://github.com/eoleedi/android-airplay-server/blob/main/README.md.

### APL-15

**AirScreen: commercial and closed source** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates table, Risks

- Plan: AirScreen: commercial, closed source.
- Finding: Commercial is confirmed by the vendor's own Google Play listing ('Contains ads', 'In-app purchases') and by a developer reply about subscriptions. Closed source is not stated: no page I fetched (APKMirror or Google Play) gives a license or source. Added constraint: the developer says the app relies on its back-end cloud, so it may need internet access and a paid plan. The open-source candidates need neither.
- Source (1-primary): https://play.google.com/store/apps/details?id=com.ionitech.airscreen&hl=en_US&gl=US
- Quote:

  > AirScreen - AirPlay & Cast Ionitech Contains ads In-app purchases | Our software provides functionality that relies on our back-end cloud computing, and we cannot offer one-time subscriptions unless our cloud computing can work without electricity.

- Note: Listing shows 'Updated on Nov 12, 2026'. User reviews on the page mention time-limited free casting and a subscription; reviews are lead-only and not used as a basis.

### APL-16

**AirScreen: vendor-stated minimum Android** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 17, 27 · affects: Receiver candidates table, Build audit

- Plan: AirScreen: minimum Android not confirmed by its vendor.
- Finding: Confirmed. The vendor's Play listing gives 'Android 5-17' only in its list of sender platforms. The fetched page shows no receiver 'Requires Android' value. The vendor also warns that some Android phones, tablets and TV models might not be fully supported by the current version.
- Source (1-primary): https://play.google.com/store/apps/details?id=com.ionitech.airscreen&hl=en_US&gl=US
- Quote:

  > Works with Various Platforms : Enjoy smooth media sharing across iOS 8-27, iPadOS 13-27, macOS 10.5-27, Android 5-17, ChromeOS 63-152, and Windows 7-11 devices. | PLEASE NOTE BEFORE DOWNLOADING: Some Android phones/tablets and Android TV models might not be fully supported by the current version

- Note: Listing 'Updated on Nov 12, 2026'.

### APL-17

**AirScreen: Android minimums on APK listings** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates table, AirPlay test steps, Build audit

- Plan: AirScreen: APK listings show builds from 4.4+ up to 7.0+.
- Finding: Builds labelled 4.4+ and 7.0+ do appear, but the listed range is wider. The oldest variants (v2.2.4) need Android 4.2+. The newest, v2.18.1 (uploaded Nov 12, 2026), needs 7.0+ (arm-v7a, arm64-v8a, x86, x86_64), 10+ (arm64-v8a 320-640dpi) or 12L+ (x86/x86_64 480dpi). For an Android 6.0.1 ARM unit, the newest listed builds that fit are 2.18.0 (one arm64-v8a 640dpi variant, 6.0+) and 2.15.1 (arm-v7a and arm64-v8a, 5.0+). Which one applies depends on the ABI and density read in Phase 1.
- Source (2-independent-technical): https://www.apkmirror.com/apk/ionitech/airscreen-airplay-miracast/
- Quote:

  > (arm-v7a) (nodpi) (Android 4.2+) | (arm-v7a) (160-480dpi) (Android 7.0+) | (arm64-v8a) (320-640dpi) (Android 10+) | (x86_64) (480dpi) (Android 12L+) | (arm64-v8a) (640dpi) (Android 6.0+)

- Note: APKMirror is an APK mirror whose variant labels come from each APK's manifest, and it is the PDF's own cited source. curl got HTTP 403, so these strings come from WebFetch (two passes). Re-check on the page before choosing a build. The page's description also lists AirPlay, Cast, Miracast* and DLNA.

### APL-18

**AirScreen: protocols received** · pdf-claim · status `confirmed` · impact `none` · plan pp. 17 · affects: Receiver candidates table

- Plan: AirScreen: receives AirPlay, Cast and DLNA.
- Finding: Confirmed by the vendor's listing. It also lists Miracast, which the plan omits; the vendor says Miracast is disabled only from Android 8.0.
- Source (1-primary): https://play.google.com/store/apps/details?id=com.ionitech.airscreen&hl=en_US&gl=US
- Quote:

  > AirScreen supports AirPlay, Cast, Miracast*, and DLNA, making it easy to receive content from your devices without any cables. | * Miracast feature disabled since Android Oreo (8.0)

- Note: Listing 'Updated on Nov 12, 2026'. APKMirror's description has the same protocol list.

### APL-19

**Snapdragon 410E video decode (CNX Software)** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 17, 18, 25, 26 · affects: AirPlay route, AirPlay gate (five checks)

- Plan: The Snapdragon 410E is listed for H.264 at 1080p and 30 fps (CNX Software).
- Finding: Confirmed for the Snapdragon 410E (APQ8016E). The 410E spec list names no HEVC/H.265, yet all three receivers can decode H.265. So besides capping at 1080p and 30 fps, the test should keep the receiver on H.264. eoleedi's README lists 'H.265 selection' among its decode settings.
- Source (2-independent-technical): https://www.cnx-software.com/2016/09/29/qualcomm-is-finally-open-for-business-with-snapdragon-410e-and-600e-processors-for-embedded-iot-applications/
- Quote:

  > Multimedia – 1080p @ 30 fps H.264 playback and capture

- Note: Article dated September 29, 2016. eoleedi README (https://github.com/eoleedi/android-airplay-server/blob/main/README.md): 'H.265 selection and SDR tagging, decoder frame-dropping, real-time priority, operating-rate, and VSYNC-aligned frame-release options.'

### APL-20

**Apple HomeView: product and display size** · pdf-claim · status `confirmed` · impact `none` · plan pp. 1, 3 · affects: Apple HomeView section

- Plan: Apple HomeView is Apple's 7-inch smart display.
- Finding: Confirmed by Apple's Newsroom release. The specs page says '7-inch (diagonal) Liquid Retina display'.
- Source (1-primary): https://www.apple.com/newsroom/2026/10/meet-apple-homeview-a-new-way-to-enjoy-entertainment-and-manage-the-home/
- Quote:

  > With a stunning 7-inch Liquid Retina display, HomeView brings entertainment, connection, and smart home management together in one place

- Note: Release dated October 13, 2026.

### APL-21

**Apple HomeView: Newsroom announcement date** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 25 · affects: Apple HomeView section, Sources

- Plan: Apple HomeView Newsroom announcement dated 13 Oct 2026.
- Finding: Confirmed.
- Source (1-primary): https://www.apple.com/newsroom/2026/10/meet-apple-homeview-a-new-way-to-enjoy-entertainment-and-manage-the-home/
- Quote:

  > PRESS RELEASE October 13, 2026

### APL-22

**Apple HomeView: availability date and price** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 26 · affects: Apple HomeView section

- Plan: Apple HomeView on sale since November 13, 2026 at $299.
- Finding: Confirmed. $299 is the U.S. price for both models. The release also says HomeView is not sold in the European Union. Wikipedia: 'It was released on November 13, 2026.'
- Source (1-primary): https://www.apple.com/newsroom/2026/10/meet-apple-homeview-a-new-way-to-enjoy-entertainment-and-manage-the-home/
- Quote:

  > Pre-orders start today, with availability beginning November 13 | can pre-order Apple HomeView in silver, starlight, rose pink, and space gray for $299 (U.S.)

- Note: Same release: 'Apple HomeView is not available for sale in the European Union, as Siri AI is currently unavailable in iOS in the EU'.

### APL-23

**Apple HomeView: software version** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3 · affects: Apple HomeView section

- Plan: Apple HomeView runs HomeView software 27.2 (Apple).
- Finding: Apple names 'HomeView software version 27.2', in the context of the Siri AI beta. Setup requires an iPhone on iOS 27.2 or later or an iPad on iPadOS 27.2 or later. Whether 27.2 is still the current HomeView version on 7 Dec 2026 is not stated.
- Source (1-primary): https://www.apple.com/apple-homeview/specs/
- Quote:

  > Siri AI is available in beta in HomeView software version 27.2.

- Note: The same footnote appears in the Newsroom release. Specs requirement line (via WebFetch): 'iPhone with iOS 27.2 or later or iPad with iPadOS 27.2 or later'.

### APL-24

**Apple HomeView: display resolution** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 3, 25 · affects: Apple HomeView section, Sources

- Plan: Apple HomeView display is 1088 x 1088 px (Wikipedia).
- Finding: Confirmed, and Apple's own tech specs page states it, so the plan can cite Apple (tier 1) instead of Wikipedia. Wikipedia's infobox matches: '1088 × 1088-pixel resolution at 220 ppi'.
- Source (1-primary): https://www.apple.com/apple-homeview/specs/
- Quote:

  > 1088-by-1088-pixel resolution at 220 ppi

### APL-25

**Apple HomeView: OS lineage** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 25 · affects: Apple HomeView section

- Plan: Apple HomeView is based on tvOS (Wikipedia).
- Finding: Confirmed: Wikipedia says 'a forked version of tvOS'. None of the Apple pages fetched (Newsroom, specs, User Guide) mentions tvOS, so this stays Wikipedia-sourced.
- Source (3-press-or-wiki): https://en.wikipedia.org/wiki/HomeView
- Quote:

  > The HomeView runs an operating system called HomeView software, a forked version of tvOS.

- Note: The Wikipedia infobox also gives 'Released November 13, 2026' and 'Introductory price US$299'.

### APL-26

**Apple HomeView: built-in apps and App Store** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 25, 26 · affects: Apple HomeView section

- Plan: Apple HomeView has Apple's own apps and no App Store (Macworld).
- Finding: Confirmed. Apple's specs page lists the built-in apps: Alarms, Calendar, FaceTime, Find My, Home, Intercom, Messages, Music, Podcasts, Reminders, Safari, Settings, Timers, Weather and World Clock. It also lists 'Apps Available from iPhone' (Audiobooks, Classical Music, News, TV) and 'Supported third-party audio and video apps'. Wikipedia: 'The operating system does not have the App Store'.
- Source (3-press-or-wiki): https://macworld.com/article/3261804/homeview-and-third-party-apps-what-works-what-doesnt-and-what-we-dont-know.html
- Quote:

  > With no App Store, HomeView seems like it might be a very limited device. | Apple's tech specs page for the HomeView lists all the apps that it comes with, along with four additional Apple apps that are "Available from iPhone."

- Note: Macworld article dated Oct 16, 2026. App list source: https://www.apple.com/apple-homeview/specs/.

### APL-27

**Apple HomeView: how outside apps reach it** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 3, 25 · affects: Apple HomeView section

- Plan: Apple HomeView outside apps are limited to CarPlay audio and video apps streamed from a paired iPhone (Macworld).
- Finding: Macworld confirms that CarPlay audio and video apps stream from the iPhone. It also says HomeView will offer third-party CarPlay widgets, and that the CarPlay guidelines mention widgets 'without the caveat of it being in specific audio or video categories'. So 'limited to CarPlay audio and video' is slightly too narrow: widgets are a second route. Neither source describes a route for a camera app, so the plan's pitch conclusion still stands. Apple's Newsroom footnote: 'Select apps require a paired and compatible iPhone nearby.'
- Source (3-press-or-wiki): https://macworld.com/article/3261804/homeview-and-third-party-apps-what-works-what-doesnt-and-what-we-dont-know.html
- Quote:

  > Existing audio and video apps that support CarPlay will automatically be available on HomeView, without the developer needing to do anything at all. | By leveraging CarPlay, HomeView will provide access to some video and audio apps and even third-party widgets, but it's not totally clear how it'll works.

- Note: Macworld, Oct 16, 2026. Widget line on the same page: 'specifically mentions CarPlay widgets being available on HomeView, without the caveat of it being in specific audio or video categories'.

### APL-28

**Apple HomeView: AirPlay inbound** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3 · affects: Apple HomeView section

- Plan: Apple HomeView receives AirPlay from iPhone and iPad (Apple Support).
- Finding: Confirmed; a Mac can also send to it. 102661 names HomeView in its video-streaming steps. But its screen-mirroring steps name only 'Apple TV, AirPlay-compatible smart TV, or Mac'. Support page 102587 shows a HomeView AirPlay access setting. Whether HomeView accepts full screen mirroring is not stated outright.
- Source (1-primary): https://support.apple.com/guide/apple-homeview/stream-audio-and-video-dev6de8cebee/homeview ; https://support.apple.com/102661
- Quote:

  > You can also stream audio and video from your iPhone, iPad, or Mac to HomeView. | Use AirPlay to stream or share content from your Apple devices to your Apple TV, AirPlay-compatible smart TV, Apple HomeView, or Mac

- Note: 102661 and 102587 are both dated 'November 12, 2026'. 102661 streaming step: 'Choose your TV, Apple HomeView, or Mac from the list'. 102587 (via WebFetch): 'On HomeView, go to Settings, General, AirPlay and allow AirPlay for everyone'.

### APL-29

**Apple HomeView: no screen-out feature** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 27 · affects: Apple HomeView section, Build audit

- Plan: No documented feature sends HomeView's own screen to another display (rests on absence in the pages read).
- Finding: Supported, as an absence. Apple's User Guide documents only audio going out of HomeView, to HomePod and AirPlay speakers. Its 'Use HomeView with other devices' chapter has only 'Stream audio and video' (inbound video) and 'Hand off calls, music, and more'. The specs page mentions AirPlay only as 'Multiroom audio with AirPlay' plus a peer-to-peer footnote, with no mirroring or video-out line. The Newsroom, Wikipedia and Macworld pages show no such feature either. No Apple page says outright that HomeView cannot send its screen.
- Source (1-primary): https://support.apple.com/guide/apple-homeview/stream-audio-and-video-dev6de8cebee/homeview
- Quote:

  > You can stream music, podcasts, and more from HomeView to HomePod and other AirPlay-compatible speakers. With multiroom audio, you can play to multiple speakers at once.

- Note: Read 7 Dec 2026; User Guide pages are undated. Specs footnote: 'Peer-to-peer AirPlay requires a compatible Mac, iPhone, or iPad with the latest operating system software'.

### APL-30

**Apple idea policy: non-acceptance** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3, 26 · affects: Apple HomeView section (Sharing it with Apple)

- Plan: Apple's Unsolicited Idea Submission Policy: Apple does not accept or consider unsolicited ideas.
- Finding: Confirmed.
- Source (1-primary): https://www.apple.com/legal/intellectual-property/policies/ideas.html
- Quote:

  > Apple and its employees and contractors do not accept, review or consider any unsolicited ideas, works, materials, proposals, suggestions, artwork, content or the like, including for advertising campaigns, promotions, products, services, technologies, product enhancements, processes, marketing strategies, product names, content or creative materials

- Note: No effective date on the page; footer 'Copyright © 2026 Apple Inc.'

### APL-31

**Apple idea policy: ownership without compensation** · pdf-claim · status `confirmed` · impact `none` · plan pp. 3 · affects: Apple HomeView section (Sharing it with Apple)

- Plan: Anything submitted becomes Apple's property without compensation.
- Finding: Confirmed. The same terms add that Apple may use or redistribute submissions without restriction, has no duty to review them, and need not keep them confidential.
- Source (1-primary): https://www.apple.com/legal/intellectual-property/policies/ideas.html
- Quote:

  > your submissions and their contents along with related intellectual property rights will automatically become the property of Apple, without any compensation to you

### APL-32

**Apple idea policy: product feedback route** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 3 · affects: Apple HomeView section (Sharing it with Apple)

- Plan: Product feedback goes through apple.com/feedback.
- Finding: Confirmed, with two limits the plan does not mention. The forms are only for 'specific feedback on Apple's existing products, services and marketing strategies', and a concept pitch is not that. Anything sent through them is non-confidential, and Apple may use it without compensation.
- Source (1-primary): https://www.apple.com/legal/intellectual-property/policies/ideas.html
- Quote:

  > If you want to send us feedback, we request that you use the forms located at www.apple.com/feedback | Please provide only specific feedback on Apple's existing products, services and marketing strategies using those forms; and do not send or provide any submissions other than using those forms. | Any feedback you provide at this site will be deemed to be non-confidential and not proprietary. Apple will be free to use and redistribute such information on an unrestricted basis, without any compensation to you.

### APL-GA

**Fit-to-panel math, recomputed** · gap-question · status `answered` · impact `plan-detail` · plan pp. 12, 16, 24, 27 · affects: Designs (AirPlay boards), AirPlay route, Risks, Build audit

- Plan: 883 x 1920 px strip with 98 px each side for a 1206 x 2622 iPhone 17 screen on a 1080 x 1920 portrait panel; 1080 x 608 px band with 656 px above and below for a 16:9 feed.
- Finding: The plan's numbers hold within rounding. iPhone 17 into the panel: the height limits the scale, giving an 883.11 px wide strip with 98.44 px each side. In whole pixels an 883 px strip leaves 197 px, split 98 + 99. So '98 px on each side' is 1 px short in total (883 + 98 + 98 = 1079), which matters only for pixel-exact boards. A 16:9 feed at 1080 px wide gives a 607.5 px band with 656.25 px above and below. Rounded to a 608 px band, that is exactly 656 + 656 + 608 = 1920. This assumes the receiver fits the feed rather than cropping or stretching it. The shared receiver code does size its mirroring view to the stream's aspect ratio (APL-GB1). Tier is none because the panel's 1080 x 1920 portrait size was not confirmed in this lens and 16:9 is an assumption.
- Source (none): computation
- Quote:

  > scale = min(1080/1206, 1920/2622) = min(0.895522, 0.732265) = 0.732265; strip width = 1206 x 1920 / 2622 = 883.112 px; side margins = (1080 - 883.112) / 2 = 98.444 px each; band height = 1080 x 9 / 16 = 607.5 px; top/bottom margins = (1920 - 607.5) / 2 = 656.25 px each; with a 608 px band, (1920 - 608) / 2 = 656 px

- Note: The iPhone 17 '2622-by-1206' figure is confirmed (APL-04). The 1080 x 1920 portrait panel comes from the PDF and other lenses, and 16:9 is the PDF's own assumption; Apple states only 'up to 1080p'.

### APL-GB1

**jqssun/android-airplay-server: minSdk, app id, launcher, release, orientation** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17, 18 · affects: AirPlay test steps, AirPlay gate (five checks), Receiver candidates table

- Plan: Gap b: exact minSdkVersion, application id and launcher activity (for am start), latest release tag and date, and statements on portrait, orientation or rotation.
- Finding: Build: minSdk = 23 in app/build.gradle.kts; targetSdk 37; versionName 0.0.36. applicationId: io.github.jqssun.airplay. Launcher: .MainActivity, exported, with MAIN, LAUNCHER and LEANBACK_LAUNCHER, so the command is am start -n io.github.jqssun.airplay/.MainActivity (the README uses it too). Latest release: v0.0.36, published 2026-10-19T12:59:22Z, with app-release.apk and app-release.aab. Orientation: the manifest sets no android:screenOrientation, and MainActivity handles orientation changes itself (configChanges). A 'resolution' preference takes auto, portrait, landscape or a WxH size. It sets the size the receiver advertises to senders, built from the panel's physical size with width and height swapped for portrait; Auto follows the device's current orientation. The code calls that size only an upper bound for senders and clamps it to decoder limits. The mirroring SurfaceView is sized to the stream's aspect ratio, so it fits rather than stretches. The README promises 'automatic resolution and mode switching' but says nothing about portrait-mounted displays. Settings, including this one, can be set over ADB with the README's SettingsReceiver broadcast. The manifest marks touchscreen as not required.
- Source (1-primary): https://github.com/jqssun/android-airplay-server/blob/main/app/build.gradle.kts
- Quote:

  > applicationId = "io.github.jqssun.airplay" | minSdk = 23 | (AndroidManifest.xml) android:name=".MainActivity" ... <category android:name="android.intent.category.LAUNCHER" /> | (Prefs.kt) val RESOLUTION = str("resolution", AUTO, restart = true) { it in setOf(AUTO, PORTRAIT, LANDSCAPE) || SIZE.matches(it) } | (AirPlayService.kt) // strict decoders black-screen past their limits; advertised size is only upper bound for senders

- Note: Files: app/src/main/AndroidManifest.xml; app/src/main/kotlin/io/github/jqssun/airplay/Prefs.kt (line 100); service/AirPlayService.kt (_displaySize); ui/VideoSurfaceView.kt ('.aspectRatio(aspectRatio, matchHeightConstraintsFirst = aspectRatio < 1f)'); ui/MainScreen.kt (mirroring view 'aspectRatio = aspect'). README ADB form: 'am broadcast -n io.github.jqssun.airplay/.SettingsReceiver -a io.github.jqssun.airplay.SET_SETTING --es key "$KEY" --es value "$VALUE"'. Release dated 2026-10-19.

### APL-GB2

**Jheenz/airplay-tv-receiver: minSdk, app id, launcher, release, orientation** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17, 18 · affects: AirPlay test steps, AirPlay gate (five checks), Receiver candidates table

- Plan: Gap b: exact minSdkVersion, application id and launcher activity (for am start), latest release tag and date, and statements on portrait, orientation or rotation.
- Finding: Build: minSdk = 23 in app/build.gradle.kts; versionName 0.1.8 (versionCode 45). applicationId is unchanged at io.github.jqssun.airplay, and the README says the app keeps the upstream label 'AirPlay Server'. Launcher: .MainActivity with MAIN, LAUNCHER and LEANBACK_LAUNCHER, as upstream, plus location permissions for showing the SSID. So the command is am start -n io.github.jqssun.airplay/.MainActivity. Latest release: v0.1.8, published 2026-10-28T06:31:21Z, asset airplay-tv-receiver-v0.1.8-debug.apk. Orientation: the code keeps upstream's auto/portrait/landscape/WxH 'resolution' preference and the aspect-fitted mirroring view. The README says only that phone and tablet layouts stay enabled and the redesigned phone experience is unverified. Nothing is said about portrait-mounted displays. Its setup steps include 'enable AirPlay in AirPlay settings' with a remote; on a no-touch unit, the README's ADB settings broadcast is the alternative.
- Source (1-primary): https://github.com/Jheenz/airplay-tv-receiver/blob/main/app/build.gradle.kts
- Quote:

  > applicationId = "io.github.jqssun.airplay" | minSdk = 23 | versionName = "0.1.8" | (README) The installed app currently retains the upstream label AirPlay Server and application ID io.github.jqssun.airplay. | (README) Phone and tablet support remains enabled, with stacked layouts on narrow screens and touch controls. The redesigned phone experience has not yet been verified.

- Note: Manifest: https://github.com/Jheenz/airplay-tv-receiver/blob/main/app/src/main/AndroidManifest.xml. Prefs.kt line 100 and AirPlayService.kt line 494 have the same resolution and portrait-swap code as upstream. Release dated 2026-10-28.

### APL-GB3

**eoleedi/android-airplay-server: minSdk, app id, launcher, release, orientation** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17, 18 · affects: AirPlay test steps, AirPlay gate (five checks), Receiver candidates table

- Plan: Gap b: exact minSdkVersion, application id and launcher activity (for am start), latest release tag and date, and statements on portrait, orientation or rotation.
- Finding: Build: minSdk = 23 in app/build.gradle.kts; versionName 0.1.0 (versionCode 100). applicationId is unchanged at io.github.jqssun.airplay. Launcher: .MainActivity, as upstream, plus location permissions. The README gives the exact command 'adb -s DEVICE_SERIAL shell am start -n io.github.jqssun.airplay/.MainActivity'. Latest release: v0.1.0, published 2026-11-22T17:49:09Z, with airplay-tv-receiver-v0.1.0.apk, .aab and SHA256SUMS. Orientation: this is the only README that documents a portrait option ('Automatic, portrait, landscape, or custom advertised resolution') and orientation controls in its video player; the code matches upstream. Install constraint: all three candidates share one application ID, so only one can be installed at a time. Switching means uninstalling first, because the signing keys differ and the version codes are 36, 45 and 100.
- Source (1-primary): https://github.com/eoleedi/android-airplay-server/blob/main/README.md
- Quote:

  > Automatic, portrait, landscape, or custom advertised resolution; maximum frame rate and overscan controls. | adb -s DEVICE_SERIAL shell am start -n io.github.jqssun.airplay/.MainActivity | This fork retains the upstream application ID, io.github.jqssun.airplay, so it cannot be installed alongside the original app or another fork with that ID. A different signing key prevents an in-place update, and a lower version code may also block installation.

- Note: Build file https://github.com/eoleedi/android-airplay-server/blob/main/app/build.gradle.kts: 'minSdk = 23', 'applicationId = "io.github.jqssun.airplay"'. README also: 'Video-player controls for orientation, zoom/content scaling, control locking, and volume/brightness gestures where applicable'. Release dated 2026-11-22.

### Not found (apple)

- A license or source-code statement for AirScreen, to confirm 'closed source' (looked: APKMirror AirScreen listing; vendor Google Play listing (com.ionitech.airscreen))
- AirScreen's receiver-side minimum Android as stated by its vendor (looked: Google Play listing text (only sender platforms 'Android 5-17' given; no 'Requires Android' value in the fetched HTML))
- Aspect ratio of the Vision Pro view-mirroring feed, and whether passthrough surroundings are included (looked: support.apple.com/en-al/119944; Vision Pro User Guide page 'Use View Mirroring or AirPlay Receiver on Apple Vision Pro')
- An Apple statement that HomeView accepts iPhone/iPad screen mirroring, as opposed to audio/video streaming (looked: support.apple.com/102661 (mirroring steps name only Apple TV, smart TV, Mac); support.apple.com/en-us/102587; HomeView User Guide 'Stream audio and video')
- Any receiver README or release note reporting a test on Android 6.x hardware or on a portrait-mounted display (looked: READMEs and latest release notes of jqssun/android-airplay-server, Jheenz/airplay-tv-receiver, eoleedi/android-airplay-server)
- The frame size an iPhone actually sends when mirroring to a receiver that advertises a portrait size (looked: Apple Support 102661; the three receiver READMEs; receiver code (AirPlayService.kt calls the advertised size 'only upper bound for senders'))
- Whether HomeView software 27.2 is still the current version on 7 Dec 2026 (looked: Apple Newsroom HomeView release; apple.com/apple-homeview/specs)

## Follow-up 1: engine-to-host link, services hosting, OTA, voice (`followup-1`)

45 findings; 66 tool calls.


### FUP1-01

**Capability API transport in GeckoView** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 6 · affects: Phase 0, System architecture, Repository scaffold (packages/bridge, device/glass-host), Track A, Track B

- Plan: It exposes a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface. The web UI never calls Android directly; it calls the Capability API. Swap GeckoView for an updated WebView, or the whole host, and the UI is unaffected.
- Finding: GeckoView's documented page-to-app route is a bundled WebExtension using native messaging (runtime.sendNativeMessage / runtime.connectNative, received in the app via setMessageDelegate). The docs call extensions the preferred way to reach web content. Page-side content scripts can use these APIs only with the nativeMessagingFromContent permission, and the APIs need geckoViewAddons. So the plan's unnamed 'local interface' is either an extension or an engine-neutral channel such as a loopback HTTP/WebSocket server in glass-host. Only the second keeps 'swap the engine and the UI is unaffected' true without one adapter per engine (inference). Phase 0 should freeze message shapes and name the transport.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/consumer/web-extensions.html
- Quote:

  > GeckoView allows bidirectional communication with Web pages through extensions. ... Extensions are the preferred way to interact with Web content. ... Content scripts can access these messaging APIs if the nativeMessagingFromContent permission is present,

- Note: The suggested firefox-source-docs.mozilla.org URL now 301-redirects to source.firefox.dev; the page is undated. It neither offers nor disclaims a WebView-style injected interface. It also says: 'To install a bundled extension in GeckoView, simply call WebExtensionController.installBuiltIn.' and 'E.g. resource://android/assets/messaging/ will point to the /assets/messaging/ folder present in the APK.'

- **Verifier:** upheld (high confidence).
  Source: https://firefox-source-docs.mozilla.org/mobile/android/geckoview/consumer/web-extensions.html

  > Extensions are the preferred way to interact with Web content. ... GeckoView allows bidirectional communication with Web pages through extensions. ... runtime.sendNativeMessage for one-off messages. runtime.connectNative for connection-based messaging. Note: these APIs are only available when the geckoViewAddons permission is present in the manifest.json file of the extension. Content scripts run in an isolated environment with access to the web page. Content scripts can access these messaging APIs if the nativeMessagingFromContent permission is present, in addition to the geckoViewAddons permission. These permissions are not documented on MDN, and are only available to privileged extensions such as built-in extensions.

### FUP1-02

**Engine swap: WebView exposes a different bridge** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6 · affects: Phase 0, System architecture, Repository scaffold (packages/bridge), Decisions table (How the UI runs)

- Plan: Swap GeckoView for an updated WebView, or the whole host, and the UI is unaffected.
- Finding: Android WebView binds host code with addJavascriptInterface, which injects a named global object that page JavaScript calls directly (e.g. Android.showToast()). GeckoView offers extension native messaging instead (FUP1-01). The two engines give page code different APIs. The UI stays unaffected by an engine swap only if packages/bridge hides the transport behind one typed interface, or uses a channel both engines share (e.g. loopback WebSocket/HTTP to glass-host).
- Source (1-primary): https://developer.android.com/develop/ui/views/layout/webapps/webview
- Quote:

  > To bind a new interface between your JavaScript and Android code, call addJavascriptInterface, passing it a class instance to bind to your JavaScript and an interface name that your JavaScript can call to access the class. ... There's no need to initialize the Android interface from JavaScript. The WebView automatically makes it available to your web page.

- Note: Fetched 2026-12-07; no page date shown.

- **Verifier:** upheld (high confidence).
  Source: https://developer.android.com/develop/ui/views/layout/webapps/webview

  > To bind a new interface between your JavaScript and Android code, call addJavascriptInterface, passing it a class instance to bind to your JavaScript and an interface name that your JavaScript can call to access the class. ... There's no need to initialize the Android interface from JavaScript. The WebView automatically makes it available to your web page.

### FUP1-03

**Camera and mic data path into MediaPipe in the web layer** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6 · affects: Phase 0, Phase 4, Track A, Track C, Repository scaffold (packages/bridge, packages/vision)

- Plan: It exposes a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface.
- Finding: GeckoView's page-to-app messages arrive in the app as a JSONObject (or a primitive). The doc describes no binary or streaming channel. Pushing 30 fps camera frames through this bridge is therefore supported by no source (flagged inference: a per-frame JSON hop is unlikely to keep up). The engine's own route for camera and mic into page JavaScript is media capture inside GeckoView, gated by the host's PermissionDelegate (FUP1-04). So the Closet's 'camera frame' capability should be capture inside the engine feeding @mediapipe/tasks-vision directly, with the Capability API carrying permission and state, not frames. That changes what Phase 0 freezes.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/consumer/web-extensions.html
- Quote:

  > The type of message will be JSONObject when the extension sends a javascript object, ... but could also be a primitive type if the extension sends one,

- Note: The doc gives no throughput figures; 'cannot carry 30 fps' is inference. GeckoView capture on this unit is untested (see FUP1-08, FUP1-10).

- **Verifier:** upheld (high confidence).
  Source: https://firefox-source-docs.mozilla.org/mobile/android/geckoview/consumer/web-extensions.html

  > The type of message will be JSONObject when the extension sends a javascript object, but could also be a primitive type if the extension sends one, e.g. for runtime.browser.sendNativeMessage("browser", "Hello World!"); the type of message will be java.util.String.

### FUP1-04

**GeckoView media permission path (PermissionDelegate)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: Phase 2, Phase 4, Track B, Repository scaffold (device/glass-host)

- Plan: The web UI never calls Android directly; it calls the Capability API.
- Finding: In GeckoView a page's camera or mic request reaches the host through GeckoSession.PermissionDelegate. onMediaPermissionRequest chooses and grants the video and audio source. onAndroidPermissionsRequest asks the app to obtain Android runtime permissions such as CAMERA and RECORD_AUDIO, which the docs say is 'typically handled by a system permission dialog'. On a unit with no touchscreen, glass-host must implement both callbacks itself, and the Android permissions must already be granted (FUP1-05 to FUP1-07).
- Source (1-primary): https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSession.PermissionDelegate.html
- Quote:

  > Request content media permissions, including request for which video and/or audio source to use. ... Request Android app permissions. ... typically handled by a system permission dialog.

- Note: The javadoc is for mozilla-central (current). The GeckoView release that still runs on API 23 may differ (android-platform lens). The permissions parameter lists 'android.Manifest.permission.CAMERA android.Manifest.permission.RECORD_AUDIO'.

### FUP1-05

**Runtime permissions with no touchscreen: ADB** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: Phase 2, End-to-end run and deploy flow (step 5), Track B, Repository scaffold (device/provisioning)

- Plan: Install. Push the web bundle into the host's assets (or serve it from a device-local server); install the glass-host APK; set it as Android's default HOME via the sanctioned flow.
- Finding: On API 23, 'adb shell pm grant <package> <permission>' can grant any permission declared in the manifest, and the install option -g grants all manifest permissions. So glass-host's CAMERA and RECORD_AUDIO can be granted over authorized ADB with no on-screen dialog. The plan's install step should say so.
- Source (1-primary): https://developer.android.com/tools/adb
- Quote:

  > Grant a permission to an app. On devices running Android 6.0 (API level 23) and higher, the permission can be any permission declared in the app manifest. ... `-g`: Grant all permissions listed in the app manifest.

- Note: The PDF cites this page (p.26) for adb install and am start. Fetched 2026-12-07.

### FUP1-06

**Runtime permissions with no touchscreen: device-owner policy** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: Phase 2, Phase 6, Track B

- Plan: It exposes a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface.
- Finding: On API 23 a device-owner app can set a policy that auto-grants or auto-denies runtime permission requests (setPermissionPolicy), or set one app's grant state (setPermissionGrantState). Both apply only to apps with targetSdkVersion 23 or later. Upstream's supervisor uses this to grant camera and mic to its own Home over the LAN; a glass-host device owner could do the same without a USB visit.
- Source (1-primary): https://developer.android.com/about/versions/marshmallow/android-6.0
- Quote:

  > A Profile or Device Owner can set a permission policy for all runtime requests of all applications using setPermissionPolicy(), to either prompt the user to grant the permission or automatically grant or deny the permission silently.

- Note: AOSP 6.0.1 DevicePolicyManager.java javadoc (https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/core/java/android/app/admin/DevicePolicyManager.java): 'it only applies to applications built with a {@code targetSdkVersion} of {@link android.os.Build.VERSION_CODES#M} or later.' Upstream ota-updates.md: its supervisor 'cannot grant permissions to another app'.

### FUP1-07

**Runtime permissions with no touchscreen: upstream practice** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: Phase 2, Track B, Repository scaffold (device/provisioning)

- Plan: It exposes a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface.
- Finding: Upstream hit this exact problem on this hardware. It grants at USB install (its install-home step uses '-r -g'), by 'pm grant' over USB, or after a LAN update through its supervisor.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/voice.md
- Quote:

  > A Mirror has nothing to tap "Allow" on. An installation over USB grants it. ... With the USB cable instead: `adb shell pm grant dev.mirror.repurpose android.permission.RECORD_AUDIO`.

- Note: voice.md last commit 2026-11-18. getting-started.md (https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/getting-started.md): install-home 'installs it with `-r -g` (including runtime permission grants such as location and camera)'.

### FUP1-08

**First gate that proves our app can capture from the OV5640** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 21, 24 · affects: Phase 1, Phase 2, Phase 4, Risks, Track B, Track C

- Plan: Camera access to a third-party app. ... confirm your own app can open the OV5640 after the launcher is replaced. (p.24); Phase 1 ... Gate: real specs read off the device; nothing flashed. / Phase 2 - Glass host. ... load a placeholder page; set as default HOME. Gate: our engine renders full-screen at 1080x1920 and survives reboot. / Phase 1's reading tells you how far the frontier really is. (p.21)
- Finding: A third-party launcher replacement can open the camera on the factory image: upstream Mirror Home does, via the Camera1 API. But it deliberately picks the smallest preview size and the lowest frame rate, and its user guide calls this a 160x120 motion monitor. No fetched source shows any third-party app capturing at a size or rate usable for the Closet on stock firmware. In the plan no gate opens the camera from our app before Phase 4: Phase 1 is read-only and Phase 2 loads a placeholder page. Phase 1 cannot reveal the frontier; it is found only after the Mac-side Closet work. A capture check in Phase 2's gate (GeckoView capture in glass-host at the Closet's target size, fps logged) would surface it early.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/java/dev/mirror/repurpose/MotionDetectionManager.java
- Quote:

  > Camera opened = Camera.open(cameraId); ... Camera.Size selectedSize = smallestPreviewSize(parameters.getSupportedPreviewSizes()); ... Integer frameRate = lowestFrameRate(parameters.getSupportedPreviewFrameRates());

- Note: MotionDetectionManager.java last commit 2026-08-24. docs/user-guide.md (last commit 2026-12-07, https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/user-guide.md): 'its built-in camera can run a 160x120 local motion monitor. It compares luminance changes, immediately discards every frame'. The Phase 2 capture check is a suggestion, not a source claim.

- **Verifier:** upheld (medium confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/java/dev/mirror/repurpose/MotionDetectionManager.java

  > Camera opened = Camera.open(cameraId); ... Camera.Size selectedSize = smallestPreviewSize(parameters.getSupportedPreviewSizes()); ... Integer frameRate = lowestFrameRate(parameters.getSupportedPreviewFrameRates()); [docs/user-guide.md: "The IFC6309 MIRROR reports no ambient-light sensor, but its built-in camera can run a 160x120 local motion monitor."]

### FUP1-09

**Camera on the research image** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 24 · affects: Risks, Hardware table (camera), Phase 4

- Plan: Preview, photos, and software-encoded video are reported working on a research image with brightness/startup limits
- Finding: Confirmed, with limits the plan should carry. The research image needed a replacement camera userspace plus compatibility patches, so it is not the stock firmware this plan keeps. The camera was dark and noisy and sometimes failed to start. Software recording ran at about 23 fps, not 30, and the README says these results do not prove camera operation on the new firmware.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md
- Quote:

  > These fixes made the original research installation produce coherent preview and photos. ... Those results do not prove camera operation on the new firmware. The original research camera was dark/noisy and sometimes failed to start; software recording was roughly 23 fps rather than guaranteed 30 fps.

- Note: Repo pushed 2026-10-21; GitHub reports no licence. README: 'Its original kernel and replacement HY22 camera userspace disagree about sensor structure sizes, one ISP ioctl layout, sensor mode dimensions and UYVY/YUYV format.' The ~23 fps figure sits below the hardware table's '1080p30 cap' (p.11), which is the device lens's row.

### FUP1-10

**GeckoView camera capture API on this camera HAL** · gap-question · status `answered` · impact `plan-detail` · plan pp. 24 · affects: Phase 1, Phase 2, Phase 4, Risks

- Plan: confirm your own app can open the OV5640 after the launcher is replaced.
- Finding: Firefox's Android camera capture uses Camera2 only when libwebrtc's Camera2Enumerator.isSupported() is true. That check returns false if any camera reports INFO_SUPPORTED_HARDWARE_LEVEL_LEGACY, and capture then falls back to Camera1Enumerator. Camera1 is the API behind upstream's working motion monitor. Which branch runs here depends on the unit's Camera2 hardware level, which no fetched source reports; Phase 1's read-only pass could record it.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/main/dom/media/systemservices/android_video_capture/java/src/org/webrtc/videoengine/VideoCaptureDeviceInfoAndroid.java
- Quote:

  > if (Camera2Enumerator.isSupported(context)) { return createDeviceList(new Camera2Enumerator(context)); ... return createDeviceList(new Camera1Enumerator());

- Note: Read from Firefox main on 2026-12-07. A GeckoView release old enough to run on API 23 may carry different capture code. libwebrtc check (https://github.com/mozilla-firefox/firefox/blob/main/third_party/libwebrtc/sdk/android/api/org/webrtc/Camera2Enumerator.java): '== CameraCharacteristics.INFO_SUPPORTED_HARDWARE_LEVEL_LEGACY) { return false;'.

### FUP1-11

**Design canvas: the six boards exist** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 11, 26 · affects: Sources, Designs, CLAUDE.md, Repository scaffold (docs/design)

- Plan: Studio Mirror design canvas - the six boards. (p.26); Six boards are the visual spec for this build ... They live on the Studio Mirror design canvas; each name below opens its board. (p.11)
- Finding: The canvas behind the PDF link (title 'Studio Mirror Home View — 1080×1920') holds exactly six board files, matching the PDF's six #artboard- anchors: Main, Closet, Remote, AirPlayPhone, AirPlayHeadset and AirPlayPath. It is a typed Design-canvas artifact and private to the owner. Anyone not signed in as the owner, including a fresh agent session on another account, cannot open the PDF's Designs links.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa
- Quote:

  > "order": [ "Main.dc.html", "Closet.dc.html", "Remote.dc.html", "AirPlayPhone.dc.html", "AirPlayHeadset.dc.html", "AirPlayPath.dc.html" ]

- Note: Read on 2026-12-07 with the artifacts tools (get_artifact, list_files, read_file of project/canvas.json); version 1796694440-3849. canvas.json 'createdOnFiles' at 2026-12-05T16:00:00Z. get_artifact reports "read":"owner" and "link_fails_for":"everyone but the user". read_artifact does not serve typed artifacts; the boards are files under project/.

### FUP1-12

**Home view board** · pdf-claim · status `confirmed` · impact `none` · plan pp. 12 · affects: Designs, Phase 3

- Plan: Home view | 1080 x 1920 | 13 round icons in rows of 4, 5 and 4; a rail with Apps, Store and Settings; page dots; black background | Phase 3 | App lineup; Store and Settings screens are not drawn
- Finding: Confirmed. Main.dc.html is 1080x1920. It has 13 round 100px icons in rows of 4, 5 and 4 (rows at top 638.3px, 800px and 961.7px). There is a left rail with Apps, Store and Settings, page dots ('pages' prop, default 2), and a default background of #000. Both the Store and Settings rail links point back to Main.dc.html; no Store or Settings board exists.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Main
- Quote:

  > <a href="Main.dc.html" class="ti" aria-label="Store" style="top:60px"> ... <a href="Main.dc.html" class="ti" aria-label="Settings" style="top:112px"> ... "default":"Mirror (black)"

- Note: Interactive board. It also offers a 'Room preview' backdrop option (prop 'backdrop', options 'Mirror (black)' and 'Room preview'). canvas.json lists it at w 1080, h 1920.

### FUP1-13

**Home board's 13 sample apps vs the four preloaded apps** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 2, 14 · affects: Decisions table, Phase 3, Repository scaffold (apps/photos), Designs

- Plan: First-page app lineup | The 13 apps on the home view board are sample content (p.2); Preloaded apps ship inside the home bundle so they appear on boot: clock, weather, photos, calendar. The board's first page shows 13 sample apps; these four are built first (p.14)
- Finding: The board's 13 apps are Gallery, Music, Weather, Widgets / Clock, Fitness, Closet, Mindful, Podcasts / Notes, Calendar, Home, Tools. Clock, Weather and Calendar match three of the four preloaded apps. There is no 'Photos' icon; the nearest is 'Gallery', so the scaffold's apps/photos and the board disagree on the name. Closet is one of the 13 and links to the Closet board, so the 'sample' lineup already contains the Phase 4 app.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Main
- Quote:

  > <span class="lbl">Gallery</span> ... <span class="lbl">Clock</span> ... <a class="app" href="Closet.dc.html" aria-label="Open Closet"

- Note: Read 2026-12-07.

### FUP1-14

**Closet board** · pdf-claim · status `confirmed` · impact `none` · plan pp. 12 · affects: Designs, Phase 4, Phase 5

- Plan: Closet | 1080 x 1920 | Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order | Phases 4 and 5
- Finding: Confirmed. Closet.dc.html is 1080x1920 and frames a 'Live camera view' area. It has four categories of four items: Dresses (Wrap, Slip, Shirt, Knit), Tops (Tee, Tank, Blouse, Knit), Bottoms (Trouser, Jean, Short, Skirt) and Shoes (Sneaker, Boot, Flat, Sandal). There are five colours (Black, Navy, Sage, Clay, Bone), sizes XS to XL, and 'Bring It to Me' and 'Order' buttons. A 'Camera on' indicator is also drawn.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Closet
- Quote:

  > Live camera view ... const sizeList = ['XS','S','M','L','XL']; ... Bring It to Me ... Order

- Note: Interactive board. Its default state is Dresses / Wrap Dress / Black / size index 2 (M); visual-regression baselines must use that state.

### FUP1-15

**Closet placeholders [YOUR STORE] and [PRICE]** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 2, 12 · affects: Decisions table, Designs, Phase 5

- Plan: Store behind Closet | The board carries [YOUR STORE] and [PRICE] placeholders | Open | Your pick, before Phase 5 (p.2); Still open: [YOUR STORE] and [PRICE] (p.12)
- Finding: The live board carries only [PRICE], as the Closet's itemPrice. No '[YOUR STORE]' text appears on any of the six live boards; the only store element is the home rail's 'Store' button, which has no screen. The PDF's 7 Dec snapshot may differ, but the PDF makes the live boards the source of truth. The store decision stays open, but the Decisions table's wording is wrong.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Closet
- Quote:

  > itemPrice: '[PRICE]',

- Note: All six project/*.dc.html files were read on 2026-12-07.

### FUP1-16

**Phone remote board** · pdf-claim · status `confirmed` · impact `none` · plan pp. 13 · affects: Designs, Phase 3

- Plan: Phone remote | 390 x 844 | Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume | Phase 3 | Pairing screen is not drawn
- Finding: Confirmed. Remote.dc.html is 390x844. It draws a 'Studio Mirror' selector and a 'Connected' label, a touch surface ('Swipe to move · tap to select'), Back, Home, 'Play or pause' and Voice buttons, 'Open Closet', and Volume down/up. Only the connected state is drawn; no pairing or QR screen exists.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Remote
- Quote:

  > Connected ... Swipe to move · tap to select ... aria-label="Play or pause" ... aria-label="Voice" ... Open Closet

- Note: canvas.json lists it at w 390, h 844.

### FUP1-17

**AirPlay iPhone board** · pdf-claim · status `confirmed` · impact `none` · plan pp. 13 · affects: Designs, AirPlay route

- Plan: AirPlay: iPhone | 1080 x 1920 | Where an iPhone's screen lands: an 883 x 1920 strip | AirPlay test | Receiver untested
- Finding: Confirmed. AirPlayPhone.dc.html is 1080x1920. It scales a phone screen (props default 1206 x 2622) to fit the panel and prints the size. With the defaults its script gives round(1206 x 1920/2622) = 883, so 883 x 1920. The board itself marks the figure untested.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPhone
- Quote:

  > "screenWidth":{"editor":"int","default":1206 ... "screenHeight":{"editor":"int","default":2622 ... Fit-to-panel math. Untested on the mirror.

- Note: 883 x 1920 is computed at render time by the board's script (feedSize); it is not stored as text.

### FUP1-18

**AirPlay Vision Pro board** · pdf-claim · status `confirmed` · impact `none` · plan pp. 13 · affects: Designs, AirPlay route

- Plan: AirPlay: Vision Pro | 1080 x 1920 | Where a Vision Pro view lands: a 1080 x 608 band | AirPlay test | 16:9 feed is assumed
- Finding: Confirmed. AirPlayHeadset.dc.html is 1080x1920. Its default feed of 1920 x 1080 scales to 1080 x 607.5, which its script rounds to 608. The board states the 16:9 assumption.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayHeadset
- Quote:

  > 16:9 is assumed. Apple states only “up to 1080p”. Untested on the mirror.

- Note: Props viewWidth default 1920 and viewHeight default 1080.

### FUP1-19

**AirPlay signal-path board** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 13 · affects: AirPlay route, Designs

- Plan: AirPlay: signal path | 1080 x 1500 | Apple device, receiver app, panel, and the five checks | AirPlay test | Checks not yet run
- Finding: Confirmed: 1080x1500, showing Apple device, then 'Receiver app on the mirror', then 'Mirror panel, 1080 × 1920', plus a five-item 'Test on the mirror first' list. The board's checks are worded differently from the p.18 gate. Check 1 says 'installs on Android 6.0.1 over ADB' where p.18 says 'installs and opens'. Check 2 names 'iPhone and on Vision Pro'. Check 4 drops 'at 1080p and 30 fps'. Its background is #0f1012, not pure black; it is a diagram, not a mirror screen.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-AirPlayPath
- Quote:

  > The receiver app installs on Android 6.0.1 over ADB. ... The mirror shows up in the mirroring list on iPhone and on Vision Pro. ... Motion stays smooth on the Snapdragon 410E.

- Note: Board footer: 'Apple device behaviour checked against Apple Support pages on 6 Dec 2026.'

### FUP1-20

**Board sizes vs the 1080x1920 rules** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 13, 21, 23 · affects: CLAUDE.md, Testing and audit strategy, Repository scaffold (tooling/visual-regression, docs/design, remote/), Phase 0, Phase 6

- Plan: Screens are built to the design boards exported in docs/design/ (PNG at 1080x1920). (p.23); Snapshot the home view and every app at 1080x1920 ... The first baselines are the design boards, exported at 1080x1920. (p.21); Native pixels. Boards are drawn at 1080 x 1920 (p.13)
- Finding: Four of the six boards are 1080x1920, but the phone remote is 390x844 and the AirPlay signal path is 1080x1500. So CLAUDE.md's 'PNG at 1080x1920' and the 'every app at 1080x1920' snapshot rule cannot cover all six. The remote PWA needs its own 390x844 baseline and viewport in tooling/visual-regression and docs/design. The signal-path board is a diagram that ships no screen.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa
- Quote:

  > "Remote.dc.html": { "x": 2480, "y": 0, "w": 390, "h": 844, ... "AirPlayPath.dc.html": { "x": 2480, "y": 2360, "w": 1080, "h": 1500,

- Note: Sizes from project/canvas.json, read 2026-12-07.

- **Verifier:** upheld (high confidence).
  Source: https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa

  > project/canvas.json: "Main.dc.html": {"w": 1080, "h": 1920}, "Closet.dc.html": {"w": 1080, "h": 1920}, "Remote.dc.html": { "x": 2480, "y": 0, "w": 390, "h": 844, "title": "Phone remote" }, "AirPlayPhone.dc.html": {"w": 1080, "h": 1920}, "AirPlayHeadset.dc.html": {"w": 1080, "h": 1920}, "AirPlayPath.dc.html": { "x": 2480, "y": 2360, "w": 1080, "h": 1500, "title": "AirPlay route — signal path and open tests" }

### FUP1-21

**Can the canvas export boards as PNG** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21, 23 · affects: Repository scaffold (docs/design), Testing and audit strategy, Phase 0

- Plan: The first baselines are the design boards, exported at 1080x1920.
- Finding: The canvas type's own reference confirms the canvas has PNG and PDF exports. It does not say whether one board can be exported alone at 1:1 native pixels (1080x1920, 390x844, 1080x1500), so producing docs/design/ PNGs at exact size is unverified (see notFound).
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa
- Quote:

  > It draws a 640×112 card that opens the artifact, and PNG and PDF exports leave it out.

- Note: Quote is from the canvas type's file artifact-type/reference/make-from-this.md, read 2026-12-07. The type's SKILL.md names only 'Share › Export › Send to' for other apps and documents no export size option.

### FUP1-22

**Board file format (rendering outside the canvas)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 23 · affects: Repository scaffold (docs/design, tooling/visual-regression), Testing and audit strategy, Phase 0

- Plan: Screens are built to the design boards exported in docs/design/ (PNG at 1080x1920). Compare against them; do not restyle from memory.
- Finding: Each board is a Design Component page (.dc.html), not plain HTML. It loads the canvas runtime (./support.js), wraps its markup in <x-dc>, fills {{hole}} bindings from a 'class Component extends DCLogic' script, and declares props. A PNG baseline must therefore come from the canvas's own export or a render that includes its runtime. Main and Closet have a 'backdrop' prop (default 'Mirror (black)', option 'Room preview') and Main a 'pages' prop (default 2), so exports must pin these defaults.
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Main
- Quote:

  > <script src="./support.js"></script> ... "backdrop":{"editor":"enum","options":["Mirror (black)","Room preview"],"default":"Mirror (black)" ... class Component extends DCLogic {

- Note: Read 2026-12-07.

### FUP1-23

**Font specified by the boards** · gap-question · status `answered` · impact `plan-detail` · plan pp. 23 · affects: Repository scaffold (packages/ui), Phase 0, Designs, Engineering principles (Local-first)

- Plan: Screens are built to the design boards exported in docs/design/ (PNG at 1080x1920). Compare against them; do not restyle from memory.
- Finding: Every board sets font-family 'Inter, system-ui, sans-serif' and loads Inter from Google Fonts: weight 500 on Main, 500/600/700 on Closet, 500/600 on Remote and the AirPlay boards. The UI font is therefore fixed by the boards, not the brief (re WEB-29). To stay local-first, packages/ui should bundle Inter rather than fetch fonts.googleapis.com at runtime on the device (inference).
- Source (1-primary): https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa#artboard-Main
- Quote:

  > <link href="https://fonts.googleapis.com/css2?family=Inter:wght@500&amp;display=swap" rel="stylesheet"> ... font-family:Inter,system-ui,sans-serif

- Note: Inter's licence was not checked here.

### FUP1-24

**Is a weather proxy needed: NWS CORS** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14 · affects: Track D, Phase 3, Repository scaffold (services/weather-proxy), Engineering principles (one weather client), End-to-end run and deploy flow

- Plan: For weather, use the US National Weather Service API (api.weather.gov), the authoritative government feed, behind our weather-proxy service so we cache and normalize it.
- Finding: api.weather.gov allows cross-origin calls from any origin. A GET to /points returned 'access-control-allow-origin: *', and the preflight allows GET with the API-Key and User-Agent request headers. A forecast call with Origin 'resource://android' and a Firefox-for-Android-style User-Agent returned 200 with the same header. Responses carry public Cache-Control: 64274 s on /points and 3600 s on the forecast. The web app in GeckoView can therefore call NWS directly and lean on HTTP caching, with normalising in the shared weather client. That makes weather-proxy optional, and Phase 3's 'weather live' gate would need no always-on server.
- Source (1-primary): https://api.weather.gov/points/39.7456,-97.0892
- Quote:

  > access-control-allow-origin: * ... access-control-allow-methods: GET ... access-control-allow-headers: API-Key, User-Agent

- Note: Response headers read with curl on 2026-12-08 04:13 UTC (evening of 7 Dec, US time). Forecast call tested: https://api.weather.gov/gridpoints/TOP/32,81/forecast ('HTTP/2 200', 'access-control-allow-origin: *', 'cache-control: public, max-age=3600, s-maxage=3600'). Headers can change without notice.

- **Verifier:** not upheld (high confidence). The main point holds but the cache figures need restating. In this task, GET /points/39.7456,-97.0892 returned 200 with 'access-control-allow-origin: *' and 'cache-control: public, max-age=63174, s-maxage=86400'. The OPTIONS preflight returned 'access-control-allow-methods: GET', 'access-control-allow-headers: API-Key, User-Agent' and 'access-control-allow-origin: *'. The forecast (gridpoints/TOP/32,81), requested with Origin 'resource://android' and a Firefox-for-Android User-Agent, returned 200 with ACAO * and 'cache-control: public, max-age=2776, s-maxage=3600'. max-age counts down to a fixed Expires time, so '64274 s' and '3600 s' were true only at one moment. The fixed values are s-maxage 86400 (points) and 3600 (forecast), and a browser cache in GeckoView uses the shorter max-age. The NWS docs say the API 'was designed with a cache-friendly approach that expires content based upon the information life cycle'. They favour direct calls: 'Proxies are more likely to reach the limit, whereas requests directly from clients are not likely.' But they also say the User-Agent requirement 'will be replaced with an API key in the future', which would put a key in the web bundle. So weather-proxy is optional today and stays the fallback if keys arrive.
  Source: https://api.weather.gov/points/39.7456,-97.0892

  > HTTP/2 200 / access-control-allow-origin: * / cache-control: public, max-age=63174, s-maxage=86400 ; preflight: access-control-allow-methods: GET / access-control-allow-headers: API-Key, User-Agent / access-control-allow-origin: * ; forecast: HTTP/2 200 / access-control-allow-origin: * / cache-control: public, max-age=2776, s-maxage=3600

### FUP1-25

**Can page fetch set User-Agent in Gecko** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track D, Phase 3

- Plan: behind our weather-proxy service so we cache and normalize it.
- Finding: MDN says User-Agent is no longer a forbidden request header and notes only Chrome as dropping it from fetch. Page code in Gecko may therefore set it, and NWS's preflight allows it (FUP1-24). The page names no Firefox version, so confirm this in the pinned GeckoView.
- Source (1-primary): https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header
- Quote:

  > The User-Agent header used to be forbidden, but no longer is. However, Chrome still silently drops the header from Fetch requests (see Chromium bug 571722).

- Note: Page last modified May 7, 2026.

### FUP1-26

**Host-level User-Agent in GeckoView** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Phase 2, Track B, Track D

- Plan: behind our weather-proxy service so we cache and normalize it.
- Finding: GeckoView lets the host override the session user agent (GeckoSessionSettings.Builder.userAgentOverride). glass-host can therefore send one identifying User-Agent on every request with no page code, meeting NWS's identification rule even if page-level header setting were unavailable.
- Source (1-primary): https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoSessionSettings.Builder.html
- Quote:

  > Override the user agent.

- Note: Javadoc for mozilla-central (current).

### FUP1-27

**NWS terms for direct client calls** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9, 14 · affects: Track D, Phase 3, Engineering principles (No secrets in the repo)

- Plan: behind our weather-proxy service so we cache and normalize it. (p.14); No secrets in the repo; owner-signed builds. Keys live outside version control. (p.9)
- Finding: NWS requires a User-Agent that identifies the application. It needs no key today but says an API key will replace this in future, and it describes the API as cache-friendly. If the web app calls NWS directly and a key arrives, the key would sit on the device or in the bundle. That argues for keeping weather-proxy as a documented fallback rather than deleting it.
- Source (1-primary): https://www.weather.gov/documentation/services-web-api
- Quote:

  > A User Agent is required to identify your application. ... This will be replaced with an API key in the future. ... The API was designed with a cache-friendly approach that expires content based upon the information life cycle.

- Note: Page 'Updated 3/24/2026'. BAK-03 already covered the User-Agent requirement.

### FUP1-28

**Precedent: weather fetched and cached on the unit** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Track D, Phase 3

- Plan: behind our weather-proxy service so we cache and normalize it.
- Finding: On this hardware, upstream Mirror Home gets weather with no server: it calls Open-Meteo from the device and keeps its own cache file in app storage.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/java/dev/mirror/repurpose/WeatherProvider.java
- Quote:

  > cacheFile = new File(this.context.getFilesDir(), "weather-cache.json"); ... "https://geocoding-api.open-meteo.com/v1/search?language=en&format=json&count="

- Note: WeatherProvider.java last commit 2026-10-05. Upstream uses Open-Meteo, not NWS.

### FUP1-29

**Production host for the Python services** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 7, 9, 18 · affects: Track D, Phase 4, Phase 5, End-to-end run and deploy flow, Engineering principles, Decisions table

- Plan: # backend, each a deployable unit (p.7); Services run locally via Docker. No device needed. (p.18); Local-first, cloud-optional. ... The device works with no internet beyond those. / No secrets in the repo; owner-signed builds. Keys live outside version control. (p.9)
- Finding: The plan names a dev host (Docker on the Mac) but no production host for weather-proxy, catalog or tryon. No source can settle this: it is an owner decision (home server, the Mac, or cloud). The answer decides where the render-provider key lives and whether 'local-first' holds. If NWS is called directly (FUP1-24 to FUP1-26), the first service that needs an always-on host is catalog (Phase 4 wardrobe browse, unless it ships as static data), then the Tier 2 render proxy (Phase 5).
- Source (none): (none)
- Quote:

  > (none)

- Note: Owner decision needed; it belongs in the Decisions table. FUP1-30 gives upstream's precedent.

- **Verifier:** upheld (high confidence).
  Source: /Users/siddaksingh/Desktop/coding_projects/studio-revival/docs/build-plan.pdf

  > (p.18) 1. Develop (Mac). ... Track C runs pose/overlay against the Mac webcam. Services run locally via Docker. No device needed. (p.7) services/ # backend, each a deployable unit (p.9) Backend services | Python (FastAPI) | Catalog, weather proxy, render proxy; quick to build, clean OpenAPI

### FUP1-30

**Precedent: where upstream runs off-device compute** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9 · affects: Track D, Engineering principles, End-to-end run and deploy flow

- Plan: Local-first, cloud-optional.
- Finding: Upstream puts off-device work on a computer the owner runs at home (its 'companion'), behind a switch that is off by default; everything else stays on the Mirror. That is a precedent for hosting the plan's Python services on an owner-run home machine rather than the cloud, consistent with local-first.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/voice.md
- Quote:

  > A Mirror can also be asked for anything else, which a computer of yours then works out: that is [the assistant]\(assistant.md), a separate switch that is off unless you turn it on.

- Note: voice.md last commit 2026-11-18. The repo tree lists companion/deploy/install.sh and companion/deploy/mirror-companion.service; their contents were not read.

### FUP1-31

**Upstream OTA supervisor: what it actually does** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 9, 18, 21 · affects: Phase 6, Engineering principles, End-to-end run and deploy flow (step 7), CLAUDE.md

- Plan: Ship new versions through the OTA supervisor, which accepts only release-signed builds, health-checks them, and rolls back on failure. (p.18); OTA accepts only release-signed builds and rolls back on a failed health check, so a bad push cannot brick the unit. (p.9); Phase 6 ... Gate: a bad build cannot brick the unit. (p.21)
- Finding: Upstream's supervisor does all three, but only for upstream's own Home package signed with the supervisor's key. It is a separate device-owner app that stays alive while Home is replaced. It cannot update itself over the LAN, only through physical ADB, which is what keeps a bad push from removing rollback. It does not set default HOME. 'The OTA supervisor' in the plan therefore cannot carry glass-host as it is (FUP1-32).
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/ota-updates.md
- Quote:

  > The supervisor accepts only `dev.mirror.repurpose` APKs signed by the same release certificate as the supervisor. ... After PackageInstaller succeeds, the supervisor starts Mirror Home and requires both the expected package version and `/api/v1/status` response. A failed health check triggers an in-place, data-preserving downgrade using Android 6's guarded rollback install flag.

- Note: ota-updates.md last commit 2026-12-07T17:30:44Z. Same page: 'Mirror OTA Supervisor is a small, separate Android device-owner application. It remains alive while Mirror Home is replaced, so a broken HOME release cannot remove the update or rollback channel.'; 'The supervisor deliberately cannot update itself over LAN.'; 'The supervisor does not select default HOME.'

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/ota-updates.md

  > The supervisor does not select default HOME. Mirror OTA Supervisor is a small, separate Android device-owner application. It remains alive while Mirror Home is replaced ... The supervisor accepts only `dev.mirror.repurpose` APKs signed by the same release certificate as the supervisor. ... After PackageInstaller succeeds, the supervisor starts Mirror Home and requires both the expected package version and `/api/v1/status` response. A failed health check triggers an in-place, data-preserving downgrade using Android 6's guarded rollback install flag. ... The supervisor deliberately cannot update itself over LAN. ... changing it requires a same-certificate APK installed through physical ADB. This prevents a defective supervisor update from removing the only rollback authority.

### FUP1-32

**Can upstream's supervisor ship glass-host** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6 · affects: Phase 6, Phase 2, Track B, Repository scaffold (device/provisioning)

- Plan: lululemon-mirror-repurpose ships a full replacement home app, phone web controls, and signed OTA with rollback (Apache-2.0).
- Finding: Not unmodified. The supervisor's target package is a compile-time constant (dev.mirror.repurpose), and its install session pins that package. To ship glass-host, Phase 6 must either fork the supervisor (Apache-2.0) to accept our package, signing key and health endpoint, or build its own device-owner updater. Either way it needs the single device-owner slot (FUP1-35). Once upstream's Mirror Home is no longer HOME, its supervisor has nothing to update.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/ota-updater/src/main/java/dev/mirror/repurpose/updater/OtaConstants.java
- Quote:

  > static final String HOME_PACKAGE = "dev.mirror.repurpose";

- Note: OtaManager.java: 'parameters.setAppPackageName(OtaConstants.HOME_PACKAGE);'. Repo licence Apache-2.0 per the GitHub API; last pushed 2026-12-07.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/ota-updater/src/main/java/dev/mirror/repurpose/updater/OtaConstants.java

  > static final String HOME_PACKAGE = "dev.mirror.repurpose"; [OtaManager.java: parameters.setAppPackageName(OtaConstants.HOME_PACKAGE); ... "http://127.0.0.1:8787/api/v1/status"]

### FUP1-33

**What 'health check' means for a third-party HOME** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: Phase 6, Phase 0, Track B

- Plan: health-checks them, and rolls back on failure.
- Finding: Upstream's health check is an HTTP GET to Home's own status API on loopback port 8787, plus a check of the expected package version. For glass-host the equivalent is a status endpoint the host serves (e.g. a Capability API health call) that the updater polls after install. That endpoint belongs in the Phase 0 contracts.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/ota-updater/src/main/java/dev/mirror/repurpose/updater/OtaManager.java
- Quote:

  > "http://127.0.0.1:8787/api/v1/status").openConnection();

- Note: Read 2026-12-07.

### FUP1-34

**Silent install for a non-root app on API 23** · gap-question · status `answered` · impact `plan-changing` · plan pp. 18 · affects: Phase 2, Phase 6, Track B, Repository scaffold (device/provisioning)

- Plan: Ship new versions through the OTA supervisor, which accepts only release-signed builds, health-checks them, and rolls back on failure.
- Finding: On API 23 a non-root app can install and uninstall silently only as device owner, through PackageInstaller, with no user interaction and no Google account. Enrolment is 'adb shell dpm set-device-owner <component>'. This is the route a glass-host updater needs, and it belongs in Phase 2 provisioning.
- Source (1-primary): https://developer.android.com/about/versions/marshmallow/android-6.0
- Quote:

  > A Device Owner can now silently install and uninstall applications using the PackageInstaller APIs, independent of Google Play for Work. You can now provision devices through a Device Owner that fetches and installs apps without user interaction.

- Note: adb page (https://developer.android.com/tools/adb): 'set-device-owner [options] component | Set component as active admin and its package as device owner.'

- **Verifier:** upheld (high confidence).
  Source: https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/services/core/java/com/android/server/pm/PackageInstallerSession.java

  > // waived if the installer is the device owner. ... mIsInstallerDeviceOwner = (dpm != null) && dpm.isDeviceOwnerApp(installerPackageName); if ((mPm.checkUidPermission(android.Manifest.permission.INSTALL_PACKAGES, installerUid) == PackageManager.PERMISSION_GRANTED) || (installerUid == Process.ROOT_UID) || mIsInstallerDeviceOwner) { mPermissionsAccepted = true; [core/res/AndroidManifest.xml 6.0.1: INSTALL_PACKAGES and DELETE_PACKAGES are protectionLevel="signature|privileged"; Android 6.0 changes page: "A Device Owner can now silently install and uninstall applications using the PackageInstaller APIs, independent of Google Play for Work."]

### FUP1-35

**One device owner, and enrolment preconditions** · gap-question · status `answered` · impact `plan-changing` · plan pp. 21 · affects: Phase 2, Phase 6, Decisions table, Risks

- Plan: Phase 6 - Harden. ... OTA with rollback ... Gate: a bad build cannot brick the unit.
- Finding: Android 6.0.1 allows a single device owner, and adb can set it after setup only when the unit has no accounts and no extra users. So glass-host's updater and upstream's supervisor cannot both be device owner, and the choice must be made before Phase 2 provisioning. Enrolment also fails if the unit carries an account; upstream says to stop rather than remove accounts, users or setup state.
- Source (1-primary): https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/services/devicepolicy/java/com/android/server/devicepolicy/DevicePolicyManagerService.java
- Quote:

  > The device owner can only be set before the setup phase of the primary user has completed, except for adb if no accounts or additional users are present on the device. ... if (mDeviceOwner != null && mDeviceOwner.hasDeviceOwner()) { throw new IllegalStateException("Trying to set the device owner, but device owner "

- Note: Upstream ota-updates.md step 1 expects 'no conflicting owner'; step 4 says 'do not clear setup state, remove accounts/users, or factory-reset to force enrollment.'

- **Verifier:** upheld (high confidence).
  Source: https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/services/devicepolicy/java/com/android/server/devicepolicy/DevicePolicyManagerService.java

  > The device owner can only be set before the setup phase of the primary user has completed, except for adb if no accounts or additional users are present on the device. */ private void enforceCanSetDeviceOwner() { if (mDeviceOwner != null && mDeviceOwner.hasDeviceOwner()) { throw new IllegalStateException("Trying to set the device owner, but device owner " + "is already set."); } ... "Not allowed to set the device owner because there " + "are already some accounts on the device"

### FUP1-36

**Version-code downgrade (rollback) on API 23** · gap-question · status `answered` · impact `plan-detail` · plan pp. 9 · affects: Phase 6, Track B

- Plan: OTA accepts only release-signed builds and rolls back on a failed health check, so a bad push cannot brick the unit.
- Finding: Downgrade rollback works on API 23. 'pm install -d' allows a version-code downgrade, and in AOSP 6.0.1 the INSTALL_ALLOW_DOWNGRADE flag simply skips the downgrade check, with no debuggable-build condition (grep for IS_DEBUGGABLE / downgradePermitted found none). On the device-owner PackageInstaller path, upstream sets that flag on the hidden SessionParams.installFlags field by reflection; this is the 'guarded rollback install flag' its docs mention.
- Source (1-primary): https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/services/core/java/com/android/server/pm/PackageManagerService.java
- Quote:

  > if ((installFlags & PackageManager.INSTALL_ALLOW_DOWNGRADE) == 0) { ... checkDowngrade(pkg, pkgLite);

- Note: adb page: '`-d`: Allow version code downgrade.' Upstream OtaManager.java: 'private static final int INSTALL_ALLOW_DOWNGRADE = 0x00000080;' and 'Field installFlags = PackageInstaller.SessionParams.class.getField("installFlags");'. AOSP 6.0.1 PackageInstallerService strips INSTALL_FROM_ADB and INSTALL_ALL_USERS for non-shell callers, not INSTALL_ALLOW_DOWNGRADE.

### FUP1-37

**Setting default HOME with no touchscreen** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: Phase 2, End-to-end run and deploy flow (step 5), Repository scaffold (device/provisioning)

- Plan: install the glass-host APK; set it as Android's default HOME via the sanctioned flow.
- Finding: Upstream sets HOME through the stock HOME settings screen or chooser, driven by scrcpy over authorized ADB because there is no touchscreen. It warns against newer 'set-home-activity' recipes on Android 6. A device-owner app has a cleaner option on API 23: addPersistentPreferredActivity pins a default handler that survives preference resets.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/getting-started.md
- Quote:

  > For no-touchscreen input, close any OTG session and use ordinary authorized scrcpy from a second terminal ... Do not substitute a modern Android `set-home-activity` recipe for this Android 6 workflow.

- Note: AOSP 6.0.1 DevicePolicyManager.java javadoc (https://github.com/aosp-mirror/platform_frameworks_base/blob/android-6.0.1_r1/core/java/android/app/admin/DevicePolicyManager.java): 'handler even if the set of potential event handlers for the intent filter changes and if the intent preferences are reset.' and 'The calling device admin must be a profile owner or device owner. If it is not, a security exception will be thrown.'

### FUP1-38

**Install-time memory pressure on this unit** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21 · affects: Phase 2, Phase 6, Risks

- Plan: Gate: a bad build cannot brick the unit.
- Finding: On this unit Android 6 compiles a whole app at install, and memory runs short. Upstream saw its supervisor killed during Home installs, and with voice listening an update starved the system. Upstream's fixes were to cut Mirror Home to a fifth of its compile size and pause the recognizer during installs. A glass-host APK that bundles GeckoView should have its install-time memory measured in Phase 2, and the updater should pause heavy processes during installs.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/ota-updates.md
- Quote:

  > Android may stop the supervisor's process while the update is installed, because memory is short at that moment: Android 6 compiles the whole app as it installs it.

- Note: voice.md: 'a Mirror with voice listening has too little memory left for that: an update ran one so short that Android stopped the factory launcher and the OTA supervisor, and restarted Mirror Home four times, in the 44 seconds before the update went in.' The GeckoView APK's own size and compile cost were not measured in any source here.

### FUP1-39

**Web Speech recognition in GeckoView** · gap-question · status `answered` · impact `plan-changing` · plan pp. 11 · affects: Phase 0, Track A, Track B, Hardware table

- Plan: Mics (2-mic array + CX20921) | far-field voice | wake + voice commands on the home view
- Finding: MDN's compat data marks SpeechRecognition as unsupported in Firefox for Android; Firefox desktop has it from version 160. BCD has no separate GeckoView entry, so Firefox for Android is the closest data point. The web layer should not count on Web Speech recognition. 'Wake + voice commands' needs a native recognizer (as upstream uses) or a WASM one, reached through the Capability API.
- Source (1-primary): https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json
- Quote:

  > "firefox_android": { "version_added": false, "impl_url": "https://bugzil.la/1244242" }

- Note: api/SpeechRecognition.json last commit 2026-11-09.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json

  > "firefox": [ { "version_added": "160" }, { "prefix": "webkit", "version_added": "160" } ], "firefox_android": { "version_added": false, "impl_url": "https://bugzil.la/1244242" }

### FUP1-40

**On-device voice engine proven on Gen 1** · gap-question · status `answered` · impact `plan-changing` · plan pp. 11 · affects: Phase 0, Phase 3, Track B, Hardware table, Risks

- Plan: wake + voice commands on the home view (p.11); camera and mic are privacy-sensitive, so they are consumed on-device by Track C and never leave the unit except for the one optional cloud render the user explicitly triggers. (p.11)
- Finding: An engine that meets the privacy rule is already proven on this hardware. Upstream runs wake phrase plus commands fully on-device with Vosk, in its own process, on a first-generation Mirror. The model loads in about 5 s and uses about 125 MB of the 930 MB of RAM; listening costs about half of one core. The dashboard and background video lost no frames, and no sound leaves the unit. These figures were measured beside upstream's native dashboard, not a GeckoView UI, so the headroom left beside GeckoView is unmeasured.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/voice.md
- Quote:

  > Speech is recognised on the Mirror itself, by the open-source [Vosk](https://alphacephei.com/vosk/) recogniser. No sound leaves the Mirror, none is stored, and nothing listens until you switch voice on. ... On a first-generation Mirror it loads its model in about five seconds, holds about 125 MB of the 930 MB of memory, and uses about half of one of the four processor cores for as long as it listens

- Note: voice.md last commit 2026-11-18. Upstream android/mirror-home/build.gradle: 'implementation "com.alphacephei:vosk-android:0.3.75@aar"' with minSdk 23; model vosk-model-small-en-us-0.15 (voice.md: 'It is 39 MB').

- **Verifier:** not upheld (high confidence). The figures are confirmed. Upstream recognises the wake phrase and commands on the Mirror with Vosk, in a process of its own. On a first-generation Mirror the model loads in about 5 s and holds about 125 MB of the 930 MB of memory. Listening uses about half of one of the four cores. The dashboard and its background video lost no frame, and no sound leaves the Mirror for these commands. One detail is wrong: upstream's dashboard is not native. Mirror Home shows a 'configurable web dashboard' in the stock Android WebView (MainActivity.java: 'webDashboard = new WebView(this);'), with Media3 video on a native surface under or over that WebView. So the measurements were taken beside a page in the system WebView plus hardware video, not beside a GeckoView UI, and the headroom beside GeckoView is still unmeasured. Scope note: upstream's separate opt-in assistant does send the sound of non-command requests to the owner's computer.
  Source: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/architecture.md

  > Mirror Home owns all user-facing behavior: - full-screen portrait dashboard - clock, status, and configurable web dashboard ... A single Media3 player switches serially between the ambient file and presentation media, attaching to the appropriate native surface under or over the transparent widget WebView.

### FUP1-41

**Vosk licence, model and Android minimum** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Voice (no phase yet), Engineering principles (Reproducible and lean)

- Plan: far-field voice / wake + voice commands on the home view
- Finding: Vosk's small US-English model is Apache 2.0, about 40 MB, and its makers describe it as for Android and Raspberry Pi. The Vosk library is Apache-2.0 and its Android module declares minSdkVersion 21, below the unit's API 23.
- Source (1-primary): https://alphacephei.com/vosk/models
- Quote:

  > 40M | 9.85 (librispeech test-clean) 10.38 (tedlium) | Lightweight wideband model for Android and RPi | Apache 2.0

- Note: https://github.com/alphacep/vosk-api/blob/master/android/lib/build.gradle: 'minSdkVersion 21'; vosk-api licence Apache-2.0 per the GitHub API, last pushed 2026-12-02. The models page also lists AGPL, GPL and CC-BY-NC-SA models, so check the licence per model.

### FUP1-42

**Picovoice Porcupine on Android 6** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Voice (no phase yet), Risks

- Plan: far-field voice / wake + voice commands on the home view
- Finding: Porcupine's Android SDK supports Android 5.0+ (API 21+) and needs an AccessKey from Picovoice Console; its setup adds the INTERNET permission. Neither fetched page states free-tier or offline AccessKey terms, so its fit with 'never leave the unit' and with personal use is unconfirmed.
- Source (1-primary): https://picovoice.ai/docs/quick-start/porcupine-android/
- Quote:

  > Android (5.0+, API 21+) ... Signup or Login to [Picovoice Console](https://console.picovoice.ai/) to get your `AccessKey`.

- Note: Page undated ('© 2019-2026 Picovoice Inc.'). Repo licence Apache-2.0 per the GitHub API; binding/android/Porcupine/porcupine/build.gradle 'minSdkVersion 21'.

### FUP1-43

**openWakeWord as a wake-word option** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Voice (no phase yet)

- Plan: far-field voice / wake + voice commands on the home view
- Finding: openWakeWord's code is Apache-2.0, but its bundled pre-trained models are CC BY-NC-SA 4.0 (non-commercial). It is a Python library whose install notes cover Linux and Windows, with no Android build documented and only an unofficial C++ port. It is not a ready Android 6 option.
- Source (1-primary): https://github.com/dscripka/openWakeWord/blob/main/README.md
- Quote:

  > All of the code in this repository is licensed under the **Apache 2.0** license. All of the included pre-trained models are licensed under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/) license

- Note: Last pushed 2025-12-30. README: 'there isn't an official C++ implementation of the full openWakeWord library.'

### FUP1-44

**whisper.cpp as a speech-to-text option** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Voice (no phase yet)

- Plan: far-field voice / wake + voice commands on the home view
- Finding: whisper.cpp (MIT) ships an Android example whose app and library modules both set minSdk 26, above the unit's API 23, so the example is not a drop-in for Android 6. Whether the core library builds for API 23 was not checked.
- Source (1-primary): https://github.com/ggml-org/whisper.cpp/blob/master/examples/whisper.android/lib/build.gradle
- Quote:

  > minSdk 26

- Note: Repo last pushed 2026-12-07; examples/whisper.android/app/build.gradle also sets 'minSdk 26'.

### FUP1-45

**Which phase builds voice** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 11, 13 · affects: Phase 0, Phase 3, Hardware table, Designs (Remote Voice button), Decisions table

- Plan: far-field voice / wake + voice commands on the home view / UI feedback, media, voice responses (p.11); Touch surface; Back, Home, Play/pause and Voice (p.13)
- Finding: No phase or gate in the plan builds voice, yet the hardware table and the remote board's Voice button both promise it. No source can assign the phase: it is an owner decision. The evidence (FUP1-39, FUP1-40) points to a native recognizer in glass-host behind the Capability API. That shapes the Phase 0 contract (a voice-intent capability, not only a raw mic stream) even if voice ships after Phase 3.
- Source (none): (none)
- Quote:

  > (none)

- Note: Speech output for 'voice responses' was not researched. Upstream voice.md says 'The Mirror never speaks.'

- **Verifier:** not upheld (medium confidence). Partly wrong. The plan does schedule the remote's Voice control. Its Designs table lists the phone remote board (390 x 844: Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume) as built in Phase 3, and Phase 3 builds the home view and phone remote 'to their boards'. The board itself is only a mic-icon button labelled 'Voice' with no defined behaviour, and nothing says whether it uses the phone's mic or the mirror's. What no phase text or gate covers is the function behind the button. The hardware table's 'wake + voice commands on the home view' (2-mic array + CX20921) appears in no phase, and Phase 3's gate ('usable home view driven entirely from the phone') does not test voice. So Phase 3 would ship a Voice button with no defined capability. The owner still has to decide what it does, which mic it uses, and when the on-mirror recognizer ships.
  Source: /Users/siddaksingh/Desktop/coding_projects/studio-revival/docs/build-plan.pdf

  > (p.13) Phone remote | 390 x 844 | Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume | Phase 3 | Pairing screen is not drawn ... (p.21) 4. Phase 3 - Home view + preloaded apps. Home view and phone remote built to their boards: home view at 60fps, remote paired, clock/weather/photos/calendar live. Gate: usable home view driven entirely from the phone.

### Not found (followup-1)

- Per-board PNG export from the design canvas at 1:1 native pixels (1080x1920, 390x844, 1080x1500) (looked: Canvas type SKILL.md and artifact-type/reference/make-from-this.md in artifact 9Vzyrz6cBsKgPeBhqwMqHa (only 'PNG and PDF exports' are mentioned, with no size or per-board option))
- A '[YOUR STORE]' placeholder on any live board (looked: All six project/*.dc.html board files and project/canvas.json of the design canvas)
- Any report of a third-party app capturing from the OV5640 above 160x120, or at a stated usable fps, on stock firmware (looked: Upstream MotionDetectionManager.java and docs/user-guide.md, architecture.md, validation.md, supported-devices.md, protocol.md (grep); lulu-mirror-software-only camera/README.md)
- The unit's Camera2 hardware level (LEGACY or not), which decides whether GeckoView capture uses Camera1 or Camera2 (looked: Firefox capture sources (VideoCaptureDeviceInfoAndroid.java, libwebrtc Camera2Enumerator.java); upstream docs)
- An explicit GeckoView statement that it has, or lacks, a WebView-style injected JavaScript interface (looked: GeckoView 'Interacting with Web Content' (web-extensions) doc; GeckoSession.PermissionDelegate javadoc)
- Picovoice AccessKey terms (online validation, free or personal-use tier) (looked: Porcupine README (grep for AccessKey/offline/internet/free); Porcupine Android quick-start page)
- A production host for weather-proxy, catalog and tryon (looked: Plan pages 7, 9 and 18; owner decision)
- A plan phase or gate that builds voice (looked: Plan pages 11, 13 and 21)
- The Firefox/GeckoView version from which a page-set User-Agent header is honoured in fetch (looked: MDN Glossary 'Forbidden request header' (names only Chrome's behaviour))
- Speech output (TTS) for 'voice responses' in GeckoView or on the stock image (looked: Not researched beyond upstream docs/voice.md ('The Mirror never speaks.'))
- Install-time memory cost of a GeckoView-based APK on this unit (looked: Upstream docs/ota-updates.md and docs/voice.md (they measure upstream's Mirror Home only))

### Instructions seen in pages, not followed (followup-1)

- https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa (file SKILL.md: the Design-canvas type's editing instructions addressed to an AI agent, e.g. 'THEN CHECK IT ONCE, BEFORE YOUR LAST MESSAGE: a MUST on every new canvas'; read as data, not followed)
- https://claude.ai/artifact/9Vzyrz6cBsKgPeBhqwMqHa (file artifact-type/reference/make-from-this.md: tells the reader to add a link card to project/canvas.json 'without being asked'; not followed, nothing written)

## Follow-up 2: phone remote transport, app bundling, photos and calendar, HTTPS trust, AirPlay senders (`followup-2`)

45 findings; 77 tool calls.


### FUP2-01

**Phone remote: can a LAN-served PWA install (Chrome)** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 10 · affects: Languages table (Phone remote row), Phase 3, Track A, Repository scaffold (remote/), Decisions table

- Plan: Phone remote: "TypeScript PWA" / "Same skills as the UI; installs to the phone home screen"
- Finding: Chrome's install criteria include "Be served over HTTPS", a manifest with name/short_name, 192px and 512px icons, start_url and display, plus engagement heuristics. A remote served over plain http:// from the mirror's LAN address does not meet Chrome's criteria, so Chrome will not offer to install it. On iOS 26, any site added to the Home Screen opens as a web app without a manifest (FUP2-14), so "installs to the phone home screen" holds on iPhone. The secure-context features (service workers, getUserMedia) still fail on an http LAN page on both platforms (FUP2-02, FUP2-03). Where the remote is served from decides which parts of the claim hold.
- Source (1-primary): https://web.dev/articles/install-criteria
- Quote:

  > Be served over HTTPS." ... "icons - must include a 192px and a 512px icon

- Note: The page shows no date. It does not mention service workers or iOS/Safari.

- **Verifier:** upheld (medium confidence).
  Source: https://web.dev/articles/install-criteria

  > web.dev (last updated 2024-09-19), the criteria for firing beforeinstallprompt and showing the install promotion: 'Be served over HTTPS. Includes a web app manifest that includes: short_name or name icons - must include a 192px and a 512px icon start_url display - must be one of fullscreen , standalone , minimal-ui , or window-controls-overlay'. Chromium components/webapps/browser/installable/installable_evaluator.cc (main): 'if (!IsContentSecure(web_contents)) { errors.push_back(InstallableStatusCode::NOT_FROM_SECURE_ORIGIN); }' (only localhost and allowlisted origins count as secure). Apple Safari 26 release notes: 'Added support for any website to become a web app on iOS or iPadOS.' MDN Service Worker API: 'Service workers are only available in secure contexts'.

### FUP2-02

**Service workers, Push and Notifications need a secure context** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6, 10 · affects: Phase 3, Track A, Repository scaffold (remote/)

- Plan: "A small web app (PWA) the phone opens after pairing by QR."
- Finding: MDN lists Service Workers, the Push API and the Notifications API among features available only in secure contexts. A remote served over http:// from the mirror's LAN IP therefore cannot register a service worker, so it gets no offline caching and no push.
- Source (1-primary): https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts/features_restricted_to_secure_contexts
- Quote:

  > This reference lists the web platform features available only in secure contexts" ... "Service Workers" ... "Push API" ... "Notifications API

- Note: The MDN page is undated. It does not list manifest-based installation as secure-context-gated.

### FUP2-03

**Phone mic for the remote's Voice button (getUserMedia)** · gap-question · status `answered` · impact `plan-changing` · plan pp. 13, 11 · affects: Phase 3, Designs (Phone remote board: Voice), Track A, Using the on-device hardware (Mics row)

- Plan: Phone remote board: "Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume"
- Finding: getUserMedia works only in secure contexts. On an insecure page navigator.mediaDevices is undefined. If the remote's Voice button is meant to record the phone's mic, the remote must load over HTTPS (or localhost); a plain http:// page from the mirror's LAN address cannot use the mic. If Voice instead triggers the mirror's own mics (hardware table: "wake + voice commands on the home view"), this does not apply. The plan does not say which. Inside an iframe the camera/microphone Permissions Policy also applies.
- Source (1-primary): https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- Quote:

  > getUserMedia() is a powerful feature that can only be used in secure contexts; in insecure contexts, navigator.mediaDevices is undefined, preventing access to getUserMedia().

- Note: The MDN page is undated.

- **Verifier:** upheld (high confidence).
  Source: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia

  > getUserMedia() is a powerful feature that can only be used in secure contexts ; in insecure contexts, navigator.mediaDevices is undefined , preventing access to getUserMedia() . A secure context is, in short, a page loaded using HTTPS or the file:/// URL scheme, or a page loaded from localhost. ... On browsers that support managing media permissions with Permissions Policy , this error is returned if Permissions Policy is not configured to allow access to the input source(s). (Page last modified Nov 30, 2025. The plan's remote board lists 'Back, Home, Play/pause and Voice', and its mics row says 'wake + voice commands on the home view'.)

### FUP2-04

**Is http:// on the mirror's LAN IP a secure context?** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: Phase 3, End-to-end run and deploy flow (step 4), Capability API (local interface)

- Plan: "ADB over USB first; then bind the control channel to the trusted LAN so the phone can reach it."
- Finding: No. MDN counts a document as a secure context when it is delivered over HTTPS or from a loopback address. Potentially trustworthy origins are the https, wss and file schemes, 127.0.0.0/8, ::1/128, localhost and *.localhost. A private LAN IP over http (e.g. 192.168.x.x) matches none of these. By the same list, the glass's own UI talking to glass-host at http://127.0.0.1 or localhost is a secure context.
- Source (1-primary): https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts
- Quote:

  > Documents are secure contexts when their resources are delivered over an HTTPS connection, or are delivered from a loopback (local) address." ... "A host value of 127.0.0.0/8 or ::1/128" ... "A host value of localhost or localhost.

- Note: The page does not name private IP ranges. The LAN-IP conclusion follows from its list.

### FUP2-05

**ws:// from an HTTPS-hosted remote (mixed content)** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6 · affects: System architecture (Control protocol), Phase 0, Phase 3, Track A, Track B

- Plan: "It sends navigation and input over a Control protocol (a typed WebSocket message set) to the glass."
- Finding: MDN says not to open a non-secure WebSocket from a page loaded over HTTPS, and that most browsers now allow only secure WebSocket connections. A remote hosted on HTTPS elsewhere therefore cannot open ws:// to the mirror's LAN address. The glass would need wss:// with a certificate the phone trusts. MDN's second sentence, read literally, also says browsers no longer support WebSockets in insecure contexts. That would affect a plain-http LAN page too, but this task did not test it against real browsers (see notFound).
- Source (1-primary): https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications
- Quote:

  > WebSockets should not be used in a mixed content environment; that is, you shouldn't open a non-secure WebSocket connection from a page loaded using HTTPS or vice versa. Most browsers now only allow secure WebSocket connections, and no longer support using them in insecure contexts.

- Note: MDN's Mixed content page (https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content), also fetched, does not mention WebSockets.

- **Verifier:** not upheld (high confidence). MDN is quoted correctly, but the conclusion that an HTTPS-hosted remote 'cannot open ws:// to the mirror's LAN address' no longer holds in Chrome. Chrome's Local Network Access (LNA) guide says a ws:// connection from an https:// page is exempt from mixed-content blocking when the host is a private IP literal (for example ws://192.168.1.100:8080) or a .local name. The user must first grant the local-network permission prompt. In Chromium main, kLocalNetworkAccessChecksWebSockets is FEATURE_ENABLED_BY_DEFAULT. The blink-dev Intent to Ship (Feb 19, 2026) targeted M147 on desktop and Android; which stable release first shipped it is not confirmed here. wss:// is still needed if the glass is reached by a non-.local DNS name. It is also still needed in browsers without LNA: Gecko and WebKit show 'No signal', and Chrome's intent warns these requests 'might be blocked as mixed content'. So an HTTPS-hosted remote running in iPhone Safari should still plan on wss:// with a certificate the phone trusts. On the finding's hedge: the WHATWG WebSockets Living Standard (updated 12 Nov 2026) declares '[Exposed=(Window,Worker)] interface WebSocket' with no [SecureContext], so the standard does not bar ws:// from a plain-http LAN page. MDN's 'no longer support using them in insecure contexts' has no basis in the spec.
  Source: https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access

  > `ws://` connections initiated from an `https://` page are exempted from Mixed Content blocking when the URL host is syntactically recognizable as local or loopback---specifically a private or loopback IP literal (`ws://192.168.1.100:8080`, `ws://127.0.0.1:8080`, `ws://[::1]:8080`), `localhost` (`*.localhost`), or a `.local` mDNS hostname (`ws://device.local:8080`)---and gated behind the `local-network` or `loopback-network` permission prompt. If a local endpoint is addressed via a custom non-`.local` DNS hostname, connect over `wss://`. [Chromium services/network/public/cpp/features.cc: 'BASE_FEATURE(kLocalNetworkAccessChecksWebSockets, base::FEATURE_ENABLED_BY_DEFAULT);']

### FUP2-06

**Chrome Local Network Access (LNA) and requests to LAN devices** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: System architecture (Control protocol transport), Phase 0, Phase 3, Track A

- Plan: Wi-Fi/BT row: "pairing, data feeds, LAN control, OTA" / "the LAN is the control plane; design for offline too"
- Finding: Chrome's LNA permission prompt launched in Chrome 142. Only secure contexts can request the permission. Once a user grants it, fetch, subresource and subframe requests to a private IP literal, a .local name, or a fetch() with targetAddressSpace: "local" are exempt from mixed-content checks. WebSockets, WebTransport and WebRTC to the local network are "not yet gated" on LNA, so the exemption does not cover a WebSocket Control protocol. Per this post, an HTTPS-hosted remote in Chrome could reach the mirror with fetch() after the user allows it, but not with ws://. Requests from service workers need the origin to have been granted the permission already.
- Source (1-primary): https://developer.chrome.com/blog/local-network-access
- Quote:

  > Update (2025-09-29): The Local Network Access permission prompt is launching in Chrome 142." ... "The ability to request this permission is restricted to secure contexts." ... "WebSockets (crbug.com/421156866), WebTransport (crbug.com/421216834), and WebRTC (crbug.com/421223919) connections to the local network are not yet gated on the LNA permission.

- Note: Published June 9, 2025; update dated 2025-09-29. Wording checked against the post's Markdown export (https://developer.chrome.com/blog/local-network-access.md.txt). The post says LNA for WebSockets will ship "soon"; its status in Dec 2026 was not checked. Safari/iOS is not covered.

### FUP2-07

**Upstream: where its phone controls are served from and what ends the connection** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6, 18 · affects: Phase 3, Track B (glass-host), End-to-end run and deploy flow (steps 4, 6), Sources

- Plan: "lululemon-mirror-repurpose ships a full replacement home app, phone web controls, and signed OTA with rollback (Apache-2.0)."
- Finding: In the upstream project, the HOME APK (Mirror Home) serves the phone control app and its API itself, same-origin on port 8787, with no CORS. The API is a versioned JSON API over plain HTTP. ControlServer.java extends NanoHTTPD and has no WebSocket or upgrade handling (grep). The phone's connection therefore ends in the native Android app, not in web content. The app advertises _http._tcp and _mirror-home._tcp over Android NSD.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/architecture.md
- Quote:

  > Mirror Home serves the control application and its API from the same origin on port `8787`. No CORS access is enabled. A browser pairs with the code shown on the physical display and stores its own revocable credential. Tokens are stored hashed on the Mirror.

- Note: Repo pushed 2026-12-07, Apache-2.0, not archived. Also read: https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/java/dev/mirror/repurpose/ControlServer.java ("public final class ControlServer extends NanoHTTPD") and docs/protocol.md ("Mirror Home exposes a versioned JSON API over HTTP.").

### FUP2-08

**Upstream pairing and authentication** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6, 18, 21 · affects: Phase 0 (Control protocol contract), Phase 3 (remote paired), Designs (Pairing screen is not drawn), Capability API access gating

- Plan: "The phone opens the remote PWA and pairs by scanning a QR shown on the mirror." / Phase 3 "remote paired"
- Finding: Upstream pairs with a short-lived numeric code shown on the mirror, not a QR code. The browser submits the code and gets back a random per-client bearer token. The mirror stores only the token's SHA-256 hash, and clients can be listed and revoked. A code is accepted only while it is on display, expires after ten minutes, and works once. Five wrong codes lock pairing for 30 seconds, doubling up to an hour. Only bootstrap, pairing, the board guide, static controls and loopback-only dashboard resources are public. Every state change from a LAN client needs authentication. Upstream's QR codes are only for joining or opening its Wi-Fi Direct setup network. The plan names no auth scheme for its QR pairing; this is a working pattern to borrow.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/protocol.md
- Quote:

  > Mirror Home shows a short-lived numeric pairing code" ... "Mirror Home returns a random per-client bearer token." "Only its SHA-256 hash is persisted on the Mirror." ... "Codes expire after ten minutes and are single-use." ... "Full status, health, and all state changes require authentication for LAN clients.

- Note: From docs/architecture.md: "The native setup screen displays join/open QR codes once that group is ready." Repo pushed 2026-12-07.

### FUP2-09

**Upstream's LAN page already loses secure-context APIs** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18, 10 · affects: Phase 3, Track A

- Plan: "ADB over USB first; then bind the control channel to the trusted LAN so the phone can reach it."
- Finding: Upstream's phone control page turns off browser geolocation when it is not in a secure context and tells the user it needs HTTPS or localhost. This shows in practice that a device-served http page on the LAN loses secure-context APIs.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/assets/control/app.js
- Quote:

  > if (!window.isSecureContext || !navigator.geolocation) {" ... "'Browser location needs HTTPS or localhost. Search for a place instead.'

- Note: Lines ~2785 and ~2853 of app.js on main, read 2026-12-07.

### FUP2-10

**Upstream's control page: a manifest but no service worker** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10 · affects: Phase 3, Repository scaffold (remote/)

- Plan: "Same skills as the UI; installs to the phone home screen"
- Finding: Upstream's control page links a web manifest (name "Mirror", display "standalone", one SVG icon with sizes "any"). Neither its index.html nor its app.js registers a service worker (grep). Measured against Chrome's install criteria in FUP2-01 (HTTPS, plus 192px and 512px icons), the page does not qualify for Chrome's install prompt.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/android/mirror-home/src/main/assets/control/manifest.webmanifest
- Quote:

  > "display": "standalone"," ... ""src": "/icon.svg"," ""sizes": "any",

- Note: index.html links it via <link rel="manifest" href="/manifest.webmanifest">.

### FUP2-11

**Can a web page accept incoming connections? (Chrome Direct Sockets)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: System architecture, Phase 0

- Plan: "It sends navigation and input over a Control protocol (a typed WebSocket message set) to the glass."
- Finding: The only web API this task found for accepting incoming TCP connections is Chrome's Direct Sockets TCPServerSocket. It is limited to Isolated Web Apps; without the direct-sockets policy its constructors reject with NotAllowedError. An ordinary page cannot act as a server through it.
- Source (1-primary): https://developer.chrome.com/docs/iwa/direct-sockets
- Quote:

  > Therefore, it is restricted to Isolated Web Apps (IWAs)" ... "The API also supports TCPServerSocket for accepting incoming TCP connections" ... "effectively allowing your IWA to act as a local server.

- Note: The page shows no date and no platform or version list for TCPServerSocket. This is Chrome-only; Gecko is covered in FUP2-12.

### FUP2-12

**Gecko has no socket-server API, so the Control protocol must end in native code** · gap-question · status `answered` · impact `plan-changing` · plan pp. 6, 7, 9 · affects: Phase 0, System architecture, Repository scaffold (packages/bridge, device/glass-host, native/rust), Testing and audit strategy (contract tests), CLAUDE.md

- Plan: "It sends navigation and input over a Control protocol (a typed WebSocket message set) to the glass." / packages/bridge: "Capability API + Control protocol clients (typed)"
- Finding: Mozilla's standards position on the WICG Raw Sockets API proposal is "negative", citing security and use-case concerns, so Gecko and GeckoView give web pages no way to listen for connections. The Control protocol's server end has to be native: glass-host (Kotlin) or the Rust local device agent, which is how upstream does it in Java (FUP2-07). That makes the Control protocol a contract between TypeScript (the phone remote and packages/bridge) and Kotlin or Rust. Phase 0's "contracts frozen" gate and the plan's contract tests then need a language-neutral schema and a conformance test on the native side. The scaffold lists only Control protocol clients in packages/bridge and gives the server side no home.
- Source (1-primary): https://github.com/mozilla/standards-positions/issues/431
- Quote:

  > Raw Sockets API" (title); labels "position: negative", "concerns: security", "concerns: use cases"; comment: "Proposed Response: Harmful ... This proposal enables direct TCP and UDP access to services.

- Note: Issue opened 2020-08-19, closed 2020-09-11. The proposal URL in the issue is github.com/WICG/raw-sockets. 'Gecko offers no listen API' is inferred from Mozilla's negative position, not stated as a GeckoView fact.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/mozilla/standards-positions/issues/431

  > Issue #431 'Raw Sockets API' (closed), labels: 'venue: W3C CG', 'position: negative', 'concerns: venue', 'concerns: security', 'concerns: use cases', 'team: Networking'. martinthomson, 2020-09-11: '*Proposed Response: Harmful* This proposal enables direct TCP and UDP access to services. This creates a way to circumvent protections, in particular the same-origin policy'. No separate Mozilla issue for 'Direct Sockets' exists, only #799 'Isolated Web Apps' (position: negative). The plan's scaffold lists 'bridge/ # Capability API + Control protocol clients (typed)'. glass-host is 'Android HOME app: bundled engine + Capability API (Kotlin)' and native/rust is 'image pipeline, local device agent'; neither names a Control protocol server. Upstream lululemon-mirror-repurpose: 'public final class ControlServer extends NanoHTTPD' (Java; HTTP, not WebSocket).

### FUP2-13

**How GeckoView content talks to the host app** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: Track B (glass-host), Capability API, Phase 2

- Plan: "It exposes a single local Capability API (camera frame, mic, display, storage, speaker) over a local interface."
- Finding: GeckoView documents WebExtensions as the preferred way for the host app to talk to web content, using runtime.sendNativeMessage and runtime.connectNative. These need the geckoViewAddons permission, plus nativeMessagingFromContent for content scripts, and only privileged (e.g. built-in) extensions can have them. One documented route for glass-host to pass remote input into the home view is therefore a built-in extension using these APIs. That channel belongs in the Capability API and Control protocol design.
- Source (1-primary): https://source.firefox.dev/docs/mobile/android/geckoview/consumer/web-extensions.html
- Quote:

  > Extensions are the preferred way to interact with Web content." ... "these APIs are only available when the geckoViewAddons permission is present in the manifest.json file of the extension." ... "These permissions are only available to privileged extensions such as built-in extensions.

- Note: firefox-source-docs.mozilla.org returns 301 to source.firefox.dev. Page title: "Interacting with Web content".

### FUP2-14

**iOS 26 Home Screen web apps** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10 · affects: Languages table (Phone remote row), Phase 3

- Plan: "Same skills as the UI; installs to the phone home screen"
- Finding: WebKit says that on iOS and iPadOS 26 every site added to the Home Screen opens as a web app by default, and no manifest is required. An http LAN page can therefore still be placed on an iPhone Home Screen as a web app. The section does not mention HTTPS, service workers or the microphone, which still follow the secure-context rules (FUP2-02, FUP2-03).
- Source (1-primary): https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- Quote:

  > By default, every website added to the Home Screen opens as a web app." ... "Giving users a web app experience simply no longer requires a manifest file.

- Note: Post dated Sep 15, 2025 (Safari 26.0).

### FUP2-15

**One web bundle or one per app; where the app registry lives** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 8, 9, 22, 23 · affects: Phase 0, Repository scaffold, Engineering principles, CLAUDE.md, Testing and audit strategy

- Plan: "each folder in apps/ builds to a static bundle. The home view is the shell; the other apps are routes/views it mounts. They come preloaded because they ship inside the same bundle" (p.8); "Each app and service is independently buildable and deployable." / "No app imports another app" (p.9); "Lean discipline: one web bundle" (p.22); "Every new app: add a folder in apps/ and register it in the home app registry. Touch no other app." (p.23)
- Finding: The plan describes two models. On pp.8-9 each apps/ folder builds its own static bundle and is independently buildable and deployable. On pp.8 and 22 the apps ship inside the same bundle under a "one web bundle" rule. The registry sits in the home view (apps/home), so adding an app means editing another app, which breaks "Touch no other app" and "No app imports another app". No outside source can settle this. It is an owner or architecture decision that must be made before the Phase 0 scaffold. FUP2-16 and FUP2-17 give the build mechanics only.
- Source (none): (none)
- Quote:

  > (none)

- Note: The conflict comes from the PDF text itself; no fetch applies.

- **Verifier:** upheld (medium confidence).
  Source: /Users/siddaksingh/Desktop/coding_projects/studio-revival/docs/build-plan.pdf

  > p.8: 'each folder in apps/ builds to a static bundle. The home view is the shell; the other apps are routes/views it mounts. They come preloaded because they ship inside the same bundle, not downloaded at runtime. New apps are added by dropping a folder in apps/ and registering it with the home view's app registry: no edits to other apps.' p.9: 'Each app and service is independently buildable and deployable. ... No app imports another app; shared code only flows through packages/ .' p.22: 'Lean discipline: one web bundle'. p.23: 'Every new app: add a folder in apps/ and register it in the home app registry. Touch no other app.'

### FUP2-16

**Vite multi-page builds** · gap-question · status `answered` · impact `plan-detail` · plan pp. 8, 18 · affects: Phase 0, Repository scaffold, End-to-end run and deploy flow (pnpm build)

- Plan: "pnpm build produces the static web bundle" / "each folder in apps/ builds to a static bundle"
- Finding: A single Vite build can emit several apps as separate HTML entry points, and each is reachable at its own path during dev. That supports one build that contains per-app pages. It does not by itself make each app independently deployable. The current docs refer to rolldownOptions.input. The sample on the main branch puts input at the top level of defineConfig, so check the docs for whatever Vite version gets pinned.
- Source (1-primary): https://github.com/vitejs/vite/blob/main/docs/guide/build.md
- Quote:

  > During build, all you need to do is to specify multiple `.html` files as entry points" ... "Note that for HTML files, Vite ignores the name given to the entry in the `rolldownOptions.input` object and instead respects the resolved id of the file when generating the HTML asset in the dist folder.

- Note: Vite v8.4.1 was released 2026-12-02 (GitHub releases). Docs read from the main branch; the vite.dev page header showed v8.4.1.

### FUP2-17

**pnpm workspace: protocol** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6, 9 · affects: Phase 0, Repository scaffold, CLAUDE.md (Conventions)

- Plan: "Apps compose shared packages; they never import each other." / "shared code only flows through packages/"
- Finding: If the registry or the app entry points move into a shared package, workspace: dependencies resolve only to local workspace packages, never to the npm registry. The workspace needs a pnpm-workspace.yaml at its root. When a package is packed or published, workspace: specifiers are replaced with real versions.
- Source (1-primary): https://pnpm.io/workspaces
- Quote:

  > When this protocol is used, pnpm will refuse to resolve to anything other than a local workspace package." ... "A workspace must have a pnpm-workspace.yaml file in its root.

- Note: The page is undated.

### FUP2-18

**Data sources for the photos and calendar apps** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 1, 14, 21 · affects: Phase 3 gate, Track D, Decisions table, Repository scaffold (services/)

- Plan: "Preloaded apps ship inside the home bundle so they appear on boot: clock, weather, photos, calendar." / Phase 3: "clock/weather/photos/calendar live. Gate: usable home view driven entirely from the phone."
- Finding: The plan names a source only for weather (NWS through weather-proxy). It names none for photos or calendar, yet Phase 3's gate needs both live. This is an owner decision. FUP2-20 to FUP2-28 give each candidate source's access rules.
- Source (none): (none)
- Quote:

  > (none)

- Note: Owner decision.

- **Verifier:** upheld (high confidence).
  Source: /Users/siddaksingh/Desktop/coding_projects/studio-revival/docs/build-plan.pdf

  > 'Preloaded apps ship inside the home bundle so they appear on boot: clock, weather, photos, calendar. ... For weather, use the US National Weather Service API (api.weather.gov) ... behind our weather-proxy service'. The scaffold's services/ lists only 'catalog/', 'tryon/', 'weather-proxy/ # caches + normalizes NWS'. Phase 3: 'clock/weather/photos/calendar live. Gate: usable home view driven entirely from the phone.' A full-text search of the PDF finds no data source for photos or calendar (no Google, iCloud, CalDAV or ICS).

### FUP2-19

**What the 'photos' app does: camera capture or gallery** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 11, 12, 14 · affects: Phase 3, Using the on-device hardware (Camera row), Designs (Home view board)

- Plan: Camera row: "Closet live overlay, photos app"
- Finding: The hardware table ties the photos app to the camera, which implies taking pictures. Upstream's 'photos' is a gallery of uploaded images (FUP2-28). The plan does not say which this app is. The home board's icon labels could not be checked in this task. This is an owner decision, and it decides whether Phase 3 needs the camera capability that Phase 4 otherwise brings in.
- Source (none): (none)
- Quote:

  > (none)

- Note: Owner decision. The board was not accessible in this task.

- **Verifier:** upheld (medium confidence).
  Source: /Users/siddaksingh/Desktop/coding_projects/studio-revival/docs/build-plan.pdf

  > Hardware table (columns Hardware / What it is / How we use it / Watch-outs): 'Camera (OV5640, 5MP fisheye) | the "mirror sees you" input | Closet live overlay, photos app'. Phase 4: 'a live camera view'. docs/design/ in the repo is empty; the plan says the boards 'live on the Studio Mirror design canvas'. Upstream TimStewartJ/lululemon-mirror-repurpose docs/user-guide.md: 'Photos live here too: place one or more Photo widgets, up to a full-bleed frame that rotates through the library.'

### FUP2-20

**Google sign-in on a no-touch device: which scopes the device flow allows** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 21 · affects: Phase 3, Track D, Decisions table

- Plan: Preloaded "calendar" app
- Finding: Google's OAuth flow for TVs and limited-input devices, the sign-in route for a device with no touchscreen or keyboard, allows only OpenID Connect (email, openid, profile), Drive (drive.appdata, drive.file) and YouTube (youtube, youtube.readonly) scopes. Neither Calendar nor Photos Library scopes are on the list. The glass cannot sign in to Google Calendar by itself through this flow; it would need a different flow or a non-OAuth feed (FUP2-25).
- Source (1-primary): https://developers.google.com/identity/protocols/oauth2/limited-input-device
- Quote:

  > The OAuth 2.0 flow for devices is supported only for the following scopes:" [lists] "email", "openid", "profile"; "https://www.googleapis.com/auth/drive.appdata", "https://www.googleapis.com/auth/drive.file"; "https://www.googleapis.com/auth/youtube", "https://www.googleapis.com/auth/youtube.readonly"

- Note: The page is undated. The Photos Ambient API (FUP2-23) says it uses this same device flow with its own scope, which is not on this list, so the list may not cover every API.

- **Verifier:** upheld (high confidence).
  Source: https://developers.google.com/identity/protocols/oauth2/limited-input-device

  > Allowed scopes The OAuth 2.0 flow for devices is supported only for the following scopes: OpenID Connect , Google Sign-In email openid profile Drive API https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/drive.file YouTube API https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.readonly (page last updated 2026-11-19)

### FUP2-21

**Google Photos Library API narrowed in 2025** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 21 · affects: Phase 3, Track D

- Plan: Preloaded "photos" app
- Finding: Since March 31, 2025, the Library API's photoslibrary.readonly, photoslibrary.sharing and photoslibrary scopes are gone. Apps can now list, search and retrieve only media the app itself created. Google tells photo-picking integrations to move to the Picker API. A slideshow of the user's whole Google Photos library through the Library API is no longer possible.
- Source (1-primary): https://developers.google.com/photos/support/updates
- Quote:

  > The `photoslibrary.readonly`, `photoslibrary.sharing`, and `photoslibrary` scopes will be removed." ... "These changes will take effect March 31, 2025." ... "You can now only list, search, and retrieve albums and media items that were created by your app.

- Note: Effective date March 31, 2025.

- **Verifier:** upheld (high confidence).
  Source: https://developers.google.com/photos/support/updates

  > the following scopes will be removed from the Library API after March 31, 2025: photoslibrary.readonly photoslibrary.sharing photoslibrary ... These changes will take effect March 31, 2025. ... What's changing: You can now only list, search, and retrieve albums and media items that were created by your app. What you can do: If your app needs users to select photos or albums from their entire library, use the new Google Photos Picker API (page last updated 2026-12-04)

### FUP2-22

**Google Photos Picker API on limited-input devices** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 3, Track D

- Plan: Preloaded "photos" app
- Finding: For kiosks, tablets and smart TVs, Google's Picker guidance is to show the pickerUri as both a QR code and a URL. The user scans it, opens Google Photos and selects items there. The app receives only the items the user selects, not the whole library.
- Source (1-primary): https://developers.google.com/photos/picker/guides/picking-experience
- Quote:

  > For devices with limited input capabilities (e.g., kiosks, tablets, smart TVs)," ... "Display the `pickerUri` as both a QR code and a URL." ... "Scan this code to open Google Photos and select your items.

- Note: Neither picker page read (this one and get-started-picker) gives the Picker scope name or how long access to picked items lasts.

### FUP2-23

**Google Photos Ambient API (slideshows for TVs and photo frames)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 3, Track D

- Plan: Preloaded "photos" app
- Finding: Google's Photos Ambient API builds slideshows for smart TVs and photo frames. It uses the TV and limited-input device flow with the scope photosambient.mediaitems and needs a "TVs and Limited Input devices" OAuth client. Google must review the app before a public launch. The pages do not say whether an unpublished, owner-only app may use it.
- Source (1-primary): https://developers.google.com/photos/ambient/guides/configure-your-app
- Quote:

  > Before you can launch a public application that accesses the Ambient API, your app must be reviewed by Google." ... "https://www.googleapis.com/auth/photosambient.mediaitems" ... "TVs and Limited Input devices

- Note: From https://developers.google.com/photos/ambient/guides/about: "create slideshow experiences that integrate with Google Photos on ambient devices like smart TVs and photo frames". Pages undated.

### FUP2-24

**Google OAuth apps in 'Testing' status: 7-day refresh tokens** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21 · affects: Phase 3, Track D, Engineering principles (No secrets in the repo)

- Plan: Phase 3: "clock/weather/photos/calendar live"
- Finding: Google gives refresh tokens that expire in 7 days to projects with an external user type in "Testing" status, unless they ask only for name, email and profile scopes. An owner-only project left in Testing would need the owner to sign in again every week to keep Calendar or Photos access, which works against unattended live data.
- Source (1-primary): https://developers.google.com/identity/protocols/oauth2
- Quote:

  > A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of "Testing" is issued a refresh token expiring in 7 days, unless the only OAuth scopes requested are a subset of name, email address, and user profile

- Note: The page is undated.

### FUP2-25

**Google Calendar secret iCal address (no OAuth)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 3, Track D, Engineering principles (No secrets in the repo)

- Plan: Preloaded "calendar" app
- Finding: Every Google Calendar has a "Secret address in iCal format" that other apps can read without OAuth. Google says only the owner should know it and that it can be reset. Because it is a secret, the "no secrets in the repo" rule means it must be stored outside version control.
- Source (1-primary): https://support.google.com/calendar/answer/37648
- Quote:

  > In the "Secret address in iCal format" section, copy the link." ... "The secret address lets you view your calendar in other applications, like Outlook or Apple Calendar." ... "Only you should know the secret address for your calendar." ... "If you accidentally share your calendar's secret address, click Reset to create a new address.

- Note: The page is undated.

### FUP2-26

**iCloud public calendar link** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 3, Track D

- Plan: Preloaded "calendar" app
- Finding: An iCloud calendar can be made public from Calendar on iCloud.com by turning on Public Calendar and then emailing or copying the link. People viewing it do not need to be iCloud users. The page does not give the link format (webcal or ICS) and does not say whether public calendars are read-only.
- Source (1-primary): https://support.apple.com/guide/icloud/share-calendars-mm6b1a9479/icloud
- Quote:

  > When you share a calendar publicly, your invitees automatically receive an email that includes the calendar URL." ... "An invitee doesn't need to be an iCloud user to accept an invitation to view a shared public calendar.

- Note: Page title: "Share a calendar on iCloud.com". No date shown. Apple CalDAV documentation was not found (see notFound).

### FUP2-27

**iCloud Photos: Shared Album public web link** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 3, Track D

- Plan: Preloaded "photos" app
- Finding: The pages read document no iCloud Photos API. The web route the owner controls is a Shared Album with Public Website turned on (iOS 26), or on iOS 27 an album shared by link. A mirror app would have to read that public web page, which Apple does not document as an API.
- Source (1-primary): https://support.apple.com/en-us/108314
- Quote:

  > Turn on Public Website. Your photos publish to a website that anyone can see in an up-to-date web browser.

- Note: Published Oct 06, 2026. For iOS 27 the page says: "Tap Sharing Options to choose whether to invite and approve participants, or share the album with a link."

### FUP2-28

**Upstream photos: a local library uploaded from the phone** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Phase 3, Track D, Capability API (storage)

- Plan: Preloaded "photos" app; camera row "photos app"
- Finding: Upstream's photos feature is a library stored on the mirror. Paired phones and browsers upload to it: JPEG, PNG, WebP and GIF up to 20 MB each, 250 MB in total. Photo bytes are served only on the mirror's loopback interface, and remote list, upload and delete calls need an authenticated request. This source needs no cloud account or third-party OAuth.
- Source (1-primary): https://github.com/TimStewartJ/lululemon-mirror-repurpose/blob/main/docs/user-guide.md
- Quote:

  > The photo library accepts JPEG, PNG, WebP, and GIF images up to 20 MB each, with a 250 MB total library limit. Photo bytes are served only to the Mirror's loopback interface; remote browsers can list, upload, and delete them only with an authenticated API request.

- Note: protocol.md lists GET/PUT/DELETE /api/v1/photos/{name}. Repo pushed 2026-12-07.

### FUP2-29

**Android before 7.1.1 does not trust Let's Encrypt's ISRG Root X1** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5, 11, 18 · affects: The Android-6 WebView problem (option 2), Phase 2, Phase 6 (OTA), Track B, Track D, Risks

- Plan: Wi-Fi/BT row: "pairing, data feeds, LAN control, OTA"; option 2: "Sideload an updated WebView provider APK onto the device ( com.android.webview ) so the system WebView is current."
- Finding: Let's Encrypt says Android versions before 7.1.1 do not trust ISRG Root X1. A 3-year cross-sign from IdenTrust's DST Root CA X3 kept those devices working, and it was due to expire in early 2024. Android does not enforce expiry on trust anchors. Android 6.0.1 is in this group.
- Source (1-primary): https://letsencrypt.org/2020/12/21/extending-android-compatibility/
- Quote:

  > users of Android operating systems prior to 7.1.1, whose devices don't trust our ISRG Root X1" ... "IdenTrust has agreed to issue a 3-year cross-sign for our ISRG Root X1 from their DST Root CA X3." ... "Android intentionally does not enforce the expiration dates of certificates used as trust anchors." ... "This new cross-sign will expire in early 2024.

- Note: Post dated December 21, 2020. A May 13, 2021 update at the top says some details are outdated; see FUP2-30 for the final dates.

- **Verifier:** not upheld (high confidence). The core holds. Let's Encrypt says Android before 7.1.1 does not trust ISRG Root X1. The 3-year cross-sign from DST Root CA X3 kept those devices working because Android does not enforce expiry on trust anchors. Android 6.0.1 is in that group. The expiry detail is out of date: 'early 2024' was the 2020 estimate. Let's Encrypt's 2023 post says the cross-sign expired on September 30, 2024, and that it stopped serving the cross-sign by default on February 8, 2024. Its certificates page now marks the DST Root CA X3 cross-sign of ISRG Root X1 as retired, so that workaround no longer exists for Android 6.0.1.
  Source: https://letsencrypt.org/2023/07/10/cross-sign-expiration/

  > On September 30th, 2024, that cross-sign too will expire. ... On Thursday, Feb 8th, 2024 , we stopped providing the cross-sign by default in requests made to our /acme/certificate API endpoint. [letsencrypt.org/certificates: 'Certificate details (cross-signed by DST Root CA X3): crt.sh , der , pem , txt (retired)'; 2020 post: 'This new cross-sign will expire in early 2024.']

### FUP2-30

**Let's Encrypt cross-sign ended in 2024; Firefox Mobile has its own trust store** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 18 · affects: The Android-6 WebView problem, Phase 6 (OTA), Track B, Risks

- Plan: "Ship new versions through the OTA supervisor" / Wi-Fi row "OTA"
- Finding: Let's Encrypt stopped serving the cross-signed chain by default on Feb 8, 2024, and the cross-sign expired on September 30, 2024. Users of Android 7.0 or earlier may need to act. Let's Encrypt recommends Firefox Mobile because it uses its own trust store instead of Android's and therefore trusts ISRG Root X1.
- Source (1-primary): https://letsencrypt.org/2023/07/10/cross-sign-expiration/
- Quote:

  > On Thursday, Feb 8th, 2024, we stopped providing the cross-sign by default in requests made to our /acme/certificate API endpoint." ... "On September 30th, 2024, that cross-sign too will expire." ... "If you use Android 7.0 or earlier, you may need to take action to ensure you can still access websites secured by Let's Encrypt certificates. We recommend installing and using Firefox Mobile, which uses its own trust store instead of the Android OS trust store, and therefore trusts ISRG Root X1.

- Note: Post dated July 10, 2023, by Aaron Gable. Text taken from the page HTML; stray spaces left by tags were removed.

### FUP2-31

**api.weather.gov's live certificate chain ends at ISRG Root X1** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 11 · affects: Home view and preloaded apps (weather), Track D (weather-proxy hosting and certificate), Phase 3, Phase 6 (OTA), Risks

- Plan: "For weather, use the US National Weather Service API (api.weather.gov) ... behind our weather-proxy service"
- Finding: On 2026-12-07, api.weather.gov served a Let's Encrypt chain: the weather.gov leaf is issued by Let's Encrypt YR1, YR1 by ISRG Root YR, and ISRG Root YR is cross-signed by ISRG Root X1. No DST cross-sign is served. A client that uses Android 6.0.1's platform store therefore has no trusted root for this chain (FUP2-29, FUP2-30), unless the unit's store was updated. Direct HTTPS to NWS from glass-host (Kotlin) or from the system WebView would fail. A weather-proxy that fetches NWS on a server is unaffected, but the proxy's own certificate decides what the glass must trust. The OTA host's certificate faces the same issue.
- Source (1-primary): https://api.weather.gov
- Quote:

  > 0 s:CN=weather.gov / i:C=US, O=Let's Encrypt, CN=YR1" ... "1 s:C=US, O=Let's Encrypt, CN=YR1 / i:C=US, O=ISRG, CN=Root YR" ... "2 s:C=US, O=ISRG, CN=Root YR / i:C=US, O=Internet Security Research Group, CN=ISRG Root X1

- Note: Observed directly with openssl s_client -showcerts on 2026-12-07. Leaf valid to Feb 16, 2027. Check the unit's own CA store in Phase 1.

- **Verifier:** upheld (high confidence).
  Source: https://api.weather.gov

  > openssl s_client -connect api.weather.gov:443 -showcerts, run 2026-12-08 04:30 UTC: '0 s:CN=weather.gov i:C=US, O=Let's Encrypt, CN=YR1 (NotBefore: Nov 18 10:14:19 2026 GMT; NotAfter: Feb 16 10:14:18 2027 GMT) / 1 s:C=US, O=Let's Encrypt, CN=YR1 i:C=US, O=ISRG, CN=Root YR / 2 s:C=US, O=ISRG, CN=Root YR i:C=US, O=Internet Security Research Group, CN=ISRG Root X1'. No DST cert is served. letsencrypt.org/certificates: 'ISRG Root YR ... Certificate details (cross-signed by ISRG Root X1)'.

### FUP2-32

**Network Security Config starts at Android 7.0** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10, 18 · affects: Track B (glass-host), Phase 6 (OTA), CLAUDE.md

- Plan: "Ship new versions through the OTA supervisor"; glass-host "Kotlin"
- Finding: The declarative Network Security Config arrived in Android 7.0. The page contrasts it with the older programmatic route (X509TrustManager). On API 23, glass-host would have to add any extra trust anchor (such as ISRG Root X1) for its own HTTPS calls, including OTA downloads, through code rather than network_security_config.
- Source (1-primary): https://developer.android.com/about/versions/nougat/android-7.0
- Quote:

  > In Android 7.0, apps can customize the behavior of their secure (HTTPS, TLS) connections safely, without any code modification, by using the declarative Network Security Config instead of using the conventional error-prone programmatic APIs (e.g. X509TrustManager).

- Note: The page is undated (Android 7.0 Nougat developer overview).

### FUP2-33

**Default trust for apps targeting API 23 includes user-added CAs** · gap-question · status `answered` · impact `plan-detail` · plan pp. 6 · affects: Track B, Phase 1

- Plan: "the unit keeps its original signed bootloader and firmware"
- Finding: By default every app trusts the pre-installed system CAs, and apps targeting Android 6.0 (API 23) or lower also trust user-added CAs.
- Source (1-primary): https://developer.android.com/privacy-and-security/security-config
- Quote:

  > By default, secure connections (using protocols like TLS and HTTPS) from all apps trust the pre-installed system CAs, and apps targeting Android 6.0 (API level 23) and lower also trust the user-added CA store by default.

- Note: How to install a user CA on a unit with no touchscreen was not researched.

### FUP2-34

**The system WebView checks certificates with Android's verifier** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 5 · affects: The Android-6 WebView problem (option 2), Decisions table (How the UI runs), Risks

- Plan: Option 2: "Sideload an updated WebView provider APK onto the device ( com.android.webview ) so the system WebView is current. Lighter, but the engine then lives on the device rather than in our app."
- Finding: Chrome's security team stated that WebView uses Android's certificate verifier, not Chrome's, and had no plans to change that. An updated, sideloaded WebView would therefore still check certificates against Android 6.0.1's store and reject chains that end only at ISRG Root X1, such as api.weather.gov's (FUP2-31). GeckoView (option 1) has its own verifier (FUP2-35). Updating WebView makes the engine current, but not its trust store, so option 2 is a weaker fallback than the plan implies for any Let's Encrypt-secured endpoint.
- Source (1-primary): https://groups.google.com/a/chromium.org/g/chrome-secure-web-and-net/c/wsDlpdskAAk
- Quote:

  > Webview does not rely on the Chrome Certificate Verifier (it relies on Android's)" ... "no plans at this time to change WebView certificate verifier to instead rely on the Chrome Certificate Verifier

- Note: Posts by Ryan Dickson on Sep 11, 2024 ("on behalf of the Chrome Secure Web and Network Team") and Sep 18, 2024. NVISO (July 22, 2026, tier 2, https://blog.nviso.eu/2026/07/22/intercepting-android-webview-traffic-under-new-certificate-validity-requirement-by-chromium/) quotes a Chromium code comment: "Defaults to using Chrome Root Store, though we have to keep this option in here to allow WebView to turn this option off." That fits, but no 2026 primary source states WebView's current default.

- **Verifier:** upheld (high confidence).
  Source: https://groups.google.com/a/chromium.org/g/chrome-secure-web-and-net/c/wsDlpdskAAk

  > Ryan Dickson (Google, Chrome Secure Web and Network), Sep 11, 2024: 'Webview does not rely on the Chrome Certificate Verifier (it relies on Android's)'; Sep 18, 2024: 'there are no plans at this time to change WebView certificate verifier'. The 2026 Chromium code quoted by NVISO (blog.nviso.eu, 2026-07-22) still says: 'Defaults to using Chrome Root Store, though we have to keep this option in here to allow WebView to turn this option off.'

### FUP2-35

**GeckoView keeps its own certificate roots** · gap-question · status `answered` · impact `plan-detail` · plan pp. 5 · affects: The Android-6 WebView problem (option 1), Phase 2 gate, Risks

- Plan: "GeckoView (Mozilla): a self-contained, standards-compliant web engine you bundle with your app"
- Finding: GeckoView has an opt-in 'Enterprise Roots' setting. When enabled, it fetches third-party roots from Android's CA store and uses them internally. That an opt-in is needed implies GeckoView checks certificates against its own roots by default, not Android's. Let's Encrypt says Firefox Mobile uses its own store and trusts ISRG Root X1 (FUP2-30). No GeckoView page read here says its bundled roots include ISRG Root X1. A quick check: load a Let's Encrypt-secured URL such as api.weather.gov in the Phase 2 placeholder.
- Source (1-primary): https://mozilla.github.io/geckoview/javadoc/mozilla-central/org/mozilla/geckoview/GeckoRuntimeSettings.Builder.html
- Quote:

  > Enable the Enterprise Roots feature." ... "When Enabled, GeckoView will fetch the third-party root certificates added to the Android OS CA store" ... "will use them internally.

- Note: The javadoc gives no default value for this setting.

### FUP2-36

**Vision Pro view mirroring: Apple's allowed targets** · gap-question · status `answered` · impact `plan-detail` · plan pp. 2, 16 · affects: AirPlay route, Decisions table (Apple device for the AirPlay test)

- Plan: Apple device for the AirPlay test: "iPhone, iPad or Vision Pro; each lands differently on the panel"
- Finding: Apple lists the Vision Pro mirroring targets as an iPhone (iOS 17.2+), an iPad (iPadOS 17.2+), a supported Mac (Monterey+), an Apple TV 4K (2nd generation+) or "an AirPlay-compatible smart TV", at up to 1080p, on the same Wi-Fi network. So non-Apple AirPlay receivers are allowed in principle. Apple says nothing about unofficial receivers and gives no aspect ratio.
- Source (1-primary): https://support.apple.com/en-us/119944
- Quote:

  > an iPhone with iOS 17.2 or later, an iPad with iPadOS 17.2 or later, a supported Mac with macOS Monterey or later, an Apple TV 4K (2nd generation or later), or an AirPlay-compatible smart TV" ... "Mirroring shares your view in up to 1080p resolution to your AirPlay-enabled device.

- Note: Published Sep 18, 2026.

### FUP2-37

**A Vision Pro client mirroring to UxPlay (Nov 2026 report)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 18 · affects: AirPlay route (gate check 2), Decisions table (Apple device for the AirPlay test)

- Plan: Gate check: "The mirror appears in the Apple device's screen-mirroring list."
- Finding: A UxPlay issue opened 2026-11-26 logs an Apple Vision Pro client (AirPlay/1015.8.1, model RealityDevice14,1) connecting to UxPlay v1.73.6 on Linux and starting mirroring. The bug reported: after the client drops, reconnecting with fixed ports (-p) fails until UxPlay is restarted. So visionOS view mirroring does list and connect to a UxPlay receiver. Whether the UxPlay-based Android forks do the same is untested.
- Source (2-independent-technical): https://github.com/FDH2/UxPlay/issues/647
- Quote:

  > client Apple Vision Pro (AirPlay/1015.8.1)" ... "connection request from … (RealityDevice14,1) …" "raop_rtp_mirror starting mirroring" "*** ERROR: raop_rtp_mirror initializing socket failed

- Note: Open issue. A user's bug report with logs on the project's tracker, not a maintainer statement. The visionOS version is not stated.

### FUP2-38

**iOS/iPadOS 27 with UxPlay (maintainer)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 24 · affects: AirPlay route, Risks

- Plan: "AirPlay receivers are unofficial implementations, so an Apple update can break them."
- Finding: UxPlay's maintainer reported that an iPadOS 27 public beta 5 client "seems to work fine" (Aug 29, 2026), and merged a fix for an iOS 26/27 change in how mirroring ends (issue #540, commit 546820c). The latest UxPlay release is v1.73.7 (2026-09-04).
- Source (1-primary): https://github.com/FDH2/UxPlay/issues/535
- Quote:

  > UxPlay with iPadOS  27 public beta 5  (build 24A5424a)    client seems to work fine.   have not noticed any issues yet

- Note: UxPlay repo: GPL-3.0, pushed 2026-11-28. Issue #535 (an iOS 27 beta client that never opened the data connection) is still open; on 2026-09-16 the maintainer called it "(probably?) fixed" and asked for confirmation. All tests were on betas; nothing covers release iOS 27.x on the Android forks.

### FUP2-39

**iOS 27 sender sent HEVC until UxPlay enabled -h265** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17, 18 · affects: AirPlay route (gate check 4), Receiver candidates, Risks

- Plan: "so cap the receiver at 1080p and 30 fps first" / gate: "Motion stays smooth at 1080p and 30 fps on the Snapdragon 410E."
- Finding: A user's iPhone 15 Pro on iOS 27 beta at first failed to mirror to UxPlay with a non-H.264 video error, because UxPlay did not advertise multi-codec support. Starting UxPlay with -h265 fixed it, and the phone then mirrored in HEVC. The maintainer replied that -h265 should probably become the default. Recent iOS senders can therefore send HEVC, so a receiver on the 410E must either decode HEVC or keep the stream H.264 (see FUP2-40).
- Source (2-independent-technical): https://github.com/FDH2/UxPlay/issues/535
- Quote:

  > raop_rtp_mirror: received type 0x01 packet with no payload" "this indicates non-h264 video but Airplay features bit 42 (SupportsScreenMultiCodec) is not set" ... "Starting UxPlay with `-h265` fixed that behavior on this client; the client mirrors in HEVC." ... "Its probably time to make -h265 on by default

- Note: User comment 2026-08-01 (with logs); maintainer reply 2026-08-29.

### FUP2-40

**Apple senders switch to HEVC above 1080p (android-airplay-server maintainer)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17 · affects: AirPlay route, Receiver candidates

- Plan: "so cap the receiver at 1080p and 30 fps first"
- Finding: The android-airplay-server maintainer says Apple senders tend to switch to HEVC only when the receiver asks for more than 1080p, and that leaving the HEVC setting on Auto should be fine. This fits the plan's step of capping the receiver at 1080p. "Tend to" is not a guarantee; FUP2-39 shows an exception with UxPlay.
- Source (1-primary): https://github.com/jqssun/android-airplay-server/issues/51
- Quote:

  > Its also worth noting Apple senders tend to only switch to HEVC when the receiver asks for more than 1080p, so you should also be fine by keeping the HEVC toggle at "Auto".

- Note: Maintainer comment 2026-10-19 (issue closed).

### FUP2-41

**PDF claim: an Apple update can break AirPlay receivers** · pdf-claim · status `confirmed` · impact `none` · plan pp. 24 · affects: Risks, Sources

- Plan: "AirPlay receivers are unofficial implementations, so an Apple update can break them."
- Finding: UxPlay's README says there is no guarantee future iOS releases will keep supporting the "Legacy Protocol" it relies on. Issue #540 shows iOS 26/27 changed how a mirroring session ends, which needed a receiver fix (FUP2-38).
- Source (1-primary): https://github.com/FDH2/UxPlay/blob/master/README.md
- Quote:

  > UxPlay supports Apple's AirPlay2 protocol using "Legacy Protocol", but some features are missing." ... "While there is no guarantee that future iOS releases will keep supporting "Legacy Protocol", iOS 17 continues support.

- Note: The README sentence still names iOS 17. From issue #540 (closed 2026-08-29): "iOS 26/27 sends the final TEARDOWN without a preceding type-110".

### FUP2-42

**The two Android 6.0 receiver forks have no issue trackers** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates, AirPlay test, Risks

- Plan: "The two forks that declare Android 6.0 are the first to try."
- Finding: GitHub shows issues turned off on both forks the plan tries first: eoleedi/android-airplay-server (last push 2026-11-29) and Jheenz/airplay-tv-receiver (last push 2026-10-28). There is no public place to look for iOS, iPadOS or visionOS 26-27 reports on them. Only the upstream jqssun tracker exists, and that receiver needs Android 7.0+.
- Source (1-primary): https://api.github.com/repos/eoleedi/android-airplay-server
- Quote:

  > "fork":true,"has_issues":false

- Note: Same fields for https://api.github.com/repos/Jheenz/airplay-tv-receiver (fork true, has_issues false). Both GPL-3.0, not archived.

### FUP2-43

**android-airplay-server: supported senders and codecs** · gap-question · status `answered` · impact `plan-detail` · plan pp. 17 · affects: Receiver candidates, AirPlay route

- Plan: android-airplay-server: "Open source, GPL-3.0, built on UxPlay"; "7.0+"
- Finding: The upstream Android receiver says it works with iOS/iPadOS and macOS senders and other implementations, needs Android 7.0+, and decodes H.264 and H.265. Its README does not mention visionOS. A search of its tracker found no iOS 26/27 or visionOS compatibility reports.
- Source (1-primary): https://github.com/jqssun/android-airplay-server
- Quote:

  > works with iOS/iPadOS, macOS devices as well as other sender implementations" ... "Android 7.0+, including Android TV" ... "Screen mirroring with H.264 and H.265 (HEVC) video decoding

- Note: Repo pushed 2026-10-19, GPL-3.0, 56 open issues.

### FUP2-44

**iPad screen sizes, for the iPad landing figure** · gap-question · status `answered` · impact `plan-detail` · plan pp. 2, 16 · affects: Decisions table (Apple device for the AirPlay test), AirPlay route (What each source puts on the panel), Designs (no iPad board)

- Plan: "883 x 1920 px strip, for an iPhone 17 screen of 1206 x 2622 px" / "iPhone, iPad or Vision Pro; each lands differently on the panel"
- Finding: Apple's iPad comparison page lists displays of 2752-by-2064, 2420-by-1668, 2732-by-2048, 2360-by-1640 and 2316-by-1512 among its first columns. All are much less elongated than the iPhone 17's 2622 x 1206 used in the plan, so the iPhone strip figure does not carry over to an iPad. No iPad landing figure can be given until the owner names a model. The page text is a flattened table, so which resolution belongs to which model was not verified.
- Source (1-primary): https://www.apple.com/ipad/compare/
- Quote:

  > 2752-by-2064 resolution at 264 ppi" ... "2420-by-1668 resolution at 264 ppi" ... "2732‑by‑2048 resolution at 264 ppi" ... "2360‑by‑1640 resolution at 264 ppi" ... "2316‑by‑1512 resolution at 326 ppi

- Note: Page read 2026-12-07. Later columns list older models, e.g. 2388-by-1668 and 2048-by-1536.

### FUP2-45

**The sender sizes its stream to the receiver's advertised screen** · gap-question · status `answered` · impact `plan-detail` · plan pp. 24 · affects: AirPlay route, Risks (Feed sizes on the panel)

- Plan: "The 883 x 1920 strip and the 1080 x 608 band are fit-to-panel math. How a receiver scales and rotates the feed on this portrait-mounted panel is unknown until the test."
- Finding: In an android-airplay-server report, an iPhone 16e sent 1000x2162 video to a receiver advertising 1080x2400: the sender sized its stream to fit the screen the receiver advertised. A contributor's fix made the receiver scale its advertised size to the decoder's limits. Where a feed lands therefore depends on the resolution and orientation the receiver advertises, not only on panel math. This supports keeping the plan's feed sizes marked as estimates until the test.
- Source (2-independent-technical): https://github.com/jqssun/android-airplay-server/issues/30
- Quote:

  > It decides to send the receiver video of size: 1000x2162, seeing that it should fit within the receiver's advertised screen resolution.

- Note: Opened 2026-07-15, closed 2026-07-16. The maintainer said the fix ships in the latest build and the reporter confirmed it on 2026-07-17. User report with logs.

### Not found (followup-2)

- Whether ws:// from a plain-http LAN page actually works in current Chrome for Android and iOS Safari (MDN's wording says most browsers no longer support WebSockets in insecure contexts) (looked: MDN Writing WebSocket client applications; MDN Mixed content; Chrome Local Network Access post)
- Whether Safari/iOS applies an LNA-style rule to web pages reaching LAN addresses (looked: Chrome LNA post (links only Apple's app-level local network permission); WebKit Safari 26.0 post)
- Whether Chrome had extended LNA gating (and its mixed-content exemption) to WebSockets by Dec 2026 (looked: Chrome LNA blog post and its Markdown export (says 'soon'))
- Owner's choice between one web bundle and per-app bundles, and where the app registry lives (looked: Plan pp.8, 9, 22, 23 (owner decision; no external source applies))
- Data sources for the photos and calendar apps, and whether 'photos' means camera capture or a gallery (looked: Plan pp.1, 11, 14, 21 (owner decision))
- Whether the home-view board shows a 'Gallery' icon (looked: Board not accessible in this task; plan p.12 lists no icon labels)
- Any public iCloud Photos API (looked: Apple Support 108314 (Shared Albums); iCloud 'Share a calendar' guide)
- Apple documentation of iCloud CalDAV access for third-party apps (looked: iCloud 'Share a calendar on iCloud.com' page; search for public calendar sharing)
- Google Photos Picker API scope name and how long access to picked items lasts (looked: developers.google.com/photos/picker get-started-picker and picking-experience pages)
- Whether an unpublished, owner-only app in Testing status may use the Google Photos Ambient API (looked: Ambient API 'About' and 'Configure your app' pages)
- Whether GeckoView's bundled root list includes ISRG Root X1 (stated for GeckoView itself) (looked: GeckoRuntimeSettings.Builder javadoc; Let's Encrypt 2023 post (covers Firefox Mobile only); search for GeckoView NSS roots)
- Whether this Mirror's Android 6.0.1 CA store was ever updated to include ISRG Root X1 (looked: Needs an on-device check in Phase 1; no public source)
- Certificate chains of the OTA host, store backend and render provider (looked: Those hosts are not chosen in the plan; only api.weather.gov was checked)
- A 2026 primary statement of whether Android WebView defaults to the Android or the Chrome root store (looked: Chrome Root Store FAQ (does not mention WebView); NVISO July 2026 post (quotes a code comment only))
- Landing figure for the owner's iPad (looked: Owner has not named a model; Apple iPad compare page gives resolutions only)
- iOS/iPadOS/visionOS 26-27 compatibility reports for the eoleedi and Jheenz Android 6.0 forks (looked: GitHub API: both repos have issues disabled)
- iOS 26/27, iPadOS or visionOS compatibility reports in jqssun/android-airplay-server (looked: gh issue search for 'iOS 26', 'iOS 27', 'iPadOS', 'Vision Pro', 'visionOS' in that repo)
- Reports of release (non-beta) iOS 27.x mirroring to UxPlay (looked: UxPlay issues #535 and #540 (beta builds only); #647 (Vision Pro only))

## Follow-up 3: GPU and measurement, gate criteria, store and Tier 2, undistortion and Rust, uncovered claims (`followup-3`)

53 findings; 78 tool calls.


### FUP3-01

**Hardware WebRender on the Adreno 306 (GeckoView 143 built-in blocklist)** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 11, 24 · affects: Hardware table (GPU row, p.11), Phase 2, Phase 3, Risks

- Plan: GPU (Adreno 306, integrated) / rendering + ML delegate / compositing the UI, MediaPipe GPU delegate for pose / limited; measure fps, prefer the lite models
- Finding: At the Firefox 143.0.4 release tag, Gecko's built-in Android blocklist does not block hardware WebRender (GPU compositing) on any Adreno GPU. FEATURE_WEBRENDER is blocked only on Mali-4xx (no GLES 3), PowerVR Rogue G6110, Vivante GC7000UL and certain PowerVR driver builds; every other renderer gets FEATURE_STATUS_OK. In source, then, GeckoView 143 should composite the UI on the Adreno 306 rather than fall back to software WebRender. No source states that it actually does on this unit's Android 6 driver, and runtime fallback and the downloaded blocklist are separate paths, so Phase 2 must check it on the unit (FUP3-07).
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/widget/android/GfxInfo.cpp
- Quote:

  > if (aFeature == FEATURE_WEBRENDER) { ... if (isMali4xx) { // Mali 4xx does not support GLES 3. *aStatus = nsIGfxInfo::FEATURE_BLOCKED_DEVICE; aFailureId = "FEATURE_FAILURE_NO_GLES_3"; } else if (isPowerVrG6110) { ... } else if (isVivanteGC7000UL) { ... } else if (isPowerVrFenceSyncCrash) { ... } else { *aStatus = nsIGfxInfo::FEATURE_STATUS_OK; }

- Note: Read with gh at tag FIREFOX_143_0_4_RELEASE of mozilla-firefox/firefox (repo pushed 2026-12-08T03:57Z). The mapping of the pinned AAR 143.0.20251003115653 (AND-13) to this exact tag was not verified; FIREFOX_143_0_RELEASE also exists. These rules run only when aDriverInfo is empty (code comment: 'Don't evaluate special cases when evaluating the downloaded blocklist').

### FUP3-02

**Adreno 306 graphics API level** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Hardware table (GPU row, p.11), Track C, Phase 2, Phase 4

- Plan: GPU (Adreno 306, integrated) ... compositing the UI, MediaPipe GPU delegate for pose
- Finding: Qualcomm's APQ8016E page gives the Adreno 306 as supporting OpenGL ES 3.0, plus DirectX 9.3 and OpenCL; it lists no Vulkan. That clears the GLES 3 floor Gecko applies to WebRender (FUP3-01) and bears on WebGL2 (FUP3-05). Whether the unit's Android 6.0.1 driver exposes a full ES 3.0 context has to be read off the device.
- Source (1-primary): https://www.qualcomm.com/products/technology/processors/application-processors/apq8016e
- Quote:

  > Qualcomm® Adreno™ 306 GPU supports OpenGL ES 3.0, and DirectX 9.3 for next-generation media players.

- Note: CNX Software (29 Sep 2016) lists 'Adreno 306 GPU with support for OpenGL ES 3.0/2.0/1.1, OpenCL 1.1e (Android only), DirectX 9.3 (Windows 10 only)'. The Qualcomm page carries no date.

### FUP3-03

**Adreno 3xx WebRender limits that add frame and startup cost** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22, 24 · affects: Phase 2, Phase 3, Risks, Testing and audit strategy (performance budget)

- Plan: GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question. Must be measured, not assumed. / Target 60fps for the home view
- Finding: GeckoView 143 turns off two WebRender features for every 'Adreno (TM) 3' renderer. The shader program-binary cache is off because loading binaries 'fails more often than not', which implies shaders are compiled at every start. Partial present is also blocked, because of rendering issues (bug 1695771). WebRender's GL layer adds a 128-byte PBO upload stride and VAO rebinding on Adreno 3xx. None of this turns off GPU compositing, but these are known costs for this GPU family, and the Phase 3 gate (60fps at 1080x1920) has to absorb them.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/widget/android/GfxInfo.cpp
- Quote:

  > // Program binaries are known to be buggy on Adreno 3xx. While we haven't // encountered any correctness or stability issues with them, loading them // fails more often than not, so is a waste of time. Better to just not // even attempt to cache them. See bug 1615574. ... // Block partial present on some devices due to rendering issues. // On Mali-Txxx due to bug 1680087 and bug 1707815. // On Adreno 3xx GPUs due to bug 1695771.

- Note: gfx/wr/webrender/src/device/gl.rs at the same tag: 'let is_adreno_3xx = renderer_name.starts_with("Adreno (TM) 3");' ... '// On Adreno 3xx, alignments of < 128 bytes can result in corrupted // glyphs. See bug 1696039.' ... '// On some Adreno 3xx devices the vertex array object must be unbound and rebound after // an attached buffer has been orphaned.' No source quantifies these costs on this unit.

### FUP3-04

**WebGL is not blocklisted on the Adreno 306** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Track C, Phase 4, Hardware table (GPU row, p.11)

- Plan: MediaPipe GPU delegate for pose
- Finding: GeckoView 143's Android WebGL rule (FEATURE_WEBGL_OPENGL) blocks only 'Adreno 200' and 'Adreno 205' renderers, plus one device codenamed 'ville', so WebGL is allowed on the Adreno 306. API 23 changes one path only. The AndroidHardwareBuffer shared surface for out-of-process WebGL is enabled at API 26 and above, so the Mirror uses another surface-sharing path; in the code read, WebGL itself is not gated by API level. Gecko's GL-level feature removals name the Adreno 320 and 420, not the 306.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/widget/android/GfxInfo.cpp
- Quote:

  > if (aFeature == FEATURE_WEBGL_OPENGL) { if (mGLStrings->Renderer().Find("Adreno 200") != -1 || mGLStrings->Renderer().Find("Adreno 205") != -1) { *aStatus = nsIGfxInfo::FEATURE_BLOCKED_DEVICE; aFailureId = "FEATURE_FAILURE_ADRENO_20x";

- Note: gfx/thebes/gfxPlatform.cpp at the same tag: '// Enable gl::SharedSurface of AndroidHardwareBuffer when API version is 26+ // and out-of-process WebGL is enabled.' gfx/gl/GLContext.cpp: 'if (Renderer() == GLRenderer::AdrenoTM320) { MarkUnsupported(GLFeature::standard_derivatives); }'; its renderer list names Adreno (TM) 305/320/330/420 but not 306. No source states the performance of the non-AHardwareBuffer path.

### FUP3-05

**WebGL2 in GeckoView 143 on this GPU** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Track C, Phase 4, Risks

- Plan: MediaPipe GPU delegate for pose / limited; measure fps, prefer the lite models
- Finding: Nothing in GeckoView 143's source blocks WebGL2 on the Adreno 306. A WebGL 2 context is created only when the GL context supports a fixed list of features, among them 3D textures, sampler objects, transform feedback, uniform buffer objects and texture_storage; otherwise creation fails with 'WebGL 2 requires support for the following features'. The Adreno 306 is specified for OpenGL ES 3.0 (FUP3-02), but no fetched source shows the unit's Android 6 driver exposing every listed feature. Whether WebGL2 is available is a one-line test on the device. If WebGL2 fails, MediaPipe falls back to WebGL 1 (VIS-13).
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/dom/canvas/WebGL2Context.cpp
- Quote:

  > static const gl::GLFeature kRequiredFeatures[] = { gl::GLFeature::blend_minmax, ... gl::GLFeature::sampler_objects, ... gl::GLFeature::texture_3D, ... gl::GLFeature::texture_storage, gl::GLFeature::transform_feedback2, gl::GLFeature::uniform_buffer_object, gl::GLFeature::uniform_matrix_nonsquare, gl::GLFeature::vertex_array_object}; ... "WebGL 2 requires support for the following" " features: %s",

- Note: Read at tag FIREFOX_143_0_4_RELEASE. The file does not state which GLES version these features correspond to.

### FUP3-06

**WebGPU is off on Android in GeckoView 143** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11 · affects: Track C, Phase 4

- Plan: MediaPipe GPU delegate for pose
- Finding: GeckoView 143 blocks WebGPU on every Android device by default, so on the Mirror any MediaPipe GPU delegate must run on WebGL (FUP3-04, FUP3-05).
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/widget/android/GfxInfo.cpp
- Quote:

  > if (aFeature == FEATURE_WEBGPU) { // Ensure WebGPU is disabled by default on Android until it is better // tested. *aStatus = nsIGfxInfo::FEATURE_BLOCKED_DEVICE; aFailureId = "FEATURE_FAILURE_WEBGPU_ANDROID";

- Note: VIS-13 reports that MediaPipe's docs name WebGL/WebGPU for the GPU delegate.

### FUP3-07

**Telling GPU from software WebRender on the unit** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21, 24 · affects: Phase 2, Phase 3, Risks

- Plan: Gate: our engine renders full-screen at 1080x1920 and survives reboot. / Must be measured, not assumed.
- Finding: Gecko reports its compositor in windowUtils.layerManagerType. Mozilla's own reftest harness treats a value starting with 'WebRender (Software' as software WebRender (SWGL). about:support's graphics data reads the same field (Troubleshoot.sys.mjs), and about:support is registered across Gecko (nsAboutRedirector). glass-host can therefore confirm the GPU path on the unit, by opening about:support or reading the field over remote debugging, and that check belongs in the Phase 2 gate. I did not test whether about:support renders inside a third-party GeckoView app.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/layout/tools/reftest/manifest.sys.mjs
- Quote:

  > sandbox.swgl = g.windowUtils.layerManagerType.startsWith( "WebRender (Software" );

- Note: toolkit/modules/Troubleshoot.sys.mjs (same tag): 'data.windowLayerManagerType = winUtils.layerManagerType;'. docshell/base/nsAboutRedirector.cpp: '{"support", "chrome://global/content/aboutSupport.xhtml",'.

### FUP3-08

**GeckoView's remote-debugging switch** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 2, Track B (glass-host), Testing and audit strategy (performance budget)

- Plan: Performance budget, measured on the device.
- Finding: GeckoView 143's GeckoRuntimeSettings.Builder has remoteDebuggingEnabled(boolean), so a glass-host measurement build can turn DevTools access on. GeckoView then listens on the abstract socket @<package>/firefox-debugger-socket. Whether release builds ship with it off is the owner's call; no source sets a rule.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/mobile/android/geckoview/src/main/java/org/mozilla/geckoview/GeckoRuntimeSettings.java
- Quote:

  > /** * Set whether remote debugging support should be enabled. * * @param enabled True if remote debugging should be enabled. * @return This Builder instance. */ public @NonNull Builder remoteDebuggingEnabled(final boolean enabled) {

- Note: mobile/shared/modules/geckoview/GeckoViewRemoteDebugger.sys.mjs (same tag): '// Socket address for USB remote debugger expects // @ANDROID_PACKAGE_NAME/firefox-debugger-socket.'

### FUP3-09

**about:debugging finds a custom GeckoView app over ADB** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 1, Phase 2, Phase 3, Testing and audit strategy (performance budget)

- Plan: Performance budget, measured on the device.
- Finding: Desktop about:debugging finds Android runtimes by running 'cat /proc/net/unix' over ADB and keeping every socket whose name contains 'firefox-debugger-socket', whatever the package. A package it doesn't recognise is listed as 'Firefox (<package>)'. With remote debugging on (FUP3-08), glass-host therefore shows up over USB just like Firefox for Android. This needs an authorised ADB link, which is Phase 1 work.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/main/devtools/client/shared/remote-debugging/adb/adb-device.js
- Quote:

  > const query = "cat /proc/net/unix"; ... // Filter to lines with "firefox-debugger-socket" ... l.includes("firefox-debugger-socket")

- Note: Read on main, the desktop side. adb-runtime.js (main): 'default: // Unknown package name return `Firefox (${packageName})`;'.

### FUP3-10

**DevTools' supported version window vs a frozen GeckoView 143** · gap-question · status `answered` · impact `plan-changing` · plan pp. 22, 24 · affects: Phase 0 (pin toolchains), Phase 2, Phase 3, Phase 4, Testing and audit strategy (performance budget)

- Plan: Performance budget, measured on the device. ... These are gates, not aspirations, and they run on the 410E, not a fast laptop.
- Finding: Current desktop DevTools officially support a remote runtime from version (local major - 3).0a1 up to, but not including, (local major + 1).0a1. For a GeckoView 143 runtime the supported desktop versions are therefore Firefox 143 to 146. Desktop Firefox 147 or later reports the Mirror's engine as TOO_OLD, and that includes the Firefox 159.0 bundled with Playwright 1.65.0 (FUP3-19). The on-device fps and memory gates therefore need a second pinned tool in Phase 0: an old desktop Firefox between 143 and 146 (143.0.4 is archived, FUP3-20). The alternative is the on-device ProfilerController route (FUP3-14).
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/main/devtools/client/shared/remote-debugging/version-checker.js
- Quote:

  > // DevTools backward compatibility policy allows to debug Firefox Release // from Nightly, which are usually 2 versions apart, but around release time // Nightly is bumped before release, so we accept 3 versions of gap. minVersion: localMajorVersion - 3 + ".0a1", // The maximum version is the first excluded from the support range. That's why we // increase the current version by 1 and use ".0a1" to point to the first Nightly. // We do not support forward compatibility at all. maxVersion: localMajorVersion + 1 + ".0a1",

- Note: Read on main (repo pushed 2026-12-08). If desktop and runtime share major 143, the same file also flags TOO_RECENT when the runtime build is more than 7 days newer than the desktop build ('runtimeDate - localDate > 7 * MS_PER_DAY'). The about:debugging docs put the limit more loosely, as 'more than one major version older'. I did not read the current desktop stable version from a Mozilla page.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/mozilla-firefox/firefox/blob/main/devtools/client/shared/remote-debugging/version-checker.js

  > // DevTools backward compatibility policy allows to debug Firefox Release // from Nightly, which are usually 2 versions apart, but around release time // Nightly is bumped before release, so we accept 3 versions of gap. minVersion: localMajorVersion - 3 + ".0a1", ... // We do not support forward compatibility at all. maxVersion: localMajorVersion + 1 + ".0a1", ... const isTooOld = Services.vc.compare(runtimeVersion, minVersion) < 0; | aboutdebugging.ftl: "The connected browser has an old version ({ $runtimeVersion }). The minimum supported version is ({ $minVersion }). This is an unsupported setup and may cause DevTools to fail." | Playwright v1.65.0 release notes: "Mozilla Firefox 159.0". Checked: desktop 143.0.4 buildID 20251003115653 matches the last GeckoView 143 on Maven (143.0.20251003115653), so the same-major 7-day build-date check also passes. TOO_OLD is a warning, not a block: RuntimePage.js still lists the debug targets.

### FUP3-11

**A too-old runtime gets a warning, not a block** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 2, Phase 3, Testing and audit strategy (performance budget)

- Plan: Performance budget, measured on the device.
- Finding: For a runtime outside the window, about:debugging shows a WARNING-level message saying the setup is unsupported and 'may cause DevTools to fail'. Only the Fennec 68 case is an ERROR. The connection is not refused, but measurements taken across the version gap come from an unsupported setup and should not count as gate evidence without cross-checking.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/main/devtools/client/locales/en-US/aboutdebugging.ftl
- Quote:

  > about-debugging-browser-version-too-old = The connected browser has an old version ({ $runtimeVersion }). The minimum supported version is ({ $minVersion }). This is an unsupported setup and may cause DevTools to fail. Please update the connected browser. <a>Troubleshooting</a>

- Note: devtools/client/aboutdebugging/src/components/CompatibilityWarning.js (main): 'const messageLevel = status === COMPATIBILITY_STATUS.TOO_OLD_FENNEC ? MESSAGE_LEVEL.ERROR : MESSAGE_LEVEL.WARNING;'

### FUP3-12

**about:debugging USB setup (Mozilla docs)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 1, Phase 2

- Plan: Performance budget, measured on the device.
- Finding: Mozilla's about:debugging docs give the USB path: install adb only, enable Android 'USB debugging' and the app's remote-debugging setting, connect a cable, and apps with the setting on appear in about:debugging. The docs name Firefox for Android, not third-party GeckoView apps; the code in FUP3-09 shows those are discovered too. The docs also warn when the remote Firefox is 'more than one major version older'.
- Source (1-primary): https://source.firefox.dev/docs/devtools-user/about_colon_debugging/index.html
- Quote:

  > Enable "USB debugging" in the Android Developer settings. ... Note: You do not need to install the full Android Studio SDK. Only adb is needed. ... All Firefox apps with the "Remote Debugging via USB" setting enabled will now appear in about:debugging. ... If the version of Firefox on your remote device is more than one major version older

- Note: firefox-source-docs.mozilla.org/devtools-user/about_colon_debugging/index.html redirects (301) to this URL.

### FUP3-13

**Firefox Profiler's remote guide expects desktop Nightly** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 2, Phase 3, Phase 4, Testing and audit strategy (performance budget)

- Plan: Target 60fps for the home view; measured fps for Tier 1 try-on
- Finding: The Firefox Profiler guide profiles an Android Gecko app from desktop through about:debugging over USB, using the 'Profile Performance' panel; results open in profiler.firefox.com. The guide says to use desktop Firefox Nightly, which is outside the supported window for a frozen GeckoView 143 runtime (FUP3-10). The plan must therefore name the desktop build used for profiling, or profile on the device instead (FUP3-14).
- Source (1-primary): https://github.com/firefox-devtools/profiler/blob/main/docs-user/guide-remote-profiling.md
- Quote:

  > To profile a Gecko Android build, you have to connect it to a Desktop Firefox browser. Please use [Firefox Nightly](https://www.mozilla.org/en-US/firefox/channel/desktop/#nightly) for this. ... click the _Profile Performance_ button. ... A new tab will open in [https://profiler.firefox.com/](https://profiler.firefox.com/) with the collected profile ready for inspection.

- Note: Repo firefox-devtools/profiler pushed 2026-12-07. The guide warns that regular (non-'shippable') treeherder GeckoView builds lack uploaded symbols. Whether the Maven release AARs have symbols was not checked.

### FUP3-14

**On-device profiling with GeckoView's ProfilerController** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Phase 2, Phase 3, Phase 4, Capability API / Control protocol, Testing and audit strategy (performance budget)

- Plan: Target 60fps for the home view; measured fps for Tier 1 try-on
- Finding: GeckoView 143 lets the host app run the Gecko profiler itself. ProfilerController.startProfiler(threadFilters, features) starts it, and stopProfiler() returns the profile as a gzip-compressed JSON byte array. glass-host could expose a debug-only 'capture profile' command over the Control protocol and save the file for analysis. That avoids desktop about:debugging and its version window altogether. I found no fetched page showing profiler.firefox.com loading such a file.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/mobile/android/geckoview/src/main/java/org/mozilla/geckoview/ProfilerController.java
- Quote:

  > public static void startProfiler( @NonNull final String[] aFilters, @NonNull final String[] aFeaturesArr) { ... * Stop the profiler and capture the recorded profile. This method is asynchronous. * * @return GeckoResult for the captured profile. The profile is returned as a byte[] buffer * containing a gzip-compressed payload (with gzip header) of the profile JSON. */ public static @NonNull GeckoResult<byte[]> stopProfiler() {

- Note: Read at tag FIREFOX_143_0_4_RELEASE.

### FUP3-15

**Measuring the memory ceiling on the unit** · gap-question · status `answered` · impact `plan-detail` · plan pp. 22 · affects: Testing and audit strategy (performance budget), Phase 3, Phase 4, Phase 6

- Plan: a memory ceiling taken from the real unit
- Finding: Android's dumpsys provides the method. 'adb shell dumpsys meminfo [-d] package_name|pid' snapshots a process's memory in KB with a PSS total, and PSS sums across processes to give real RAM use. 'adb shell dumpsys procstats --hours 3' tracks PSS, USS and RSS over time. If glass-host's GeckoView runs content in more than one process (not checked here), the ceiling should be the summed PSS. The same page documents 'dumpsys gfxinfo <package> framestats' for UI frame timing, but I did not check whether it sees frames Gecko composites itself.
- Source (1-primary): https://developer.android.com/tools/dumpsys
- Quote:

  > adb shell dumpsys meminfo [-d] package_name|pid ... A characteristic of the PSS measurement is that you can add up the PSS across all processes to determine the actual memory being used by all processes. ... adb shell dumpsys procstats --hours 3

- Note: The page notes that 'some details of the output differ across platform versions.'

### FUP3-16

**The engine for the Mac preview and visual tests is unspecified** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 5, 21, 23 · affects: WebView section (p.5), CLAUDE.md (Commands), Phase 0, Testing and audit strategy

- Plan: We design against a known, bundled engine so the UI behaves identically in dev and on the glass. / `pnpm dev` start the home view + mock Capability API + preview / `pnpm test:visual` visual regression at 1080x1920
- Finding: The plan never names the engine or version behind the Mac preview (pnpm dev) or the visual snapshots (pnpm test:visual). 'Behaves identically in dev and on the glass' can hold only if both run Gecko 143, and even then platform differences remain (FUP3-17). The sourced options are: desktop Firefox 143.0.4 driven by geckodriver (FUP3-20, FUP3-21); Playwright's patched Firefox at a nearby but different version (FUP3-18, FUP3-19); or snapshots taken on the unit through glass-host. The owner must pick one before Phase 0 pins toolchains.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal gap; needs an owner decision.

- **Verifier:** upheld (high confidence).
  Source: docs/build-plan.pdf (pp.5, 18, 23)

  > p.5: "We design against a known, bundled engine so the UI behaves identically in dev and on the glass." p.18: "pnpm dev serves the home view locally; the tooling/preview harness frames it at exactly 1080x1920 so you audit the real aspect on the laptop." p.23: "`pnpm test:visual` visual regression at 1080x1920". None of the 27 pages names Playwright, Firefox, geckodriver or any engine version. Gecko is capped at 143: android-sdk.configure has min_sdk_version="21" at FIREFOX_143_0_4_RELEASE and min_sdk_version="26" at FIREFOX_144_0_RELEASE. archive.mozilla.org/pub/firefox/releases/143.0.4/ lists mac/. The geckodriver Support table gives 0.36.0 a Firefox minimum of 115 ESR and no maximum.

### FUP3-17

**Same engine, different text rendering on Android 6** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 5 · affects: WebView section (p.5), packages/ui design system, Testing and audit strategy (visual regression), CLAUDE.md (Conventions), Phase 0, Phase 3

- Plan: We design against a known, bundled engine so the UI behaves identically in dev and on the glass.
- Finding: Matching engine versions do not guarantee identical behaviour. On Android API 23 and below, GeckoView 143 turns off OpenType font variations (gfxAndroidPlatform::CheckVariationFontSupport returns false) because the system FreeType is too old. The Mirror runs Android 6.0.1, which is API 23. A design system built on variable fonts (variable weights, font-variation-settings) would render one way in a desktop preview and another on the glass, and Mac-side visual-regression snapshots would not catch it. packages/ui should ship static font instances, or the baselines should come from the unit.
- Source (1-primary): https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/gfx/thebes/gfxAndroidPlatform.cpp
- Quote:

  > bool gfxAndroidPlatform::CheckVariationFontSupport() { // Don't attempt to use variations on Android API versions up to Marshmallow, // because the system freetype version is too old and the parent process may // access it during printing (bug 1845174). return jni::GetAPIVersion() > 23; }

- Note: The code read does not show what Gecko renders when variations are off. Other platform differences, such as installed fonts and GPU paths, were not surveyed.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/mozilla-firefox/firefox/blob/FIREFOX_143_0_4_RELEASE/gfx/thebes/gfxAndroidPlatform.cpp

  > bool gfxAndroidPlatform::CheckVariationFontSupport() { // Don't attempt to use variations on Android API versions up to Marshmallow, // because the system freetype version is too old and the parent process may // access it during printing (bug 1845174). return jni::GetAPIVersion() > 23; } | gfxPlatform.cpp at the same tag: "if (!gfxPlatform::HasVariationFontSupport()) { // Ensure variation fonts are disabled and the pref is locked. Preferences::SetBool(FONT_VARIATIONS_PREF, false, PrefValueKind::Default); Preferences::SetBool(FONT_VARIATIONS_PREF, false); Preferences::Lock(FONT_VARIATIONS_PREF);" with #define FONT_VARIATIONS_PREF "layout.css.font-variations.enabled"

### FUP3-18

**Playwright cannot run the pinned Gecko** · gap-question · status `answered` · impact `plan-changing` · plan pp. 5, 21 · affects: Testing and audit strategy (visual regression), CLAUDE.md (pnpm test:visual), Phase 0, Phase 6

- Plan: Snapshot the home view and every app at 1080x1920; any unintended pixel change fails the build. / We design against a known, bundled engine so the UI behaves identically in dev and on the glass.
- Finding: If pnpm test:visual uses Playwright, its Firefox is a patched build that tracks recent Firefox Stable. Branded Firefox does not work, and each Playwright version needs its own browser binaries. Playwright snapshots therefore cannot run Gecko 143, and each Playwright upgrade moves them further from the glass.
- Source (1-primary): https://playwright.dev/docs/browsers
- Quote:

  > Playwright's Firefox version matches the recent Firefox Stable build. ... Playwright doesn't work with the branded version of Firefox since it relies on patches. ... Each version of Playwright needs specific versions of browser binaries to operate.

- **Verifier:** not upheld (high confidence). The three doc sentences appear verbatim on playwright.dev/docs/browsers. The conclusion 'Playwright snapshots therefore cannot run Gecko 143' is wrong. Playwright v1.56.0 and v1.56.1 ship an optional 'firefox-beta' browser at browserVersion 143.0b10 (revision 1490, installByDefault false). The registry treats it as a download-on-demand executable, with macOS builds including mac arm64, and the Playwright CDN still serves the mac-arm64 zip (HTTP 200, about 95 MB). Pinning Playwright 1.56.x therefore gives a Playwright-patched Gecko 143 (beta 10) on the Mac. It is still a patched desktop beta, not the GeckoView 143.0 release on Android 6. It is also not the default 'firefox' build, which is 142.0.1 in 1.56.x, 144.0.2 in 1.57.0 and 159.0 in 1.65.0. The rest stands: later Playwright versions move further from the glass.
  Source: https://github.com/microsoft/playwright/blob/v1.56.1/packages/playwright-core/browsers.json

  > { "name": "firefox-beta", "revision": "1490", "installByDefault": false, "browserVersion": "143.0b10" } | registry/index.ts@v1.56.1: "name: 'firefox-beta', browserName: 'firefox', ... installType: firefoxBeta.installByDefault ? 'download-by-default' : 'download-on-demand'"

### FUP3-19

**Firefox versions bundled with Playwright releases** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21 · affects: Phase 0 (pin toolchains), Testing and audit strategy

- Plan: Snapshot the home view and every app at 1080x1920; any unintended pixel change fails the build.
- Finding: No Playwright release bundles Firefox 143. v1.56.0 (2025-10-06) ships Mozilla Firefox 142.0.1, v1.57.0 (2025-11-25) ships 144.0.2, and the newest, v1.65.0 (2026-11-05), ships 159.0, 16 major versions past the pinned GeckoView 143. Pinning Playwright 1.56 or 1.57 gets within one major version of the engine but freezes the test runner at a 2025 release.
- Source (1-primary): https://github.com/microsoft/playwright/releases
- Quote:

  > Mozilla Firefox 142.0.1 ... Mozilla Firefox 144.0.2 ... Mozilla Firefox 159.0

- Note: Read with gh api repos/microsoft/playwright/releases. The three quotes come from the release notes of v1.56.0 (published 2025-10-06), v1.57.0 (2025-11-25) and v1.65.0 (2026-11-05), in that order.

### FUP3-20

**Desktop Firefox 143.0.4 for macOS is still archived** · gap-question · status `answered` · impact `plan-detail` · plan pp. 21 · affects: Phase 0 (pin toolchains), Testing and audit strategy, CLAUDE.md (pnpm dev)

- Plan: Gate: contracts frozen, mocks in place, pnpm dev runs the shell on the Mac.
- Finding: Mozilla's release archive still serves a macOS build of Firefox 143.0.4 (HTTP 200, 'Firefox 143.0.4.dmg'), with SHA256SUMS and a signature file in the parent folder. The Mac preview and visual tests can therefore run the same Gecko release line as the pinned GeckoView. It is still desktop Gecko, not Android GeckoView, so differences like FUP3-17 remain. Being an old release, it should be used only for local preview and tests.
- Source (1-primary): https://archive.mozilla.org/pub/firefox/releases/143.0.4/mac/en-US/
- Quote:

  > Firefox 143.0.4.dmg

- Note: Fetched 2026-12-07 with curl. The parent listing also has SHA256SUMS and SHA256SUMS.asc. Whether 143.0.4 is the exact Gecko revision inside GeckoView 143.0.20251003115653 was not verified.

### FUP3-21

**geckodriver can drive desktop Firefox 143** · gap-question · status `answered` · impact `plan-detail` · plan pp. 23 · affects: Testing and audit strategy, Phase 0, CLAUDE.md (pnpm test:visual)

- Plan: `pnpm test:visual` visual regression at 1080x1920
- Finding: Mozilla's geckodriver support table gives the minimum Firefox for geckodriver 0.34.0 to 0.37.1 as '115 ESR', with no maximum. WebDriver tooling such as Selenium can therefore drive the archived desktop Firefox 143.0.4 for 1080x1920 snapshots, which Playwright cannot do (FUP3-18).
- Source (1-primary): https://source.firefox.dev/docs/testing/geckodriver/Support.html
- Quote:

  > 0.37.1 ... ≥ 3.11 (3.14 Python) ... 115 ESR ... n/a

- Note: The extracted table merged some cells, so which column 'n/a' belongs to is ambiguous. By the stated column order (geckodriver, Selenium min/max, Firefox min/max), '115 ESR' is the Firefox minimum.

### FUP3-22

**Phase 2's gate lacks the promised speed measurement** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 2, 21 · affects: Decisions table, Phase 2, Phase 3

- Plan: How the UI runs / A web UI in a bundled engine (GeckoView), not the stock WebView / Decided / Speed is measured in Phase 2 (p.2) vs Gate: our engine renders full-screen at 1080x1920 and survives reboot. (p.21)
- Finding: The plan contradicts itself. The Decisions table says a Phase 2 speed measurement settles the engine choice, but the Phase 2 gate tests only full-screen rendering and surviving a reboot. Speed is first judged at Phase 3's '60fps', after the home view is built. The owner must either add a measurable speed check to Phase 2, such as a reference page's fps and memory on the unit using FUP3-07 to FUP3-15, or reword the Decisions row.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal (pp.2, 21); no external source settles it.

- **Verifier:** upheld (high confidence).
  Source: docs/build-plan.pdf (pp.2, 21)

  > p.2: "How the UI runs | A web UI in a bundled engine (GeckoView), not the stock WebView | Decided | Speed is measured in Phase 2". p.21: "Phase 2 - Glass host. Build glass-host with the bundled engine; load a placeholder page; set as default HOME. Gate: our engine renders full-screen at 1080x1920 and survives reboot." p.21: "Phase 3 - ... home view at 60fps"

### FUP3-23

**No fallback if the 60fps gate fails** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 21, 22 · affects: Phase 3, Risks, Decisions table

- Plan: home view at 60fps (p.21); Target 60fps for the home view ... These are gates, not aspirations (p.22)
- Finding: No phase says what happens if the home view misses 60fps on the 410E. Other lenses found every engine option frozen at its last API-23 release (AND-10, AND-13, AND-17, AND-18), and FUP3-03 lists known Adreno 3xx WebRender costs, so a miss is a real possibility. The response is an owner decision: a lighter UI and motion budget, a lower target, or another rendering approach. I did not research it further.
- Source (none): (none)
- Quote:

  > (none)

- Note: The AND-* ids are other lenses' findings and were not re-verified here.

- **Verifier:** upheld (medium confidence).
  Source: docs/build-plan.pdf (pp.15, 21, 22, 24)

  > p.21: "home view at 60fps". p.22: "Target 60fps for the home view ... These are gates, not aspirations". p.24: "GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question. Must be measured, not assumed." The plan's only fallback covers Tier 1, not the home view. p.15: "If the on-device chip cannot carry Tier 1 smoothly after measurement, the add-ons that actually move the needle are: ...". The engine freeze is confirmed for GeckoView only: min_sdk_version rises to "26" at FIREFOX_144_0_RELEASE. The other lenses' WebView and Adreno claims were not re-checked.

### FUP3-24

**Phase 4's 'acceptably' and the memory ceiling have no numbers** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 21, 22 · affects: Phase 4, Testing and audit strategy (performance budget), Risks

- Plan: Gate: overlay tracks acceptably on the 410E. (p.21); a memory ceiling taken from the real unit. These are gates, not aspirations (p.22)
- Finding: As written, neither gate can pass or fail. Phase 4 needs a minimum overlay fps and a latency or jitter bound, and the memory gate needs a figure in MB or a rule for deriving one on the unit. No fetched source gives pose or segmentation figures for the Snapdragon 410E or Adreno 306; MediaPipe publishes only Pixel 3 and Pixel 6 reference figures (FUP3-25, FUP3-26). The owner must set the numbers, or define how Phase 1/2 readings set them (method: FUP3-14, FUP3-15).
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal; needs an owner decision.

- **Verifier:** upheld (medium confidence).
  Source: docs/build-plan.pdf (pp.21, 22)

  > p.21: "measure fps on-device. Gate: overlay tracks acceptably on the 410E." p.22: "measured fps for Tier 1 try-on; a memory ceiling taken from the real unit. These are gates, not aspirations". MediaPipe image_segmenter page: "The latency result is the average latency on Pixel 6 using CPU / GPU." The Pixel 3 figure was not re-verified, and the pose page's benchmarks are not in its served HTML.

### FUP3-25

**MediaPipe pose Lite reference throughput** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Phase 4, Track C, Hardware table (GPU row, p.11)

- Plan: limited; measure fps, prefer the lite models (p.11); The web package is @mediapipe/tasks-vision with the lite pose model. (p.14)
- Finding: The Lite pose model card, linked from Google's pose landmarker page, gives about 44 FPS on CPU (XNNPACK) and about 49 FPS on GPU on a Pixel 3. These are reference figures, not 410E figures, and the page gives none for the web (WASM) runtime. Google's current pose landmarker page has no latency table, only input shapes (detector 224x224x3, landmarker 256x256x3).
- Source (1-primary): https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite
- Quote:

  > Pixel 3 throughput for the Lite model is ≈44 FPS (CPU XNNPACK) / ≈49 FPS (GPU).

- Note: Linked as the Lite model card from developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker (ai.google.dev redirects there with a 301). The Hugging Face page says its figures come from the bundled upstream Google model-card PDF; license metadata is apache-2.0. Pose landmarker page: 'Pose detector: 224 x 224 x 3 Pose landmarker: 256 x 256 x 3'.

### FUP3-26

**MediaPipe segmentation: Pixel 6 latency and intended framing** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 21 · affects: Phase 4, Track C

- Plan: MediaPipe Tasks runs pose landmarking and segmentation on-device, in the web layer via WASM with an optional GPU delegate
- Finding: Google's image segmenter page lists Pixel 6 averages: SelfieSegmenter (square, 256x256) at 33.46 ms CPU and 35.15 ms GPU, and SelfieMulticlass (256x256) at 217.76 ms CPU and 71.24 ms GPU. It describes the selfie models as portrait segmenters, with the landscape variant meant for video calls, and gives no subject distance. Whether they hold at the Closet's full-body, mirror-distance framing is untested and belongs in Phase 4's measurement. As with pose, there are no 410E figures.
- Source (1-primary): https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter
- Quote:

  > The latency result is the average latency on Pixel 6 using CPU / GPU. ... 33.46ms ... 35.15ms ... 217.76ms ... 71.24ms ... This model can segment the portrait of a person, and can be used for replacing or modifying the background in an image. ... may be more efficient for applications where the input is always that shape, such as video calls.

### FUP3-27

**Visual regression is required from the first change but built in Phase 6** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 21, 23 · affects: CLAUDE.md (Definition of done, Commands), Phase 0, Phase 6, Testing and audit strategy

- Plan: Passes unit, contract, and visual-regression tests. (p.23) vs Phase 6 - Harden. Visual-regression suite, measured perf budget, OTA with rollback, docs. (p.21)
- Finding: The plan contradicts itself. CLAUDE.md's definition of done requires every change to pass visual-regression tests and lists pnpm test:visual, yet the suite is a Phase 6 deliverable. The baselines are design-board exports at 1080x1920 (p.21), so a minimal harness could exist from Phase 0, but the plan does not say so. The owner must either move a minimal test:visual into the Phase 0 scaffold (engine per FUP3-16) or relax the definition of done until Phase 6.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal; needs an owner decision.

- **Verifier:** upheld (high confidence).
  Source: docs/build-plan.pdf (pp.7, 21, 23)

  > p.23: "## Definition of done for a change ... - Passes unit, contract, and visual-regression tests." and "`pnpm test:visual` visual regression at 1080x1920". p.21: "Phase 6 - Harden. Visual-regression suite, measured perf budget, OTA with rollback, docs." p.21: "The first baselines are the design boards, exported at 1080x1920." The p.7 scaffold reserves an empty folder only: "tooling/ preview/ # device-accurate 1080x1920 harness visual-regression/"

### FUP3-28

**The store is picked after the Phase 0 spec freeze** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 2, 8, 21 · affects: Decisions table, Phase 0, Phase 5, Track D

- Plan: Store behind Closet / The board carries [YOUR STORE] and [PRICE] placeholders / Open / Your pick, before Phase 5 (p.2); define the Capability API / Control protocol / service specs. Gate: contracts frozen, mocks in place (p.21); Weather proxy, catalog/inventory, order webhook (p.8)
- Finding: The order is inverted. The catalog, inventory and order specs freeze in Phase 0, but the store that shapes them is chosen only 'before Phase 5', and the candidates expose different shapes. Shopify has a Storefront cart with a hosted checkoutUrl plus Admin webhooks (FUP3-29 to FUP3-31); WooCommerce's Store API is unauthenticated REST under wc/store/v1 (FUP3-32). The owner must either pick the store before Phase 0 or freeze a store-neutral internal spec with an adapter per store in services/.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal ordering; needs an owner decision.

- **Verifier:** upheld (high confidence).
  Source: https://developer.woocommerce.com/docs/apis/store-api/

  > Plan p.2: "Store behind Closet | The board carries [YOUR STORE] and [PRICE] placeholders | Open | Your pick, before Phase 5". p.21: "Phase 0 ... define the Capability API / Control protocol / service specs. Gate: contracts frozen, mocks in place". p.8: "Weather proxy, catalog/inventory, order webhook". WooCommerce: "This is an unauthenticated API. It does not require API keys or authentication tokens for access." and "Resources in the Store API are all found within the wc/store/v1 namespace". Shopify Admin WebhookSubscriptionTopic lists ORDERS_CREATE.

### FUP3-29

**'Simple e-commerce' and checkout on a mirror with no touchscreen** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 15, 21 · affects: Phase 5, Closet board (Order), Phone remote, Track D

- Plan: The "bring it to me" / order action is simple e-commerce once a garment and image are chosen.
- Finding: The building blocks exist: a Shopify Storefront cart exposes a checkoutUrl. But Shopify says to send buyers to its web checkout to complete the purchase, so payment and address entry happen in a browser checkout. On a mirror with no touchscreen this implies a handoff, such as opening the checkoutUrl on the phone remote or through a QR code, rather than finishing the order on the glass. No fetched source calls this 'simple'. Phase 5's 'end-to-end from pick to order' should name the handoff step.
- Source (1-primary): https://shopify.dev/docs/api/storefront/latest/objects/Cart
- Quote:

  > The URL of the checkout for the cart. ... Use the checkoutUrl field to direct buyers to Shopify's web checkout to complete their purchase.

- Note: Page shows API version 2026-10. The phone or QR handoff is my inference from the quote, not a Shopify statement.

- **Verifier:** upheld (high confidence).
  Source: https://shopify.dev/docs/api/storefront/latest/objects/Cart

  > "checkoutUrl • URL! non-null The URL of the checkout for the cart." ... "Use the checkoutUrl field to direct buyers to Shopify's web checkout to complete their purchase." Plan p.13: "No touch. The glass has no touchscreen, so every action on a board must be reachable from the phone remote."

### FUP3-30

**Shopify variant data for the Closet board** · gap-question · status `answered` · impact `plan-detail` · plan pp. 12 · affects: Closet board, Phase 5, Track D (catalog/inventory spec)

- Plan: Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order
- Finding: Shopify's ProductVariant covers what the board needs. selectedOptions carries option values such as colour and size. Each variant has its own image (falling back to the product image), a price and availableForSale, and quantityAvailable gives the sellable online stock, though it needs token access. The API cannot say whether a store's photos work as pose-anchored overlay art or as try-on garment input; that depends on the merchant's images.
- Source (1-primary): https://shopify.dev/docs/api/storefront/latest/objects/ProductVariant
- Quote:

  > List of product options applied to the variant. ... Image associated with the product variant. This field falls back to the product image if no image is available. ... The sellable quantity of the variant for online sales channels.

- Note: quantityAvailable is marked 'Token access required', and the object 'Requires `unauthenticated_read_product_listings` access scope.' Page shows API version 2026-10.

### FUP3-31

**Shopify order and inventory webhooks** · gap-question · status `answered` · impact `plan-detail` · plan pp. 8 · affects: Track D (order webhook), Phase 5

- Plan: Weather proxy, catalog/inventory, order webhook
- Finding: The plan's 'order webhook' maps to Shopify Admin API webhook topics: orders/create (fires whenever an order is created), orders/paid, inventory_levels/update and products/update. They require the read_orders, read_inventory and read_products scopes respectively.
- Source (1-primary): https://shopify.dev/docs/api/admin-graphql/latest/enums/WebhookSubscriptionTopic
- Quote:

  > The webhook topic for `orders/create` events. Occurs whenever an order is created. ... Requires at least one of the following scopes: read_orders, read_marketplace_orders. ... The webhook topic for `inventory_levels/update` events. Occurs whenever an inventory level is updated. ... Requires the `read_inventory` scope.

- Note: Page shows API version 2026-10.

### FUP3-32

**WooCommerce Store API as an alternative store** · gap-question · status `answered` · impact `plan-detail` · plan pp. 2 · affects: Decisions table (Store behind Closet), Phase 5, Track D

- Plan: Store behind Closet ... Your pick, before Phase 5
- Finding: WooCommerce's Store API is a public, unauthenticated REST API for customer-facing products, cart, checkout and order routes under wc/store/v1. Writes use a Nonce or Cart-Token header. The page does not describe how the checkout endpoint takes payment ('facilitating payment' appears only as a use case), so the no-touch payment step needs the same check as Shopify's. WooCommerce webhooks were not checked.
- Source (1-primary): https://developer.woocommerce.com/docs/apis/store-api/
- Quote:

  > provides public Rest API endpoints for the development of customer-facing cart, checkout, and product functionality. ... This is an unauthenticated API. It does not require API keys or authentication tokens for access. ... Resources in the Store API are all found within the `wc/store/v1` namespace

### FUP3-33

**'Bring It to Me' is undefined for a home unit** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 12, 15, 21 · affects: Closet board, Phase 0, Phase 5, Track D

- Plan: Bring It to Me and Order (p.12); "bring to me"/order action (p.21)
- Finding: The plan never says what 'Bring It to Me' does on a home mirror: shipping, a store hold, or nothing different from Order. No fetched source defines it, and Phase 5's gate ('end-to-end from pick to order') tests only the order path. The owner must define it, or drop it from the Closet board, before the Phase 0 order spec freezes.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal; needs an owner decision.

- **Verifier:** upheld (high confidence).
  Source: docs/build-plan.pdf (pp.12, 15, 21)

  > p.12: "Closet ... Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order". p.15: "The "bring it to me" / order action is simple e-commerce once a garment and image are chosen." p.21: "Phase 5 ... "bring to me"/order action. Gate: end-to-end from pick to order." These are the only mentions in 27 pages, and none defines the action.

### FUP3-34

**Decart for a single captured frame (the plan's cited repo)** · pdf-claim · status `partly-confirmed` · impact `plan-changing` · plan pp. 15, 25 · affects: The Closet try-on (Tier 2 tooling), Phase 5, Engineering principles (Local-first), Sources, services/tryon

- Plan: Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame.
- Finding: Decart does offer hosted photoreal try-on, but the plan's cited examples repo shows it as a live stream. lucy-vton-latest takes a live camera feed and a garment image over WebRTC and streams video back. That conflicts with the plan's single captured frame and with its framing of Tier 2 as the only step that leaves the device. It would also need WebRTC and camera capture in the bundled engine. This agrees with VIS-06; FUP3-53 checks Decart's full model list.
- Source (1-primary): https://github.com/DecartAI/tryon-examples/blob/main/README.md
- Quote:

  > Decart's `lucy-vton-latest` model takes a live camera feed and a garment reference image, then streams back video of the person wearing that garment - all through a WebRTC connection with no server-side rendering.

- Note: Repo is MIT, pushed 2026-10-06. I identified it as the plan's cited Decart link through VIS-06; I did not re-read the PDF's link annotation in this task.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/DecartAI/tryon-examples/blob/main/README.md

  > "Decart's `lucy-vton-latest` model takes a live camera feed and a garment reference image, then streams back video of the person wearing that garment - all through a WebRTC connection with no server-side rendering." ... "The frontend fetches a token, opens the camera, and establishes a WebRTC connection to `lucy-vton-latest`." The plan's p.15 link annotation is https://github.com/DecartAI/tryon-examples.

### FUP3-53

**Does Decart list an image-in/image-out try-on model?** · gap-question · status `answered` · impact `plan-changing` · plan pp. 15 · affects: The Closet try-on (Tier 2 tooling), Phase 5, Sources

- Plan: Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame.
- Finding: No. Decart's model list offers its try-on models (Lucy VTON 3.5 and 3.6) only as Realtime (live streams) and Video (pre-recorded video, processed asynchronously). Its one Image model, Lucy Image 2, is a general editor at 480p or 720p, not a try-on model. A single-frame Tier 2 therefore needs another provider (FUP3-35, FUP3-38), or a general image-edit workaround that Decart does not document as try-on.
- Source (1-primary): https://docs.platform.decart.ai/getting-started/models.md
- Quote:

  > Latest virtual try-on model for live streams ... Latest virtual try-on model for pre-recorded video ... Edits and transforms images at 480p or 720p ... Video models process pre-recorded video asynchronously.

- Note: The page also lists -latest aliases (lucy-vton-latest, lucy-image-latest).

- **Verifier:** upheld (high confidence).
  Source: https://docs.platform.decart.ai/getting-started/models.md

  > "## Realtime models ... | **Lucy VTON 3.6** | `lucy-vton-3.6` | 720p | Virtual try-on (latest) | | **Lucy VTON 3.5** | `lucy-vton-3.5` | 720p | Virtual try-on | ... ## Video models Video models process pre-recorded video asynchronously. ... ## Image models Image models edit and transform images. | **Lucy Image 2** | `lucy-image-2` | 480p, 720p | Image editing |". The researcher's quoted phrases are not verbatim on the current page, but the substance matches.

### FUP3-35

**FASHN Try-On v1.6 as a single-image Tier 2 provider** · gap-question · status `answered` · impact `plan-changing` · plan pp. 14, 15 · affects: The Closet try-on (Tier 2 tooling), Phase 5, services/tryon, Sources

- Plan: Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame.
- Finding: FASHN's Try-On v1.6 API fits the plan's capture-one-frame hybrid. It takes one person image (model_image) and one garment image, returns URLs of the try-on images, and processes inputs at 864x1296. Garment categories are auto, tops, bottoms and one-pieces. FASHN calls it 'optimized for real-time e-commerce integrations', but its own timing table gives about 5 to 17 s per image (FUP3-51). Pricing and retention are in FUP3-37 and FUP3-36.
- Source (1-primary): https://docs.fashn.ai/api-reference/tryon-v1-6
- Quote:

  > Virtual Try-On v1.6 is a fast, lightweight virtual try-on model optimized for real-time e-commerce integrations. ... Primary image of the person on whom the virtual try-on will be performed. ... Reference image of the clothing item to be tried on the `model_image`. ... Input images are processed at 864 × 1296 px.

- Note: Commercial-use terms were not checked. The page says only 'This technology is designed for ethical virtual try-on applications.'

- **Verifier:** upheld (high confidence).
  Source: https://docs.fashn.ai/api-reference/tryon-v1-6

  > "Virtual Try-On v1.6 is a fast, lightweight virtual try-on model optimized for real-time e-commerce integrations." "Primary image of the person on whom the virtual try-on will be performed." "Reference image of the clothing item to be tried on the `model_image`." "category (`auto | tops | bottoms | one-pieces`)" "Input images are processed at 864 × 1296 px." "`performance` | About 5 seconds ... `quality` | About 12–17 seconds, depending on the input resolution" "output": ["https://cdn.fashn.ai/.../output_0.png"]

### FUP3-36

**FASHN data retention and training use** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14, 15 · affects: Engineering principles (Local-first, cloud-optional), Phase 5, services/tryon

- Plan: Seconds per frame, or cloud GPU + bandwidth + a privacy tradeoff (p.14); Treat Tier 2 as opt-in per use, since it is the only step that leaves the device. (p.15)
- Finding: FASHN's docs make the Tier 2 privacy tradeoff concrete. A submitted image URL is fetched only to process the request, and base64 inputs are deleted when the request finishes, with a one-day cleanup backstop. Output images on FASHN's CDN are scheduled for deletion after three days, or kept 60 minutes when return_base64 is used. Customer content is not used for training unless the customer opts in. Request records (parameters and URLs, not images) are not deleted automatically, and there is no deletion endpoint.
- Source (1-primary): https://docs.fashn.ai/api-overview/data-retention-privacy
- Quote:

  > The image is fetched only to process the request. ... Scheduled for deletion after three days. ... Available for 60 minutes after completion. ... FASHN does not use Customer Content to train, fine-tune, or improve its own or third-party AI models ... Not deleted automatically. ... currently no deletion endpoint.

- Note: docs.fashn.ai/fashn-api/data-retention-privacy returned HTTP 404; the api-overview path is the current one.

### FUP3-37

**FASHN API pricing** · gap-question · status `answered` · impact `plan-detail` · plan pp. 14 · affects: Phase 5, services/tryon

- Plan: Seconds per frame, or cloud GPU + bandwidth + a privacy tradeoff
- Finding: FASHN's on-demand API costs $0.075 per credit, with a $7.50 minimum purchase (100 credits). The page's pricing table lists Try-On v1.6 at 1 credit per output, and failed predictions are free.
- Source (1-primary): https://help.fashn.ai/plans-and-pricing/api-pricing
- Quote:

  > $0.075 per credit ... Failed predictions do not consume credits.

- Note: The 1-credit cost comes from a table cell, not a sentence on the page.

### FUP3-38

**Google Vertex AI Virtual Try-On (virtual-try-on-001)** · gap-question · status `answered` · impact `plan-detail` · plan pp. 15 · affects: The Closet try-on (Tier 2 tooling), Phase 5, Sources

- Plan: Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame.
- Finding: Google Cloud's Vertex AI offers a hosted single-image try-on model, virtual-try-on-001. It takes an image of a person plus product photos and returns up to 4 images at the input resolution, with inputs up to 10MB. The model page gives no launch stage, release date, price or data-use terms, and the official pricing page returned no readable content to this fetch.
- Source (1-primary): https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/imagen/virtual-try-on-001
- Quote:

  > `virtual-try-on-001` ... from an image of a person and product photos that you provide ... Maximum number of output images per prompt: 4 ... Supported resolutions: Same as input image ... Maximum image size: 10MB

- Note: Aggregator pages (leads only) list about $0.06 per image and a 2027-03-15 deprecation for virtual-try-on-001; neither was confirmed on a Google page. cloud.google.com/vertex-ai/... redirects (301) to docs.cloud.google.com.

### FUP3-39

**'Fisheye needs undistort' for pose and overlay** · pdf-claim · status `not-found` · impact `plan-changing` · plan pp. 10, 11 · affects: Languages and the lean stack (Rust row), Hardware table (Camera row, p.11), Phase 4, CLAUDE.md (Conventions)

- Plan: fisheye needs undistort (Rust) (p.11); Where Rust genuinely earns its place: the camera undistort (the OV5640 is a fisheye) (p.10)
- Finding: No fetched source says the Mirror's camera image must be undistorted for pose landmarking, segmentation or the garment overlay. The upstream camera docs give no field-of-view or distortion data (FUP3-41), and MediaPipe's model card and pages state no lens requirement (FUP3-43). Only the fisheye lens itself has a source (the teardown, DEV-06). Whether undistortion is needed, and whether a WebGL shader would be enough, has to be measured on the unit in Phase 4 rather than assumed in the stack table.
- Source (none): (none)
- Quote:

  > (none)

- Note: Searched: lulu-mirror-software-only camera/README.md and docs/STATUS.md, the MediaPipe pose and segmenter pages, and the Lite model card.

- **Verifier:** upheld (medium confidence).
  Source: https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md

  > "The RevP21 board has one fixed-focus OV5640 front camera." README.md, docs/STATUS.md and camera/README.md have zero hits for fisheye, field of view, FOV, distort, calibrat or lens. The MediaPipe image_segmenter and pose_landmarker pages fetched here mention no fisheye, distortion or lens requirement. The plan's "fisheye needs undistort (Rust)" (p.11) cites no source for the need.

### FUP3-40

**Camera quirks reported upstream** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 11, 24 · affects: Hardware table (Camera row, p.11), Phase 4, Risks (Camera access)

- Plan: brightness/startup quirks reported (p.11); Preview, photos, and software-encoded video are reported working on a research image with brightness/startup limits (p.24)
- Finding: The upstream camera README confirms the quirks and adds a number. On the research image the camera was dark and noisy, sometimes failed to start, and software recording ran at about 23 fps rather than a guaranteed 30. Phase 4's measured overlay fps may therefore be capped by the camera, below the plan's '1080p30 cap'. The README also says image quality, repeated startup, rotation and A/V sync still need physical acceptance on the new image.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md
- Quote:

  > The original research camera was dark/noisy and sometimes failed to start; software recording was roughly 23 fps rather than guaranteed 30 fps. ... Image quality, repeated startup, photo/video rotation and A/V sync need physical acceptance on the new image before the camera is called ready.

- Note: Repo pushed 2026-10-21; GitHub detects no license. The README mentions checks that 'passed on October 20'. docs/STATUS.md: 'Research image usable with dark/noisy image and intermittent startup limitations'.

### FUP3-41

**Upstream supplies no lens calibration data** · gap-question · status `answered` · impact `plan-changing` · plan pp. 10, 11 · affects: Phase 4, Track C

- Plan: fisheye needs undistort (Rust)
- Finding: The upstream project supplies no lens calibration. Its camera README describes the module only as 'one fixed-focus OV5640 front camera', and its camera patches cover sensor and ISP compatibility, metadata, rotation and video packing. The 'mount-correction' patch changes the reported orientation (front mount 0), not lens geometry. A search of the README and STATUS for fisheye, field of view, distortion, calibration and lens found nothing. Undistortion would therefore need calibration captured on the unit (FUP3-42), a Phase 4 task the plan does not have.
- Source (1-primary): https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md
- Quote:

  > The RevP21 board has one fixed-focus OV5640 front camera.

- Note: camera/mirror-camera-mount-correction.patch: '// User confirmed the 270-degree preview was upside down. With // portrait Display rotation 3, front mount 0 yields preview 90.' The field of view and sample frames the brief suggested looking for are not in camera/README.md or docs/STATUS.md.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/Onemoremichael/lulu-mirror-software-only/blob/main/camera/README.md

  > "The RevP21 board has one fixed-focus OV5640 front camera." camera/mirror-camera-mount-correction.patch: "-        info->orientation = 180; ... +        info->orientation = 0; +        ALOGI("Mirror camera metadata: front, mount 0");". No lens or FOV terms appear in README, STATUS or the camera README.

### FUP3-42

**Fisheye calibration needs captures from the unit** · gap-question · status `answered` · impact `plan-changing` · plan pp. 8, 11 · affects: Phase 4, Track C, Risks

- Plan: fisheye needs undistort (Rust) (p.11); Track C develops against a laptop webcam and the same vision interface it will expose on-device. (p.8)
- Finding: Fisheye undistortion needs a camera matrix K and distortion coefficients D. OpenCV estimates them with cv::fisheye::calibrate from views of a known calibration pattern (the pattern's points and their detected image points), and cv::fisheye::undistortImage then applies them. For the Mirror that means capturing pattern views through the unit's own camera, and no phase includes that step. A laptop webcam has a different lens, so Track C's Mac results will not reflect the unit's distortion unless recorded frames from the unit are used.
- Source (1-primary): https://github.com/opencv/opencv/blob/4.x/modules/calib3d/include/opencv2/calib3d.hpp
- Quote:

  > /** @brief Performs camera calibration @param objectPoints vector of vectors of calibration pattern points in the calibration pattern coordinate space. @param imagePoints vector of vectors of the projections of calibration pattern points. ... @param K Output 3x3 floating-point camera intrinsic matrix ... @param D Output vector of distortion coefficients ... /** @brief Transforms an image to compensate for fisheye lens distortion.

- Note: docs.opencv.org returned HTTP 403 to WebFetch, so the same doxygen text was read from the 4.x header. The repo's default branch is now 5.x.

- **Verifier:** upheld (high confidence).
  Source: https://github.com/opencv/opencv/blob/4.x/modules/calib3d/include/opencv2/calib3d.hpp

  > "/** @brief Performs camera calibration ... @param objectPoints vector of vectors of calibration pattern points in the calibration pattern coordinate space. @param imagePoints vector of vectors of the projections of calibration pattern points. ... @param K Output 3x3 floating-point camera intrinsic matrix" ... "@param D Output vector of distortion coefficients" ... "/** @brief Transforms an image to compensate for fisheye lens distortion." The word 'calibrat' appears nowhere in the 27-page plan.

### FUP3-43

**MediaPipe pose input assumptions** · gap-question · status `answered` · impact `plan-detail` · plan pp. 11, 14 · affects: Phase 4, Track C

- Plan: fisheye needs undistort (Rust)
- Finding: The Lite pose model card says its training images were 'captured via back-facing smartphone cameras'. It scopes the model to single-person fitness and lists multiple people, subjects more than 4 m away and a hidden head as out of scope. It says nothing about lens type, field of view or distortion, and Google's pose page names only rotation, resizing, normalisation and colour conversion as preprocessing. No source says fisheye input must be rectified, so Phase 4 should test raw against rectified frames on the unit at the Closet's framing.
- Source (1-primary): https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite
- Quote:

  > Real-world consented in-the-wild AR images (30K) and fitness pose datasets (85K). ... captured via back-facing smartphone cameras. ... Real-time 3D full-body pose estimation for single-person fitness. ... Multiple people in the same frame, individuals > 4 meters (14 ft) from the camera, or frames where the head is not visible.

- Note: Pose landmarker page (developers.google.com): 'Processing includes image rotation, resizing, normalization, and color space conversion.'

### FUP3-44

**Rust's Android targets and NDK policy** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10, 23 · affects: Phase 0 (native/rust scaffold), Languages and the lean stack (Rust row), Track C

- Plan: Image undistort, frame pipeline, local device agent; compiled to WASM for the browser or JNI for Android
- Finding: Rust supports Android at tier 2, including aarch64-linux-android, armv7-linux-androideabi and thumbv7neon-linux-androideabi. It builds against the most recent LTS NDK and by default supports every API level that NDK supports, so a Rust library for API 23 can be built while the NDK still covers 23 (FUP3-45). The right target depends on the unit's ABI, which the plan lists as unknown. The page does not cover cargo usage or JNI/cdylib loading.
- Source (1-primary): https://doc.rust-lang.org/rustc/platform-support/android.html
- Quote:

  > Rust will support the most recent Long Term Support (LTS) Android Native Development Kit (NDK). ... By default Rust will support all API levels supported by the NDK, but a higher minimum API level may be required if deemed necessary. ... aarch64-linux-android ... armv7-linux-androideabi

### FUP3-45

**The NDK still supports API 23** · gap-question · status `answered` · impact `plan-detail` · plan pp. 10 · affects: Phase 0 (pin toolchains), Phase 2 (glass-host), native/rust

- Plan: Image undistort, frame pipeline, local device agent; compiled to WASM for the browser or JNI for Android
- Finding: The NDK Compatibility wiki lists each dropped API level with the last NDK that supported it. The newest entry is API 19 (KitKat, last in r25), and APIs 21 to 23 are not listed, so the NDK still targets Android 6 (API 23). The downloads page names r30 (30.0.16248370) as the latest LTS. No fetched page states r30's minimum API outright, so Phase 0 should pin the NDK version alongside the other toolchains.
- Source (1-primary): https://github.com/android/ndk/wiki/Compatibility
- Quote:

  > The table below describes API levels that are no longer supported, and the last NDK that supported that release. ... API 19 (KitKat) ... r25

- Note: developer.android.com/ndk/downloads: '## Latest LTS Version (r30)', ndkVersion "30.0.16248370", plus a pre-release r31 beta 1. A date of 'April 28, 2026' appears on that page, but not next to any release.

### FUP3-46

**How a Rust 'local device agent' would run on the unit** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 10 · affects: Phase 0 (scaffold), CLAUDE.md (Commands: pnpm wasm; Tracks: native/rust), Languages and the lean stack, Track B (glass-host)

- Plan: a small, robust local device agent / compiled to WASM for the browser or JNI for Android
- Finding: No fetched source settles how a Rust 'local device agent' would run on a non-root Android 6 unit: as a library inside glass-host via JNI, or as a separate process with its own launch and supervision. The Rust platform page covers targets but not JNI or cdylib loading, and no source in the plan describes a native daemon on this unit. Before Phase 0, the owner must decide whether the agent's duties belong in the Kotlin glass-host instead. That decides whether native/rust, wasm-pack and pnpm wasm go into the scaffold.
- Source (none): (none)
- Quote:

  > (none)

- Note: Needs an owner decision.

- **Verifier:** upheld (medium confidence).
  Source: https://doc.rust-lang.org/rustc/platform-support/android.html

  > Rust Android page: "By default Rust will support all API levels supported by the NDK, but a higher minimum API level may be required if deemed necessary." It has no JNI or cdylib text. Plan p.10: "Perf-critical native | Rust | Image undistort, frame pipeline, local device agent; compiled to WASM for the browser or JNI for Android". p.7: "native/ rust/ # perf-critical: image pipeline, local device agent". The plan never says whether the agent is an in-process library or a separate process.

### FUP3-47

**Rust assigned before any profiling** · gap-question · status `unanswered` · impact `plan-changing` · plan pp. 9, 10, 22, 23 · affects: Engineering principles, Languages and the lean stack, CLAUDE.md (Conventions, Commands), Phase 0

- Plan: Native code (Rust) enters only when a profiled bottleneck justifies it, not by default. (p.9) vs Where Rust genuinely earns its place: the camera undistort ..., the per-frame image pipeline ..., and a small, robust local device agent. (p.10); Rust only for profiled hot paths (camera undistort, frame pipeline). (p.23)
- Finding: The plan contradicts itself. Its principles admit Rust only after a profiler names a bottleneck (pp.9, 22), yet the stack table and CLAUDE.md assign Rust to undistortion, the frame pipeline and a device agent before any profile exists. Undistortion itself is not shown to be needed (FUP3-39). The owner must either keep native/rust out of the Phase 0 scaffold until a Phase 4 profile justifies it, or record a deliberate exception.
- Source (none): (none)
- Quote:

  > (none)

- Note: Plan-internal; needs an owner decision.

- **Verifier:** upheld (medium confidence).
  Source: docs/build-plan.pdf (pp.7, 9, 10, 22, 23)

  > p.9: "Native code (Rust) enters only when a profiled bottleneck justifies it, not by default." p.22: "no native code until a profiler names the bottleneck". Against these, p.10: "Where Rust genuinely earns its place: the camera undistort (the OV5640 is a fisheye), the per-frame image pipeline feeding the overlay, and a small, robust local device agent." p.7 scaffold: "native/ rust/". p.23: "`pnpm wasm` build native/rust to WASM". The CLAUDE.md line itself reads "Rust only for profiled hot paths (camera undistort, frame pipeline)."

### FUP3-48

**'2015 quad-A53': the Snapdragon 410 announcement** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 24 · affects: Risks, Sources

- Plan: GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question.
- Finding: Qualcomm introduced the base Snapdragon 410 on Dec 8, 2013, as 64-bit capable with an Adreno 306 GPU, with sampling expected in the first half of 2014 and devices in the second half. The embedded 410E followed in 2016 (FUP3-49). Neither date is 2015.
- Source (1-primary): https://www.qualcomm.com/news/releases/2013/12/qualcomm-technologies-introduces-snapdragon-410-chipset-integrated-4g-lte
- Quote:

  > Dec 8, 2013 ... Qualcomm Technologies Introduces Snapdragon 410 Chipset with Integrated 4G LTE World Mode for High-Volume Smartphones ... They feature processors that are 64-bit capable along with superior graphics performance with the Adreno 306 GPU

- Note: The page is dated Dec 8, 2013 (search snippets said Dec 9). The fix is a wording change in Risks; no decision depends on the year.

- **Verifier:** not upheld (medium confidence). The substance is confirmed, but the date is a day off. The archived official Qualcomm release (Wayback capture of qualcomm.com/news/releases/2013/12/09/...) shows 'Official Release Timestamp: December 09, 2013', not Dec 8. The live qualcomm.com page returned only a script shell, so 'Dec 8, 2013' could not be confirmed. Confirmed: 64-bit capable, Adreno 306 GPU, sampling in 1H 2014, commercial devices in 2H 2014, and the 410E in 2016 (CNX, Sep 29, 2016). Note that the CNX article the plan itself cites ties the 2025 end date to the mobile 410's availability, which implies a 2015 baseline. The plan's '2015' is therefore loose (announced 2013, shipped 2014) rather than flatly contradicted.
  Source: https://web.archive.org/web/20160927131742/https://www.qualcomm.com/news/releases/2013/12/09/qualcomm-technologies-introduces-snapdragon-410-chipset-integrated-4g-lte

  > "They feature processors that are 64-bit capable along with superior graphics performance with the Adreno 306 GPU ... The Snapdragon 410 processor is anticipated to begin sampling in the first half of 2014 and expected to be in commercial devices in the second half of 2014." ... "Official Release Timestamp: December 09, 2013"

### FUP3-49

**'2015 quad-A53': the Snapdragon 410E launch** · pdf-claim · status `contradicted` · impact `plan-changing` · plan pp. 24 · affects: Risks, Hardware table

- Plan: GeckoView plus a React UI on a 2015 quad-A53 is the biggest open performance question.
- Finding: CNX Software's article on the 410E (APQ8016E) is dated Sep 29, 2016 and describes a quad Cortex-A53 at up to 1.2GHz. It also gave a 10-year availability window 'until 2025', which has now passed. 'A 2015 quad-A53' fits neither the 410 nor the 410E. The plan should say 'a quad-A53 SoC from 2013 (410) / 2016 (410E)' or drop the year.
- Source (2-independent-technical): https://www.cnx-software.com/2016/09/29/qualcomm-is-finally-open-for-business-with-snapdragon-410e-and-600e-processors-for-embedded-iot-applications/
- Quote:

  > Posted on September 29, 2016 ... CPU – Quad ARM Cortex A53 @ up to 1.2GHz per core with both 32-bit and 64-bit support ... with long term availability for 10 years, i.e. until 2025

- Note: Article posted 2016-09-29. The 410E's current availability was not checked. The fix is a wording change.

- **Verifier:** not upheld (medium confidence). The article's facts are confirmed: posted September 29, 2016; '410E (APQ 8016E) ... Quad ARM Cortex A53 @ up to 1.2GHz'; and 'until 2025', a date that has now passed. But the researcher's quote stops mid-sentence. It continues 'until 2025 based on available of Snapdragon 410 mobile version', so CNX counts the 10-year window from the mobile 410's availability. That puts the baseline at 2015 (2025 minus 10). The plan's own cited source therefore supports '2015' as an availability year for the mobile 410, so the plan's phrase is loose, not contradicted. The precise dates are: announced Dec 2013, devices 2H 2014, 410E 2016. Rewording to 'announced 2013 (410E: 2016)' or dropping the year is still reasonable.
  Source: https://www.cnx-software.com/2016/09/29/qualcomm-is-finally-open-for-business-with-snapdragon-410e-and-600e-processors-for-embedded-iot-applications/

  > "Posted on September 29, 2016 ... with long term availability for 10 years, i.e. until 2025 based on available of Snapdragon 410 mobile version. Snapdragon 410E (APQ 8016E) specifications: CPU – Quad ARM Cortex A53 @ up to 1.2GHz per core with both 32-bit and 64-bit s[upport]"

### FUP3-50

**'Established as not feasible on this chip'** · pdf-claim · status `partly-confirmed` · impact `plan-detail` · plan pp. 14, 24 · affects: Risks, Decisions table (Try-on realism), The Closet try-on (Tier 2 row)

- Plan: Real-time photoreal try-on on-device. Established as not feasible on this chip. Treat Tier 2 as cloud/hybrid only. (p.24); Not local on this chip (p.14)
- Finding: The conclusion holds by inference, but 'established' overstates it: no fetched source tests photoreal try-on on the Snapdragon 410E. The closest vendor evidence is Qualcomm's Feb 2023 demo, where the flagship Snapdragon 8 Gen 2 took 'under 15 seconds' to generate one 512x512 Stable Diffusion image (over 1 billion parameters, 20 steps). Real-time diffusion-class rendering on a quad-A53 with an Adreno 306 is therefore far out of reach. The plan should state this as a cited inference, not as established fact.
- Source (1-primary): https://www.qualcomm.com/news/onq/2023/02/worlds-first-on-device-demonstration-of-stable-diffusion-on-android
- Quote:

  > running Stable Diffusion on a smartphone under 15 seconds for 20 inference steps to generate a 512x512 pixel image ... At over 1 billion parameters,

- Note: Post dated Feb 23, 2023; the phone was 'powered by Snapdragon 8 Gen 2 Mobile Platform.' The comparison with the 410E is my inference. Runtimes for GAN-style VITON-HD were not checked.

### FUP3-51

**'Seconds per frame' for Tier 2** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 14 · affects: The Closet try-on (Tier 2 row), Phase 5

- Plan: Seconds per frame, or cloud GPU + bandwidth + a privacy tradeoff
- Finding: FASHN's own docs give about 5 s per image in performance mode, 8 s in balanced and 12 to 17 s in quality for hosted single-image try-on. 'Seconds per frame' is therefore right for a Tier 2 render: it cannot be live, and it suits the plan's capture-one-frame hybrid. The privacy side is covered in FUP3-36.
- Source (1-primary): https://docs.fashn.ai/api-reference/tryon-v1-6
- Quote:

  > About 5 seconds ... About 8 seconds ... About 12–17 seconds, depending on the input resolution

- Note: The page's mode names are performance, balanced and quality.

### FUP3-52

**The lululemon/Peloton link behind the CLAUDE.md boundary** · pdf-claim · status `confirmed` · impact `plan-detail` · plan pp. 5, 22 · affects: CLAUDE.md, Device access and the ownership frame (p.5)

- Plan: This is right-to-repair on hardware the owner possesses. Do not attempt to reach any lululemon/Peloton service.
- Finding: lululemon's Sep 27, 2023 release confirms the link. Peloton became the exclusive digital fitness content provider for lululemon Studio, and its content was 'updated on a weekly basis on the Studio device', so naming Peloton in the boundary has a source. The same release said lululemon would stop selling the Mirror but 'continue to provide ongoing service and support for Mirror devices'. No later end-of-service notice was found (see notFound), so the plan's 'dead servers' premise (p.5) has no source in this lens. The boundary is a policy choice and stands either way.
- Source (1-primary): https://corporate.lululemon.com/media/press-releases/2023/09-27-2023-211026323
- Quote:

  > as Peloton becomes the exclusive provider of digital fitness content to lululemon Studio Members. ... Peloton content will be updated on a weekly basis on the Studio device and companion app, ... lululemon intends to discontinue selling the lululemon Studio Mirror before the end of the year ... and will continue to provide ongoing service and support for Mirror devices.

- Note: Release dated Sep 27, 2023.

### Not found (followup-3)

- Any measurement or vendor statement of GeckoView/Firefox WebRender or WebGL2 behaviour on an actual Adreno 306 (MSM8916/APQ8016) device under Android 6 (looked: Gecko source at FIREFOX_143_0_4_RELEASE: widget/android/GfxInfo.cpp, gfx/wr/webrender/src/device/gl.rs, gfx/gl/GLContext.cpp, dom/canvas/WebGL2Context.cpp, gfx/thebes/gfxPlatform.cpp (these hold source rules only, no device data))
- Pose or segmentation fps/latency for the Snapdragon 410E / Adreno 306, or for MediaPipe's web (WASM) runtime on any low-end Android device; also the latency table that used to be on the pose landmarker page (looked: developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker and image_segmenter; huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite)
- Field of view, intrinsics, distortion coefficients or sample frames for the Mirror's OV5640 lens (looked: Onemoremichael/lulu-mirror-software-only: camera/README.md, the camera lines in docs/STATUS.md, camera/mirror-camera-mount-correction.patch, and a tree grep for camera/calib/fov/sample)
- A lululemon Studio / Mirror end-of-service or server-shutdown notice that would support the plan's 'dead servers' (looked: Two web searches (results covered only 2023); the corporate.lululemon.com release of 2023-09-27, which promises continued support)
- Launch stage, official per-image price and data-use terms for Vertex AI virtual-try-on-001 (looked: docs.cloud.google.com generate-virtual-try-on-images and models/imagen/virtual-try-on-001; cloud.google.com/vertex-ai/generative-ai/pricing (the fetch returned no pricing table))
- FASHN commercial-use terms / terms of service (looked: docs.fashn.ai/api-reference/tryon-v1-6 (says only 'designed for ethical virtual try-on applications'); the terms page was not fetched)
- Mapping of GeckoView AAR 143.0.20251003115653 to a specific Firefox release tag (looked: mozilla-firefox/firefox tags (FIREFOX_143_0_RELEASE and FIREFOX_143_0_4_RELEASE both exist); no fetched page states the mapping)
- A source dating the Mirror's quad-A53 SoC to 2015 (looked: Qualcomm's 2013 Snapdragon 410 release; CNX's 2016-09-29 410E article; Qualcomm's APQ8016E product page (undated))
- A test of photoreal try-on (diffusion or VITON-HD) on a Snapdragon 410E, and VITON-HD's per-image runtime (looked: Qualcomm OnQ Stable Diffusion post (Snapdragon 8 Gen 2 only); FASHN docs (cloud only))
- How a Rust native agent or daemon is launched and supervised on non-root Android 6, and Rust's own JNI/cdylib guidance (looked: doc.rust-lang.org/rustc/platform-support/android.html; the NDK Compatibility wiki; the NDK downloads page)
- WooCommerce webhook topics (e.g., order.created) and how the Store API checkout takes payment (looked: developer.woocommerce.com/docs/apis/store-api/ (payment not described); WooCommerce REST API webhook docs not fetched)
- Whether about:support renders inside a third-party GeckoView app, and whether dumpsys gfxinfo captures frames Gecko composites itself (looked: Gecko source (nsAboutRedirector.cpp, Troubleshoot.sys.mjs); developer.android.com/tools/dumpsys (states neither))
- The current desktop Firefox stable version as of 2026-12-07, from a Mozilla page (looked: Not fetched; Playwright v1.65.0 (2026-11-05) bundles Firefox 159.0, which was used only as a stand-in)
