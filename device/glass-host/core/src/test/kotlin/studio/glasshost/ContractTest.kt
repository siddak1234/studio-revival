package studio.glasshost

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.MethodSource
import studio.glasshost.contract.AppId
import studio.glasshost.contract.CapabilityFailureError
import studio.glasshost.contract.CapabilityFailureErrorCode
import studio.glasshost.contract.CapabilityHello
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ContractViolation
import studio.glasshost.contract.ControlMessage
import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.DisplayInfoOrientation
import studio.glasshost.contract.ErrorMessage
import studio.glasshost.contract.Level
import studio.glasshost.contract.PairingToken
import studio.glasshost.contract.RequestId
import studio.glasshost.contract.StorageKey
import studio.glasshost.contract.Volume

/**
 * The generated Kotlin types against glass.schema.json: they accept a message exactly when the
 * schema does, but for an integer past 32 bits (README, choice 6; pinned in GlassHostTest), and what
 * they write back is the message they read. The first tables are
 * packages/bridge/test/contract.test.ts's; the corpus then mutates a valid message of every kind.
 * Each scalar definition's own checker, which the host uses as the mock uses ajv on RequestId and
 * PairingToken, is held to the same rule.
 */
class ContractTest {
    @ParameterizedTest
    @MethodSource("capabilityAccepted")
    fun `accepts the capability messages contract_test_ts accepts`(text: String) {
        assertAgree(Side.UI, text, expected = true)
    }

    @ParameterizedTest
    @MethodSource("capabilityRejected")
    fun `rejects the capability messages contract_test_ts rejects`(text: String) {
        assertAgree(Side.UI, text, expected = false)
    }

    @ParameterizedTest
    @MethodSource("controlAccepted")
    fun `accepts the control messages contract_test_ts accepts`(text: String) {
        assertAgree(Side.REMOTE, text, expected = true)
    }

    @Test
    fun `rejects a control input without a known action, and a host-to-remote state message`() {
        assertAgree(Side.REMOTE, """{"kind":"input","input":{"action":"swipe"}}""", expected = false)
        assertAgree(Side.REMOTE, """{"kind":"state","app":"home","volume":0.5}""", expected = false)
    }

    @Test
    fun `opens only Closet from the remote, the board's one app button`() {
        assertAgree(Side.REMOTE, """{"kind":"input","input":{"action":"openApp","app":"closet"}}""", expected = true)
        assertAgree(Side.REMOTE, """{"kind":"input","input":{"action":"openApp","app":"photos"}}""", expected = false)
    }

    @Test
    fun `checks a value against each scalar definition alone exactly as the schema does`() {
        val definitions = mapOf<String, (JsonElement) -> Any>(
            "AppId" to { AppId.fromJson(it) },
            "RequestId" to { RequestId.fromJson(it) },
            "PairingToken" to { PairingToken.fromJson(it) },
            "ErrorMessage" to { ErrorMessage.fromJson(it) },
            "Level" to { Level.fromJson(it) },
            "StorageKey" to { StorageKey.fromJson(it) },
        )
        val emoji = "😀"
        val strings = listOf(
            "", "x", "clock", "Clock!", "9lives", "a-b-9", "a.b_c-D9", "a b", "café",
            "a".repeat(64), "a".repeat(65), "k".repeat(128), "k".repeat(129), emoji.repeat(64), emoji.repeat(65),
            "t".repeat(256), "t".repeat(257), emoji.repeat(256), emoji.repeat(257),
            "m".repeat(1024), "m".repeat(1025), emoji.repeat(1024), emoji.repeat(1025),
        )
        val values = strings.map { "\"$it\"" } +
            listOf("0", "-0", "0.5", "1", "1.0", "1e0", "1.5", "-1e-300", "123", "null", "true", "[]", "{}")
        val accepted = HashMap<String, Int>()
        val disagreements = definitions.flatMap { (name, read) ->
            values.filter { text ->
                val ok = try {
                    read(JsonText.parse(text)!!)
                    true
                } catch (violation: ContractViolation) {
                    false
                }
                if (ok) accepted.merge(name, 1, Int::plus)
                ok != Schema.definitionErrors(name, text).isEmpty()
            }.map { "$name: $it" }
        }
        assertEquals(emptyList<String>(), disagreements)
        // Every definition accepts some of these values and refuses others.
        for (name in definitions.keys) assertTrue(accepted.getOrDefault(name, 0) in 1 until values.size, name)
    }

