package studio.glasshost

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.io.IOException

/**
 * An app's manifest, `apps/<name>/app.manifest.json`, from its [text], as the mock host reads one
 * (`manifestsFrom` in tooling/preview/mock/plugin.ts): the host needs its `id` and its
 * `capabilities`. [where] names it in the failure: an [IOException] when it is not a JSON object
 * with a string `id` and, unless it is absent or null, a list of `capabilities`, whose strings are
 * the ones it lists. The dev host reads the repository's files; the device, the copies in its APK.
 */
fun parseManifest(text: String, where: String): AppManifest {
    val manifest = JsonText.parse(text) as? JsonObject ?: throw IOException("$where is not a JSON object")
    val id = manifest["id"]
    if (id !is JsonPrimitive || !id.isString) throw IOException("$where has no string id")
    val capabilities = when (val listed = manifest["capabilities"]) {
        null, JsonNull -> emptySet()
        is JsonArray -> listed.filter { it is JsonPrimitive && it.isString }.map { (it as JsonPrimitive).content }.toSet()
        else -> throw IOException("$where lists its capabilities in something other than a list")
    }
    return AppManifest(id.content, capabilities)
}
