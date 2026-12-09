package studio.glasshost

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.Arguments
import org.junit.jupiter.params.provider.MethodSource
import java.io.File

/** The pairing link, from the table packages/bridge's pairing.test.ts reads, so both hosts write one link. */
class PairingTest {
    @ParameterizedTest(name = "writes {3}")
    @MethodSource("studio.glasshost.PairingTest#links")
    fun `writes the link the mock host writes`(page: String, mirror: String, token: String, link: String) {
        assertEquals(link, pairingLink(page, mirror, token))
    }

    @Test
    fun `takes only a page address that ends with a slash`() {
        assertThrows(IllegalArgumentException::class.java) { pairingLink("http://10.0.0.7:7070", "ws://10.0.0.7:7071/remote", "t") }
    }

    companion object {
        @JvmStatic
        fun links(): List<Arguments> {
            val table = JsonText.parse(File(System.getProperty("glass.pairingLinks")).readText()) as JsonArray
            return table.map { row ->
                val o = row as JsonObject
                Arguments.of(*listOf("page", "mirror", "token", "link").map { o.getValue(it).jsonPrimitive.content }.toTypedArray())
            }
        }
    }
}
