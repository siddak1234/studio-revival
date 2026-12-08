#!/usr/bin/env python3
"""Phase 1 read-out of a Studio Mirror over authorized ADB.

Reads what the upstream read-only tools (lulu-mirror-software-only's inspect and verify) do not:
full build identity and patch level, the ABI list, density and size, RAM and heap, storage, the GPU,
the WebView, the display state and a panel clue (docs/plan/phase-1-identify-and-access.md).

Read-only by construction: it runs only the fixed `adb shell` reads below (getprop, wm size/density,
cat of three /proc files, df, uname, pm list packages, dumpsys), and never fastboot. It writes two
things on the Mac: the redacted report (meant to be committed) and the raw outputs under raw/
(gitignored). Serial numbers and MAC addresses never enter the report.
"""

import argparse
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

PROPS = [
    'ro.build.fingerprint', 'ro.build.id', 'ro.build.display.id', 'ro.build.version.incremental',
    'ro.build.version.release', 'ro.build.version.sdk', 'ro.build.version.security_patch',
    'ro.build.type', 'ro.build.tags', 'ro.product.manufacturer', 'ro.product.model',
    'ro.product.name', 'ro.product.device', 'ro.product.board', 'ro.board.platform',
    'ro.hardware', 'ro.product.cpu.abi', 'ro.product.cpu.abilist', 'ro.product.cpu.abilist32',
    'ro.product.cpu.abilist64', 'ro.sf.lcd_density', 'ro.opengles.version', 'dalvik.vm.heapsize',
    'dalvik.vm.heapgrowthlimit', 'ro.config.low_ram', 'ro.adb.secure', 'ro.secure',
    'ro.debuggable', 'ro.crypto.state', 'sys.boot_completed',
]

# Every adb shell command this script can run. Nothing else is ever sent to the device.
READS = {
    'wm_size': ['wm', 'size'],
    'wm_density': ['wm', 'density'],
    'meminfo': ['cat', '/proc/meminfo'],
    'cpuinfo': ['cat', '/proc/cpuinfo'],
    'kernel': ['uname', '-r'],
    'df': ['df'],
    'packages': ['pm', 'list', 'packages'],
    'surfaceflinger': ['dumpsys', 'SurfaceFlinger'],
    'window_displays': ['dumpsys', 'window', 'displays'],
    # Raw only, never in the report: where the stock firmware version lives is not documented
    # (DEV-04), so the full property list is kept on the Mac to look it up.
    'getprop_all': ['getprop'],
}
WEBVIEW_PACKAGES = ['com.android.webview', 'com.google.android.webview']
PACKAGE_NAME = re.compile(r'^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$')
MAC = re.compile(r'\b[0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){5}\b')


class ReadoutError(Exception):
    pass


def adb_path():
    path = os.environ.get('ADB') or shutil.which('adb')
    if not path:
        raise ReadoutError('adb is not on PATH (brew install android-platform-tools).')
    return path