    @Test
    fun `writes back every message it reads, and what it writes is valid`() {
        for ((side, text) in samples()) {
            val parsed = JsonText.parse(text)!!
            val written = when (side) {
                Side.UI -> CapabilityMessage.fromJson(parsed).toJson()
                Side.REMOTE -> ControlMessage.fromJson(parsed).toJson()
            }
            assertTrue(sameJson(parsed, written), "$text was written back as $written")
            assertEquals(emptyList<String>(), side.errors(written.toString()), "wrote $written")
        }
    }

    @Test
    fun `writes an unpaired surrogate as JSON_stringify does, and a surrogate pair as it is`() {
        val message = JsonObject(mapOf("k\uDC00" to JsonPrimitive("a\uD800b😀c\uDBFF")))
        val text = JsonText.write(message)
        assertEquals("""{"k\udc00":"a\ud800b😀c\udbff"}""", text)
        assertEquals(message, JsonText.parse(text))
    }

    @Test
    fun `agrees with the schema on every mutation of every message`() {
        val cases = samples().flatMap { (side, text) -> mutations(json(text)).map { side to it.toString() } } +
            edgeCases()
        val disagreements = cases.filter { (side, text) -> side.accepts(text) != side.errors(text).isEmpty() }
        assertEquals(emptyList<Pair<Side, String>>(), disagreements)
        assertTrue(cases.size > 1_000, "only ${cases.size} cases")
        assertTrue(cases.count { (side, text) -> side.accepts(text) } > 50, "too few valid cases to mean much")
    }

    @Test
    fun `refuses to build a value the contract does not allow`() {
        assertThrows(ContractViolation::class.java) { Volume(1.5) }
        assertThrows(ContractViolation::class.java) { Volume(Double.NaN) }
        assertEquals(0.25, Volume(0.25).level)
        // What a port could return: a density must be above 0, or null until it is read off the unit.
        assertThrows(ContractViolation::class.java) { DisplayInfo(1080, 1920, 0.0, DisplayInfoOrientation.PORTRAIT) }
        assertThrows(ContractViolation::class.java) { DisplayInfo(1080, 1920, -0.0, DisplayInfoOrientation.PORTRAIT) }
        assertEquals(160.0, DisplayInfo(1080, 1920, 160.0, DisplayInfoOrientation.PORTRAIT).density)
        assertEquals(null, DisplayInfo(1080, 1920, null, DisplayInfoOrientation.PORTRAIT).density)
        // What the host could write: a failure's message has at most 1,024 characters, an emoji being one.
        val internal = CapabilityFailureErrorCode.INTERNAL
        assertThrows(ContractViolation::class.java) { CapabilityFailureError(internal, "x".repeat(1025)) }
        assertEquals(2048, CapabilityFailureError(internal, "😀".repeat(1024)).message.length)
        assertThrows(ContractViolation::class.java) { CapabilityHello("a".repeat(65)) }
    }

    private fun assertAgree(side: Side, text: String, expected: Boolean) {
        assertEquals(expected, side.errors(text).isEmpty(), "the schema's answer for $text")
        assertEquals(expected, side.accepts(text), "glass-host's answer for $text")
    }

