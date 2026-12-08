package studio.glasshost

/** Where the host keeps its settings in [StoragePort]: a name no app id can take (glass.schema.json, AppId). */
internal const val SETTINGS = "_host"

/** The longest calendar feed the host takes (glass.schema.json, CalendarFeed; CALENDAR_FEED_LIMIT in packages/bridge). */
const val CALENDAR_FEED_LIMIT = 4_194_304

/** An http, https or webcal address's scheme and host, up to its path, query or fragment. */
private val FEED_ADDRESS = Regex("^(https?|webcal)://([^/?#]*)", RegexOption.IGNORE_CASE)

/**
 * The address the host fetches for a calendar link the phone remote sets (glass.schema.json,
 * ControlSetting): an http or https address as it is, and a webcal address (iCloud's) read as
 * https; null for anything else. A link must be printable ASCII, as Google's and iCloud's are, so
 * the rule needs no URL parser and reads the same here as `calendarFeedUrl` in packages/bridge.
 */
fun calendarFeedUrl(link: String): String? {
    if (link.isEmpty() || link.any { it !in '!'..'~' }) return null
    val address = FEED_ADDRESS.find(link) ?: return null
    if (address.groupValues[2].isEmpty()) return null
    return if (address.groupValues[1].equals("webcal", ignoreCase = true)) {
        "https://" + link.substring("webcal://".length)
    } else {
        link
    }
}
