package studio.glasshost

import studio.glasshost.dev.readManifests
import java.io.File

// The fake device ports and the mock host's pairing token are the dev host's, in src/devHost
// (studio.glasshost.dev): the tests run the core against the same ports the dev host serves.

/** The manifests tooling/preview/test/mock-host.test.ts uses. */
val TEST_MANIFESTS = listOf(
    AppManifest("clock", setOf("storage", "speaker", "camera", "display")),
    AppManifest("weather", setOf("storage")),
    AppManifest("calendar", emptySet()),
    AppManifest("agenda", setOf("settings", "calendar")),
    AppManifest("album", setOf("photos")),
)

/** The repository's apps/<name>/app.manifest.json files, read as the dev host reads them. */
fun repositoryManifests(): List<AppManifest> =
    readManifests(File(System.getProperty("glass.apps") ?: error("run the tests with ./gradlew test")))