def run(argv, timeout=30):
    try:
        done = subprocess.run(argv, capture_output=True, text=True, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise ReadoutError(f'{argv[0]}: {error}') from error
    if done.returncode:
        raise ReadoutError(f'{" ".join(argv[1:])} failed: {(done.stderr or done.stdout).strip()}')
    return done.stdout


def pick_device(adb, serial):
    rows = [line.split() for line in run([adb, 'devices']).splitlines()[1:] if line.strip()]
    if serial:
        rows = [row for row in rows if row[0] == serial]
    if len(rows) != 1:
        raise ReadoutError(f'Expected exactly one device, found {len(rows)}. Check `adb devices`.')
    found, state = rows[0][0], rows[0][1] if len(rows[0]) > 1 else 'unknown'
    if state == 'unauthorized':
        raise ReadoutError('ADB is unauthorized: the unit has not accepted this Mac\'s key. '
                           'See docs/plan/phase-1-identify-and-access.md before doing anything else.')
    if state != 'device':
        raise ReadoutError(f'The device is in state "{state}", not "device".')
    return found


def shell(adb, serial, argv):
    return run([adb, '-s', serial, 'shell', *argv])


def first(pattern, text, group=1):
    match = re.search(pattern, text, re.MULTILINE)
    return match.group(group).strip() if match else None


def parse(raw):
    props = raw['props']
    mem_kb = first(r'^MemTotal:\s+(\d+)\s+kB', raw['meminfo'])
    abilist = props.get('ro.product.cpu.abilist') or props.get('ro.product.cpu.abi') or ''
    return {
        'identity': {k: props.get(k) for k in [
            'ro.build.fingerprint', 'ro.build.id', 'ro.build.display.id',
            'ro.build.version.incremental', 'ro.build.type', 'ro.build.tags',
            'ro.product.manufacturer', 'ro.product.model', 'ro.product.name',
            'ro.product.device', 'ro.product.board', 'ro.board.platform', 'ro.hardware']},
        'android': {'release': props.get('ro.build.version.release'),
                    'sdk': props.get('ro.build.version.sdk'),
                    'security_patch': props.get('ro.build.version.security_patch'),
                    'kernel': raw['kernel'].strip()},
        'cpu': {'abilist': [a for a in abilist.split(',') if a],
                'abilist32': props.get('ro.product.cpu.abilist32'),
                'abilist64': props.get('ro.product.cpu.abilist64'),
                'hardware': first(r'^Hardware\s*:\s*(.+)$', raw['cpuinfo']),
                'processors': len(re.findall(r'^processor\s*:', raw['cpuinfo'], re.MULTILINE))},
        'display': {'size': first(r'Physical size:\s*(\S+)', raw['wm_size']),
                    'override_size': first(r'Override size:\s*(\S+)', raw['wm_size']),
                    'density': first(r'Physical density:\s*(\d+)', raw['wm_density']),
                    'override_density': first(r'Override density:\s*(\d+)', raw['wm_density']),
                    'ro.sf.lcd_density': props.get('ro.sf.lcd_density'),
                    'window_displays': [l.strip() for l in raw['window_displays'].splitlines()
                                        if re.search(r'init=|cur=|rotation', l)][:6],
                    'panel_from_cmdline': raw['panel']},
        'memory': {'mem_total_kb': int(mem_kb) if mem_kb else None,
                   'dalvik.vm.heapsize': props.get('dalvik.vm.heapsize'),
                   'dalvik.vm.heapgrowthlimit': props.get('dalvik.vm.heapgrowthlimit'),
                   'ro.config.low_ram': props.get('ro.config.low_ram')},
        'storage': {'df': [l for l in raw['df'].splitlines()
                           if re.search(r'^Filesystem|(^|\s)/(data|system|cache)(\s|$)', l)]},
        'gpu': {'gles': first(r'^GLES:\s*(.+)$', raw['surfaceflinger']),
                'ro.opengles.version': props.get('ro.opengles.version')},
        'webview': raw['webview'],
        'security': {k: props.get(k) for k in
                     ['ro.adb.secure', 'ro.secure', 'ro.debuggable', 'ro.crypto.state']},
        'boot_completed': props.get('sys.boot_completed'),
    }


def package_versions(adb, serial, names):
    out = {}
    for name in names:
        if not PACKAGE_NAME.match(name):
            continue
        dump = shell(adb, serial, ['dumpsys', 'package', name])
        out[name] = {'versionName': first(r'versionName=(\S+)', dump),
                     'versionCode': first(r'versionCode=(\d+)', dump)}
    return out


def redact(text, serial):
    text = MAC.sub('[mac]', text)
    return text.replace(serial, '[serial]') if serial else text


def collect(adb, serial):
    raw = {name: shell(adb, serial, argv) for name, argv in READS.items()}
    raw['props'] = {key: shell(adb, serial, ['getprop', key]).strip() for key in PROPS}
    cmdline = shell(adb, serial, ['cat', '/proc/cmdline'])
    # Keep only the display panel token; the rest of the kernel command line holds the serial.
    raw['panel'] = first(r'(?:^|\s)(mdss_mdp\.panel=\S+)', cmdline)
    installed = sorted(line[len('package:'):].strip() for line in raw['packages'].splitlines()
                       if line.startswith('package:'))
    raw['installed'] = installed
    raw['webview'] = package_versions(adb, serial, [p for p in WEBVIEW_PACKAGES if p in installed])
    raw['mirror_packages'] = package_versions(
        adb, serial, [p for p in installed if re.search(r'mirror|lulu', p, re.IGNORECASE)])
    return raw


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--serial', help='Only needed when more than one device is attached.')
    parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parent / 'readouts')
    args = parser.parse_args(argv)
    try:
        adb = adb_path()
        serial = pick_device(adb, args.serial)
        raw = collect(adb, serial)
    except ReadoutError as error:
        print(f'readout: {error}', file=sys.stderr)
        return 2
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H%M%SZ')
    raw_dir = args.out / 'raw' / stamp
    raw_dir.mkdir(parents=True, exist_ok=True)
    for name, value in raw.items():
        text = value if isinstance(value, str) else json.dumps(value, indent=2)
        (raw_dir / f'{name}.txt').write_text(text)
    report = {'schema': 1, 'read_at': stamp, 'tool': 'device/provisioning/readout.py',
              **parse(raw), 'mirror_packages': raw['mirror_packages'],
              'installed_package_count': len(raw['installed'])}
    text = redact(json.dumps(report, indent=2) + '\n', serial)
    if serial in text or MAC.search(text):
        print('readout: refusing to write a report that still holds a serial or MAC', file=sys.stderr)
        return 3
    path = args.out / f'{stamp}.json'
    path.write_text(text)
    print(text, end='')
    print(f'readout: report {path}; raw outputs (not for commit) {raw_dir}', file=sys.stderr)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
