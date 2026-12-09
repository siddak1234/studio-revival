package studio.glasshost

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.io.File
import java.io.IOException

/**
 * Key-value storage in [folder], for the device (StoragePort): each app's keys in a JSON object of
 * their own, `<app>.json`, so no key, however it is spelled (`..` is a key), names a file. An app's
 * file is read the first time it is asked for, kept in memory, and written whole at each change
 * ([writeWhole]). The host's own settings are kept as the app `_host`, a name no app can say hello as.
 * Not thread-safe: the host calls it on its one thread.
 */
class FileStorage(folder: File) : StoragePort {
    private val folder = folder(folder)
    private val apps = HashMap<String, MutableMap<String, String>>()

    override fun get(app: String, key: String): String? = keys(app)[key]

    override fun set(app: String, key: String, value: String) {
        val keys = keys(app)
        if (keys.put(key, value) != value) save(app, keys)
    }

    override fun remove(app: String, key: String) {
        val keys = keys(app)
        if (keys.remove(key) != null) save(app, keys)
    }

    private fun keys(app: String): MutableMap<String, String> = apps.getOrPut(app) { load(app) }

    private fun file(app: String): File {
        // An app id (glass.schema.json, AppId) or the host's own `_host`: never a path.
        require(APP.matches(app)) { "not an app's name: $app" }
        return File(folder, "$app.json")
    }

    private fun load(app: String): MutableMap<String, String> {
        val file = file(app)
        if (!file.exists()) return LinkedHashMap()
        val json = JsonText.parse(file.readText()) as? JsonObject ?: throw IOException("$file is not a JSON object")
        return json.mapValuesTo(LinkedHashMap()) { (key, value) ->
            (value as? JsonPrimitive)?.takeIf { it.isString }?.content
                ?: throw IOException("$file holds a value for $key that is not a string")
        }
    }

    private fun save(app: String, keys: Map<String, String>) {
        val json = JsonObject(keys.mapValues { JsonPrimitive(it.value) })
        writeWhole(file(app), JsonText.write(json).toByteArray(Charsets.UTF_8))
    }

    private companion object {
        val APP = Regex("^_?[a-z][a-z0-9-]{0,63}$")
    }
}
