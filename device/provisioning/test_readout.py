"""Tests for readout.py against a fake adb: what it parses, what it may run, what it never writes."""

import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import readout  # noqa: E402

SERIAL = 'SER123ABC'
FAKE_ADB = r'''#!{python}
import json, os, sys
argv = sys.argv[1:]
with open(os.environ['FAKE_ADB_LOG'], 'a') as log:
    log.write(json.dumps(argv) + '\n')
state = os.environ.get('FAKE_ADB_STATE', 'device')
if argv == ['devices']:
    print('List of devices attached\n{serial}\t' + state)
    sys.exit(0)
assert argv[:3] == ['-s', '{serial}', 'shell'], argv
cmd = argv[3:]
outputs = {{
    ('getprop', 'ro.build.fingerprint'): 'mirror/mirror/msm8916_64:6.0.1/IFC-6309-2.0-MIR/329:user/release-keys',
    ('getprop', 'ro.build.version.security_patch'): '2016-02-01',
    ('getprop', 'ro.build.version.sdk'): '23',
    ('getprop', 'ro.product.cpu.abilist'): 'arm64-v8a,armeabi-v7a,armeabi',
    ('getprop', 'ro.adb.secure'): '1',
    ('wm', 'size'): 'Physical size: 1080x1920',
    ('wm', 'density'): 'Physical density: 240',
    ('cat', '/proc/meminfo'): 'MemTotal:         923456 kB\nMemFree:          100000 kB',
    ('cat', '/proc/cpuinfo'): 'processor\t: 0\nprocessor\t: 1\nprocessor\t: 2\nprocessor\t: 3\nHardware\t: Qualcomm Technologies, Inc MSM8916',
    ('cat', '/proc/cmdline'): 'androidboot.serialno={serial} mdss_mdp.panel=1:dsi:0:qcom,mdss_dsi_test wlan.mac=00:11:22:33:44:55',
    ('uname', '-r'): '3.10.84-perf',
    ('df',): 'Filesystem  Size  Used  Free  Blksize\n/system  1.4G  1.1G  300M  4096\n/data  5.2G  1.1G  4.1G  4096\n/mnt/x  1G  0  1G  4096',
    ('pm', 'list', 'packages'): 'package:com.android.webview\npackage:com.example.mirror\npackage:com.android.settings',
    ('dumpsys', 'SurfaceFlinger'): 'Build configuration: x\nGLES: Qualcomm, Adreno (TM) 306, OpenGL ES 3.0 V@100.0\n',
    ('dumpsys', 'window', 'displays'): '  Display: mDisplayId=0\n    init=1080x1920 240dpi cur=1080x1920 app=1080x1920 rng=1080x1008-1920x1848 aa:bb:cc:dd:ee:ff',
    ('dumpsys', 'package', 'com.android.webview'): '    versionCode=244030301 targetSdk=23\n    versionName=44.0.2403.119',
    ('dumpsys', 'package', 'com.example.mirror'): '    versionCode=124 targetSdk=23\n    versionName=1.24.0',
}}
print(outputs.get(tuple(cmd), ''))
'''


class ReadoutTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        fake = self.dir / 'adb'
        fake.write_text(FAKE_ADB.format(python=sys.executable, serial=SERIAL))
        fake.chmod(0o755)
        self.log = self.dir / 'adb.log'
        self.out = self.dir / 'readouts'
        os.environ.update(ADB=str(fake), FAKE_ADB_LOG=str(self.log), FAKE_ADB_STATE='device')

    def invoked(self):
        return [json.loads(line) for line in self.log.read_text().splitlines()]

    def test_reads_the_specs(self):
        self.assertEqual(readout.main(['--out', str(self.out)]), 0)
        report = json.loads(next(self.out.glob('*.json')).read_text())
        self.assertEqual(report['android']['sdk'], '23')
        self.assertEqual(report['android']['security_patch'], '2016-02-01')
        self.assertEqual(report['cpu']['abilist'], ['arm64-v8a', 'armeabi-v7a', 'armeabi'])
        self.assertEqual(report['cpu']['processors'], 4)
        self.assertEqual(report['display']['size'], '1080x1920')
        self.assertEqual(report['display']['density'], '240')
        self.assertEqual(report['memory']['mem_total_kb'], 923456)
        self.assertEqual(report['gpu']['gles'], 'Qualcomm, Adreno (TM) 306, OpenGL ES 3.0 V@100.0')
        self.assertEqual(report['webview'], {
            'com.android.webview': {'versionName': '44.0.2403.119', 'versionCode': '244030301'}})
        self.assertEqual(report['mirror_packages']['com.example.mirror']['versionName'], '1.24.0')
        self.assertEqual(report['display']['panel_from_cmdline'],
                         'mdss_mdp.panel=1:dsi:0:qcom,mdss_dsi_test')
        self.assertEqual(len(report['storage']['df']), 3)

    def test_report_holds_no_serial_or_mac(self):
        readout.main(['--out', str(self.out)])
        text = next(self.out.glob('*.json')).read_text()
        self.assertNotIn(SERIAL, text)
        self.assertIsNone(readout.MAC.search(text))
        self.assertIn('[mac]', text)

    def test_runs_only_allow_listed_reads(self):
        readout.main(['--out', str(self.out)])
        allowed = {tuple(argv) for argv in readout.READS.values()}
        allowed |= {('getprop', key) for key in readout.PROPS}
        allowed |= {('cat', '/proc/cmdline')}
        for argv in self.invoked():
            if argv == ['devices']:
                continue
            self.assertEqual(argv[:3], ['-s', SERIAL, 'shell'])
            cmd = tuple(argv[3:])
            if cmd[:2] == ('dumpsys', 'package'):
                self.assertEqual(len(cmd), 3)
                self.assertRegex(cmd[2], readout.PACKAGE_NAME)
                continue
            self.assertIn(cmd, allowed)

    def test_stops_when_adb_is_unauthorized(self):
        os.environ['FAKE_ADB_STATE'] = 'unauthorized'
        self.assertEqual(readout.main(['--out', str(self.out)]), 2)
        self.assertFalse(self.out.exists())
        self.assertEqual(self.invoked(), [['devices']])


if __name__ == '__main__':
    unittest.main()
