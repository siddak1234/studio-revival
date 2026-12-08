package studio.glasshost.dev

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import studio.glasshost.AppManifest
import studio.glasshost.AppManifests
import studio.glasshost.JsonText
import java.io.File
import java.io.IOException
import java.nio.file.Files
import java.nio.file.LinkOption

/**
 * The app manifests in [apps], read as the mock host reads them (`manifestsFrom` in
 * tooling/preview/mock/plugin.ts): again at each hello, so an edit applies to the next socket
 * without a restart, and when a read fails, as for a manifest saved mid-edit, the list last read,
 * with the reason passed to [log]. Unlike the mock, which starts from an empty list, the first read
 * is made here, and a folder that cannot be read or holds no manifest stops the dev host at start.
 */
class RepositoryManifests(private val apps: File, private val log: (String) -> Unit) : AppManifests {
    /** Written by [all], which GlassHost calls on its one thread. */
    private var last: List<AppManifest> = readManifests(apps).ifEmpty {
        throw IOException("no app manifest in $apps")
    }

    override fun all(): List<AppManifest> {
        try {
            last = readManifests(apps)
        } catch (e: Exception) {
            log("app manifests: ${e.message}")
        }
        return last
    }
}

/**
 * Reads `<apps>/<name>/app.manifest.json` for each folder of [apps] that has one, as the shell's
 * registry finds them (`discoverApps` in packages/config/vite/app-registry.ts): folders, not links
 * to them; each manifest's text as `JSON.parse` reads it. The host needs a manifest's `id` and its
 * `capabilities`. Throws [IOException] when [apps] cannot be listed or a manifest is not a JSON
 * object with a string `id` and, unless it is absent or null, a list of `capabilities`, whose
 * strings are the ones it lists.
 */
fun readManifests(apps: File): List<AppManifest> {
    val entries = apps.listFiles() ?: throw IOException("cannot list $apps")
    return entries
        .filter { Files.isDirectory(it.toPath(), LinkOption.NOFOLLOW_LINKS) && File(it, MANIFEST).exists() }
        .map { manifestOf(File(it, MANIFEST)) }
}

private const val MANIFEST = "app.manifest.json"

private fun manifestOf(file: File): AppManifest {
    val manifest = JsonText.parse(file.readText()) as? JsonObject ?: throw IOException("$file is not a JSON object")
    val id = manifest["id"]
    if (id !is JsonPrimitive || !id.isString) throw IOException("$file has no string id")
    val capabilities = when (val listed = manifest["capabilities"]) {
        null, JsonNull -> emptySet()
        is JsonArray -> listed.filter { it is JsonPrimitive && it.isString }.map { (it as JsonPrimitive).content }.toSet()
        else -> throw IOException("$file lists its capabilities in something other than a list")
    }
    return AppManifest(id.content, capabilities)
}
