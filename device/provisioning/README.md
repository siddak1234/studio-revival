# device/provisioning

Thin wrappers over the upstream tools; vendors no exploits (plan p. 7). This folder serves [Phase 1](../../docs/plan/phase-1-identify-and-access.md), whose gate is "real specs read off the device; nothing flashed" (p. 21).

## Phase 1, step by step

Nothing below writes to the Mirror. Stop at the first step that does not go as described.

1. **Back label.** The FCC ID tells the generation: `2AOSD-RLSYM1R0` is Gen 1 (Qualcomm, Android 6); `VPYLBEE5HY1MW` is Gen 2 (NXP, Android 10), which neither upstream project supports ([DEV-01](../../docs/research/findings.md#dev-01), [DEV-37](../../docs/research/findings.md#dev-37)).
2. **Board label.** lulu-mirror-software-only supports one revision, `MIR63A0-00-P1 / PCA#500240 RevP21`, and reads it only from your word ([DEV-02](../../docs/research/findings.md#dev-02), [DEV-19](../../docs/research/findings.md#dev-19)). The board is inside the case, near mains-powered parts ([DEV-18](../../docs/research/findings.md#dev-18)); opening it is your call.
3. **Connect the micro-USB cable to the Mac.** This drops the Mirror's Ethernet link ([DEV-09](../../docs/research/findings.md#dev-09)).
4. **USB ID.** `system_profiler SPUSBDataType | grep -i -B4 -A2 "05c6\|18d1"`: `05c6:9039` is Gen 1, `18d1:4ee7` is Gen 2.
5. **ADB state.** `adb devices -l`:
   - `device`: ADB is authorized; go to step 6.
   - `unauthorized`, and the glass shows an "Allow USB debugging?" dialog: answer it with scrcpy's OTG keyboard, `scrcpy --otg`, which writes nothing ([DEV-20](../../docs/research/findings.md#dev-20)). Then run `adb devices -l` again.
   - `unauthorized` with no dialog, or no device listed: stop. Every documented route from here writes to the device, against "nothing flashed"; that is [decision 2](../../docs/plan/README.md#decisions-for-the-owner), yours.
6. **Upstream read-only tools.** lulu-mirror-software-only declares no license, so it is run from a local clone, never copied here. Clone it into `upstream/` (gitignored) at the commit these steps were checked against:

   ```sh
   git clone https://github.com/Onemoremichael/lulu-mirror-software-only.git device/provisioning/upstream
   git -C device/provisioning/upstream checkout efddcbdcaafeec087f16f009be6a13f77e0da3c1
   python3 device/provisioning/upstream/mirror.py doctor
   python3 device/provisioning/upstream/mirror.py devices
   # only once step 2 confirmed the board label:
   python3 device/provisioning/upstream/mirror.py inspect --serial <serial> --board mir63a0-revp21
   python3 device/provisioning/upstream/mirror.py verify --serial <serial> --board mir63a0-revp21
   ```

   At that commit, `doctor` checks only the Mac; `devices`, `inspect` and `verify` run only `adb devices`, `fastboot devices`, `getprop`, `uname`, `pm path`, `wm size`, `df` and `fastboot getvar` ([DEV-13](../../docs/research/findings.md#dev-13), [DEV-36](../../docs/research/findings.md#dev-36)). Never run `configure`, `remote`, `bundle`, `plan` or `flash`: they change the device or prepare to. `inspect` and `verify` print the serial; do not commit their output.
7. **Our read-out.** `python3 device/provisioning/readout.py` reads what `inspect` and `verify` do not: full build identity and security patch level, the ABI list, size and density, RAM and heap, storage, the GPU, the installed WebView package and version, the display state and the panel name the kernel was given. It writes a report to `readouts/<time>.json`, with serials and MAC addresses removed, and the raw outputs to `readouts/raw/` (gitignored; they hold the serial). Commit the report after reading it.

`python3 -m unittest discover -s device/provisioning`, which `pnpm test` runs too, tests the read-out against a fake adb: what it parses, that it runs only its listed reads, and that no serial or MAC reaches the report.
