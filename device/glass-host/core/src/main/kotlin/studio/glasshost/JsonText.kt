package studio.glasshost

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

/**
 * Reads one WebSocket message as JSON, accepting exactly the text `JSON.parse` accepts. The mock
 * host's transport (tooling/preview/mock/plugin.ts) drops text `JSON.parse` rejects, and so does
 * glass-host. kotlinx.serialization's parser alone is more lenient: it reads unquoted words and
 * numbers such as `01` or `NaN` as literals and allows raw control characters inside strings, so
 * both are rejected here. It also writes each message, escaping what `JSON.stringify` escapes and
 * kotlinx.serialization does not.
 */
internal object JsonText {
    private val NUMBER = Regex("-?(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?")

    /**
     * The text of a message to send. A string may hold an unpaired surrogate, such as a request id
     * the client wrote as `"\ud800"`, which UTF-8 cannot encode: Java-WebSocket would send `?`, and
     * the client could not match the answer. So each one is written as a `\u` escape, as
     * `JSON.stringify` writes it; kotlinx.serialization writes it raw. Surrogates occur only inside
     * strings, so the escape keeps the text valid JSON that reads back the same.
     */
    fun write(message: JsonElement): String {
        val text = message.toString()
        if (text.none { it.isSurrogate() }) return text
        val out = StringBuilder(text.length + 16)
        var i = 0
        while (i < text.length) {
            val char = text[i]
            if (char.isHighSurrogate() && i + 1 < text.length && text[i + 1].isLowSurrogate()) {
                out.append(char).append(text[i + 1])
                i += 2
                continue
            }
            if (char.isSurrogate()) out.append("\\u").append(char.code.toString(16)) else out.append(char)
            i++
        }
        return out.toString()
    }

    /** The parsed message, or null where `JSON.parse` would throw. */
    fun parse(text: String): JsonElement? {
        if (hasRawControlCharacterInString(text)) return null
        val element = try {
            Json.parseToJsonElement(text)
        } catch (e: IllegalArgumentException) {
            return null
        }
        return if (literalsAreJson(element)) element else null
    }

    private fun hasRawControlCharacterInString(text: String): Boolean {
        var inString = false
        var escaped = false
        for (char in text) {
            when {
                !inString -> inString = char == '"'
                escaped -> escaped = false
                char == '\\' -> escaped = true
                char == '"' -> inString = false
                char < ' ' -> return true
            }
        }
        return false
    }

    /** Walks the tree without recursion, so a deeply nested message cannot overflow the stack. */
    private fun literalsAreJson(root: JsonElement): Boolean {
        val pending = ArrayList<JsonElement>()
        pending.add(root)
        while (pending.isNotEmpty()) {
            when (val element = pending.removeAt(pending.size - 1)) {
                is JsonObject -> pending.addAll(element.values)
                is JsonArray -> pending.addAll(element)
                is JsonNull -> Unit
                is JsonPrimitive ->
                    if (!element.isString && element.content != "true" && element.content != "false" &&
                        !NUMBER.matches(element.content)
                    ) {
                        return false
                    }
            }
        }
        return true
    }
}
