package studio.glasshost

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.io.File
import java.io.IOException

/** The device's storage: what an app keeps outlives the host, and no key names a file. */
class FileStorageTest {
    @TempDir
    lateinit var folder: File

    @Test
    fun `keeps each app's keys apart, and across a restart`() {
        val storage = FileStorage(folder)
        storage.set("clock", "tz", "America/Los_Angeles")
        storage.set("weather", "tz", "UTC")
        storage.set("clock", "last", "timer")
        storage.remove("clock", "last")
        val again = FileStorage(folder)
        assertEquals("America/Los_Angeles", again.get("clock", "tz"))
        assertEquals("UTC", again.get("weather", "tz"))
        assertNull(again.get("clock", "last"))
        assertNull(again.get("calendar", "tz"))
    }

    @Test
    fun `takes any key the contract allows, a dot or two among them, as a key and not a file`() {
        val storage = FileStorage(folder)
        for (key in listOf(".", "..", "a.b", "-_.", "x".repeat(128))) storage.set("clock", key, "value of $key")
        val again = FileStorage(folder)
        for (key in listOf(".", "..", "a.b", "-_.", "x".repeat(128))) assertEquals("value of $key", again.get("clock", key))
        assertEquals(listOf("clock.json"), folder.list()!!.sorted())
    }

    @Test
    fun `keeps the host's settings as _host, and names no file for anything but an app`() {
        val storage = FileStorage(folder)
        storage.set(SETTINGS, "calendarLink", "https://calendar.invalid/basic.ics")
        assertEquals("https://calendar.invalid/basic.ics", FileStorage(folder).get(SETTINGS, "calendarLink"))
        for (app in listOf("../x", "Clock", "", "a/b", "_")) {
            assertThrows(IllegalArgumentException::class.java) { storage.get(app, "k") }
        }
    }

    @Test
    fun `leaves no half-written file behind, and says so of one it cannot read`() {
        val storage = FileStorage(folder)
        storage.set("clock", "k", "v".repeat(65_536))
        assertFalse(folder.list()!!.any { it.endsWith(".next") })
        File(folder, "weather.json").writeText("[not an object]")
        assertThrows(IOException::class.java) { FileStorage(folder).get("weather", "k") }
    }
}
