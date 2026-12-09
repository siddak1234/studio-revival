package studio.glasshost

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.Arguments
import org.junit.jupiter.params.provider.MethodSource
import java.io.File
import java.net.InetAddress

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

/** The device's pairing token, and the address its link names. */
class PairingTokenTest {
    private class Memory : StoragePort {
        val kept = HashMap<Pair<String, String>, String>()

        override fun get(app: String, key: String) = kept[app to key]

        override fun set(app: String, key: String, value: String) {
            kept[app to key] = value
        }

        override fun remove(app: String, key: String) {
            kept.remove(app to key)
        }
    }

    @Test
    fun `makes a token once, keeps it among the host's settings, and pairs with it after a restart`() {
        val storage = Memory()
        val first = PairingToken(storage)
        assertTrue(Regex("^[A-Za-z0-9_-]{22}$").matches(first.token), first.token)
        assertEquals(mapOf((SETTINGS to "pairingToken") to first.token), storage.kept)
        val again = PairingToken(storage)
        assertEquals(first.token, again.token)
        assertTrue(again.accepts(first.token))
        for (wrong in listOf("", first.token.dropLast(1), first.token + "A", first.token.lowercase())) {
            if (wrong != first.token) assertFalse(again.accepts(wrong), wrong)
        }
    }

    @Test
    fun `makes a different token each time`() {
        val random = java.security.SecureRandom()
        assertEquals(100, (1..100).map { newPairingToken(random) }.toSet().size)
    }

    @Test
    fun `finds the address on the home network, a private one and Wi-Fi's first`() {
        fun at(text: String) = InetAddress.getByName(text)
        val wifi = NetworkLink("wlan0", up = true, loopback = false, listOf(at("fe80::1"), at("192.168.1.20")))
        val wired = NetworkLink("eth0", up = true, loopback = false, listOf(at("10.0.0.7")))
        val public = NetworkLink("wlan1", up = true, loopback = false, listOf(at("203.0.113.9")))
        val down = NetworkLink("wlan2", up = false, loopback = false, listOf(at("192.168.9.9")))
        val loop = NetworkLink("lo", up = true, loopback = true, listOf(at("127.0.0.1")))
        assertEquals(at("192.168.1.20"), homeAddress(listOf(loop, wired, public, wifi, down)))
        assertEquals(at("10.0.0.7"), homeAddress(listOf(loop, public, wired, down)))
        assertEquals(at("203.0.113.9"), homeAddress(listOf(public, loop)))
        assertNull(homeAddress(listOf(loop, down, NetworkLink("wlan0", true, false, listOf(at("fe80::1"))))))
    }
}