    companion object {
        /** A valid result for each operation, keyed `capability.op` (contract.test.ts's table). */
        private val results = linkedMapOf(
            "camera.status" to """{"available":true,"permission":"prompt"}""",
            "camera.request" to """{"available":true,"permission":"granted"}""",
            "mic.status" to """{"available":false,"permission":"denied"}""",
            "mic.request" to """{"available":true,"permission":"granted"}""",
            "display.info" to """{"width":1080,"height":1920,"density":null,"orientation":"portrait"}""",
            "display.keepAwake" to """{"on":true}""",
            "storage.get" to """{"value":null}""",
            "storage.set" to "{}",
            "storage.remove" to "{}",
            "speaker.getVolume" to """{"level":0.5}""",
            "speaker.setVolume" to """{"level":0.4}""",
        )

        /** Arguments for the operations that take them. */
        private val args = mapOf(
            "display.keepAwake" to """{"on":false}""",
            "storage.get" to """{"key":"city"}""",
            "storage.set" to """{"key":"tz","value":"UTC"}""",
            "storage.remove" to """{"key":"tz"}""",
            "speaker.setVolume" to """{"level":1}""",
        )

        private fun response(key: String): String {
            val (capability, op) = key.split(".")
            return """{"kind":"response","id":"1","ok":true,"capability":"$capability","op":"$op","result":${results[key]}}"""
        }

        @JvmStatic
        fun capabilityAccepted(): List<String> = listOf(
            """{"kind":"hello","protocol":"capability","version":1,"app":"home"}""",
            """{"kind":"welcome","version":1}""",
            """{"kind":"denied","reason":"version"}""",
            """{"kind":"denied","reason":"invalid"}""",
            """{"kind":"request","id":"1","app":"clock","capability":"camera","op":"status"}""",
            """{"kind":"request","id":"2","app":"home","capability":"display","op":"keepAwake","args":{"on":true}}""",
            """{"kind":"request","id":"3","app":"clock","capability":"storage","op":"set","args":{"key":"tz","value":"UTC"}}""",
            """{"kind":"request","id":"4","app":"home","capability":"speaker","op":"setVolume","args":{"level":0.4}}""",
            """{"kind":"response","id":"6","ok":false,"error":{"code":"denied","message":"not in manifest"}}""",
            """{"kind":"response","id":"7","ok":false,"error":{"code":"internal","message":"${"x".repeat(1024)}"}}""",
            """{"kind":"event","topic":"control","data":{"action":"select"}}""",
            """{"kind":"event","topic":"control","data":{"action":"openApp","app":"closet"}}""",
            """{"kind":"event","topic":"speaker","data":{"level":0.5}}""",
        ) + results.keys.map(::response)

        @JvmStatic
        fun capabilityRejected(): List<String> = listOf(
            """{"kind":"request","id":"1","app":"clock","capability":"camera","op":"keepAwake"}""",
            """{"kind":"request","id":"1","app":"clock","capability":"speaker","op":"setVolume","args":{"level":2}}""",
            """{"kind":"request","id":"1","app":"Clock!","capability":"camera","op":"status"}""",
            """{"kind":"request","id":"1","app":"clock","capability":"camera","op":"status","extra":1}""",
            """{"kind":"event","topic":"control","data":{"action":"teleport"}}""",
            """{"kind":"hello","protocol":"capability","version":2,"app":"home"}""",
            response("display.info").replace(results.getValue("display.info"), "{}"),
            response("camera.status").replace(results.getValue("camera.status"), """{"on":true}"""),
            response("storage.get").replace(results.getValue("storage.get"), """{"level":0.5}"""),
            """{"kind":"response","id":"1","ok":true,"result":{"available":true,"permission":"prompt"}}""",
            response("camera.status").replace("\"op\":\"status\"", "\"op\":\"keepAwake\""),
            """{"kind":"hello","protocol":"capability","version":1,"app":"${"a".repeat(65)}"}""",
            response("display.info").replace("\"density\":null", "\"density\":0"),
            """{"kind":"denied","reason":"bad-token"}""",
            """{"kind":"response","id":"1","ok":false,"error":{"code":"internal","message":"${"x".repeat(1025)}"}}""",
            """{"kind":"event","topic":"control","data":{"action":"openApp","app":"photos"}}""",
        )

        @JvmStatic
        fun controlAccepted(): List<String> = listOf(
            """{"kind":"hello","protocol":"control","version":1,"pairingToken":"abc"}""",
            """{"kind":"input","input":{"action":"volumeUp"}}""",
            """{"kind":"input","input":{"action":"openApp","app":"closet"}}""",
            """{"kind":"denied","reason":"bad-token"}""",
            """{"kind":"denied","reason":"invalid"}""",
        )

        /** One valid message of every kind each socket carries. */
        fun samples(): List<Pair<Side, String>> {
            val requests = results.keys.map { key ->
                val (capability, op) = key.split(".")
                Side.UI to request("1", "clock", capability, op, args[key])
            }
            val ui = listOf(
                """{"kind":"hello","protocol":"capability","version":1,"app":"home"}""",
                """{"kind":"welcome","version":1}""",
                """{"kind":"denied","reason":"invalid"}""",
                """{"kind":"response","id":"6","ok":false,"error":{"code":"unavailable","message":"no camera"}}""",
                """{"kind":"event","topic":"control","data":{"action":"playPause"}}""",
                """{"kind":"event","topic":"control","data":{"action":"openApp","app":"closet"}}""",
                """{"kind":"event","topic":"camera","data":{"available":true,"permission":"granted"}}""",
                """{"kind":"event","topic":"mic","data":{"available":false,"permission":"denied"}}""",
                """{"kind":"event","topic":"display","data":{"width":1080,"height":1920,"density":2.5,"orientation":"landscape"}}""",
                """{"kind":"event","topic":"speaker","data":{"level":0}}""",
            ).map { Side.UI to it } + results.keys.map { Side.UI to response(it) }
            val remote = listOf(
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"t"}""",
                """{"kind":"input","input":{"action":"back"}}""",
                """{"kind":"input","input":{"action":"openApp","app":"closet"}}""",
                """{"kind":"welcome","version":1}""",
                """{"kind":"denied","reason":"not-paired"}""",
            ).map { Side.REMOTE to it }
            return requests + ui + remote
        }

        private val replacements: List<JsonElement> = listOf(
            JsonNull,
            JsonPrimitive(true),
            JsonPrimitive(0),
            JsonPrimitive(1.5),
            JsonPrimitive(-1),
            JsonPrimitive(""),
            JsonPrimitive("x"),
            JsonPrimitive("1"),
            JsonArray(emptyList()),
            JsonObject(emptyMap()),
        )

        /** The message with one change: a key dropped or added, or a value replaced, at any depth. */
        fun mutations(message: JsonObject): List<JsonObject> {
            val out = ArrayList<JsonObject>()
            out.add(JsonObject(message + ("extra" to JsonPrimitive(1))))
            for ((key, value) in message) {
                out.add(JsonObject(message - key))
                for (replacement in replacements) out.add(JsonObject(message + (key to replacement)))
                if (value is JsonObject) {
                    for (inner in mutations(value)) out.add(JsonObject(message + (key to inner)))
                }
            }
            return out
        }

        /** Values at the edges of the schema's rules, where JSON Schema's own reading matters. */
        fun edgeCases(): List<Pair<Side, String>> {
            val emoji = "😀"
            val ui = listOf(
                """{"kind":"hello","protocol":"capability","version":1.0,"app":"home"}""",
                """{"kind":"hello","protocol":"capability","version":1e0,"app":"home"}""",
                """{"kind":"hello","protocol":"capability","version":true,"app":"home"}""",
                """{"kind":"hello","protocol":"capability","version":"1","app":"home"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"home\n"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"9lives"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"a-b-9"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"café"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"${"a".repeat(64)}"}""",
                """{"kind":"hello","protocol":"capability","version":1,"app":"${"a".repeat(65)}"}""",
                request("1", "a".repeat(64), "camera", "status"),
                request("1", "a".repeat(65), "camera", "status"),
                request(emoji.repeat(64), "clock", "camera", "status"),
                request(emoji.repeat(65), "clock", "camera", "status"),
                request("x".repeat(64), "clock", "camera", "status"),
                request("1", "clock", "storage", "get", """{"key":"${"k".repeat(128)}"}"""),
                request("1", "clock", "storage", "get", """{"key":"${"k".repeat(129)}"}"""),
                request("1", "clock", "storage", "get", """{"key":"a.b_c-D9"}"""),
                request("1", "clock", "storage", "get", """{"key":"a b"}"""),
                request("1", "clock", "storage", "set", """{"key":"k","value":"${emoji.repeat(65536)}"}"""),
                request("1", "clock", "storage", "set", """{"key":"k","value":"${"v".repeat(65537)}"}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":-0}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":0.0}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":1E0}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":1.0000001}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":-1e-300}"""),
                request("1", "clock", "speaker", "setVolume", """{"level":1e-400}"""),
                request("1", "clock", "display", "keepAwake", """{"on":1}"""),
                request("1", "clock", "display", "keepAwake", """{"on":"true"}"""),
                response("display.info").replace("1080", "1080.0"),
                response("display.info").replace("1080", "1e3"),
                response("display.info").replace("1080", "1.5"),
                response("display.info").replace("1080", "0"),
                response("display.info").replace("1080", "1e400"),
                response("display.info").replace("null", "1e400"),
                response("display.info").replace("null", "-2.5e-3"),
                // Density's exclusiveMinimum 0: zero, however written, is out; the least double above it is in.
                response("display.info").replace("null", "0"),
                response("display.info").replace("null", "-0"),
                response("display.info").replace("null", "0.0e5"),
                response("display.info").replace("null", "5e-324"),
                response("display.info").replace("null", "1e-300"),
                response("display.info").replace("null", "160"),
                """{"kind":"denied","reason":"not-paired"}""",
                """{"kind":"denied"}""",
                """{"kind":"response","id":"1","ok":false,"error":{"code":"denied","message":""}}""",
                """{"kind":"response","id":"1","ok":false,"error":{"code":"denied","message":"${emoji.repeat(1024)}"}}""",
                """{"kind":"response","id":"1","ok":false,"error":{"code":"denied","message":"${emoji.repeat(1025)}"}}""",
                """{"kind":"response","id":"1","ok":"false","error":{"code":"denied","message":"m"}}""",
                """{"kind":"response","id":"1","ok":false,"error":{"code":"Denied","message":"m"}}""",
                """{"kind":"event","topic":"control","data":{"action":"openApp"}}""",
                """{"kind":"event","topic":"control","data":{"action":"up","app":"x"}}""",
                """{"kind":"request","id":"1","app":"clock","capability":"camera","op":"status","kind":"hello"}""",
                """{"kind":"request","id":"1","app":"clock","capability":"camera","op":"status"} """,
                "[]",
                "null",
                "\"hello\"",
            ).map { Side.UI to it }
            val remote = listOf(
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":""}""",
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"${"t".repeat(256)}"}""",
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"${"t".repeat(257)}"}""",
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"${emoji.repeat(256)}"}""",
                """{"kind":"hello","protocol":"control","version":1,"pairingToken":"${emoji.repeat(257)}"}""",
                """{"kind":"hello","protocol":"capability","version":1,"pairingToken":"t"}""",
                """{"kind":"input","input":{"action":"openApp","app":"Closet"}}""",
                """{"kind":"input","input":{"action":"openApp","app":"weather"}}""",
                """{"kind":"denied","reason":"invalid"}""",
                """{"kind":"denied","reason":"timeout"}""",
            ).map { Side.REMOTE to it }
            return ui + remote
        }

        /** JSON equality, with numbers compared by value as JSON.parse reads them. */
        fun sameJson(a: JsonElement, b: JsonElement): Boolean = when {
            a is JsonObject && b is JsonObject ->
                a.keys == b.keys && a.keys.all { sameJson(a.getValue(it), b.getValue(it)) }
            a is JsonArray && b is JsonArray -> a.size == b.size && a.indices.all { sameJson(a[it], b[it]) }
            a is JsonNull || b is JsonNull -> a is JsonNull && b is JsonNull
            a is JsonPrimitive && b is JsonPrimitive ->
                if (a.isString || b.isString || a.content in BOOLEANS || b.content in BOOLEANS) {
                    a == b
                } else {
                    a.content.toDouble() == b.content.toDouble()
                }
            else -> false
        }

        private val BOOLEANS = setOf("true", "false")
    }
}
