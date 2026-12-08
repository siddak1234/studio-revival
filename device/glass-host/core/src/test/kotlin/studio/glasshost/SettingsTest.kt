package studio.glasshost

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.Arguments
import org.junit.jupiter.params.provider.MethodSource
import java.io.File

/**
 * [calendarFeedUrl] against packages/bridge/test/calendar-links.json, the table the mock host's
 * rule (`calendarFeedUrl` in packages/bridge) is tested against too, so the two read a link alike.
 */
class SettingsTest {
    @ParameterizedTest(name = "reads {0} as {1}")
    @MethodSource("links")
    fun `reads a calendar link as the mock host does`(link: String, address: String?) {
        assertEquals(address, calendarFeedUrl(link))
    }

    companion object {
        @JvmStatic
        fun links(): List<Arguments> {
            val table = Json.parseToJsonElement(File(System.getProperty("glass.calendarLinks")).readText())
            return table.jsonObject.getValue("links").jsonArray.map { row ->
                val (link, address) = row.jsonArray
                Arguments.of(link.jsonPrimitive.content, if (address is JsonNull) null else address.jsonPrimitive.content)
            }
        }
    }
}
