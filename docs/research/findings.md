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
