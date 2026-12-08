package studio.glasshost.dev

import studio.glasshost.DisplayPort
import studio.glasshost.PermissionPort
import studio.glasshost.Ports
import studio.glasshost.SpeakerPort
import studio.glasshost.StoragePort
import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.DisplayInfoOrientation
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.PermissionStatusPermission
import studio.glasshost.contract.Volume

// The device as tooling/preview/mock/host.ts keeps it, in memory: the ports the dev host serves on the
// Mac, and the ones the conformance tests run the core against, so the tests that hold the core to
// the mock host's scenarios hold these ports to them too.

/** Camera or mic as the mock host keeps them: available, at "prompt" until requested, then "granted". */
class FakePermission : PermissionPort {
    var permission = PermissionStatusPermission.PROMPT

    override fun status() = PermissionStatus(available = true, permission = permission)

    override fun request(): PermissionStatus {
        permission = PermissionStatusPermission.GRANTED
        return status()
    }
}

/** The display the mock host reports: 1080x1920 portrait, density unknown until Phase 1 reads it. */
class FakeDisplay : DisplayPort {
    var keepAwake = false

    override fun info() = DisplayInfo(1080, 1920, null, DisplayInfoOrientation.PORTRAIT)

    override fun keepAwake(args: KeepAwake): KeepAwake {
        keepAwake = args.on
        return KeepAwake(keepAwake)
    }
}

/** One map of keys per app, as in the mock host. */
class FakeStorage : StoragePort {
    val apps = HashMap<String, HashMap<String, String>>()

    override fun get(app: String, key: String): String? = apps[app]?.get(key)

    override fun set(app: String, key: String, value: String) {
        apps.getOrPut(app) { HashMap() }[key] = value
    }

    override fun remove(app: String, key: String) {
        apps[app]?.remove(key)
    }
}

/** The mock host's speaker: volume 0.5 until set. */
class FakeSpeaker : SpeakerPort {
    var level = 0.5

    override fun getVolume() = Volume(level)

    override fun setVolume(args: Volume): Volume {
        level = args.level
        return Volume(level)
    }
}

fun fakePorts() = Ports(FakePermission(), FakePermission(), FakeDisplay(), FakeStorage(), FakeSpeaker())
