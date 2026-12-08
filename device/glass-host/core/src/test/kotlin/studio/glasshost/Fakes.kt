package studio.glasshost

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.DisplayInfoOrientation
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.PermissionStatusPermission
import studio.glasshost.contract.Volume
import java.io.File

/** The mock host's pairing token (tooling/preview/shared.ts, DEV_PAIRING_TOKEN). */
const val DEV_PAIRING_TOKEN = "dev"

/** The manifests tooling/preview/test/mock-host.test.ts uses. */
val TEST_MANIFESTS = listOf(
    AppManifest("clock", setOf("storage", "speaker", "camera", "display")),
    AppManifest("weather", setOf("storage")),
    AppManifest("calendar", emptySet()),
)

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

/** Reads the repository's apps/<name>/app.manifest.json files, as the mock host's plugin does. */
fun repositoryManifests(): List<AppManifest> {
    val apps = File(System.getProperty("glass.apps") ?: error("run the tests with ./gradlew test"))
    val files = apps.listFiles().orEmpty().map { File(it, "app.manifest.json") }.filter { it.isFile }
    return files.map { file ->
        val manifest = Json.parseToJsonElement(file.readText()).jsonObject
        AppManifest(
            id = manifest.getValue("id").jsonPrimitive.content,
            capabilities = manifest.getValue("capabilities").jsonArray.map { it.jsonPrimitive.content }.toSet(),
        )
    }
}
