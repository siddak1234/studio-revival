package studio.glasshost

import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import kotlin.io.encoding.Base64

/**
 * The link a mirror's QR code carries (glass.schema.json, PairingStatus.link; decision 13): the
 * remote's [page], with the mirror's /remote address [mirror] and the pairing [token] in its query,
 * which the remote reads (remote/src/link.ts). The same link as `pairingLink` in packages/bridge,
 * from the same table (packages/bridge/test/pairing-links.json). [page] ends with a slash.
 */
fun pairingLink(page: String, mirror: String, token: String): String {
    require(page.endsWith("/")) { "a page's address ends with a slash: $page" }
    return "$page?mirror=${URLEncoder.encode(mirror, "UTF-8")}&token=${URLEncoder.encode(token, "UTF-8")}"
}

/** Where the host keeps its pairing token: among its settings, in storage no app can name (`_host`). */
private const val TOKEN_KEY = "pairingToken"

/**
 * The mirror's pairing token (glass.schema.json, ControlHello.pairingToken): 16 random bytes in
 * unpadded base64url, 22 characters, made the first time the host starts and kept in [storage]
 * after, so the link a phone keeps, or added to its home screen, pairs again after the mirror
 * restarts. [accepts] compares in constant time.
 */
class PairingToken(storage: StoragePort, random: SecureRandom = SecureRandom()) : PairingCheck {
    val token: String = storage.get(SETTINGS, TOKEN_KEY)
        ?: newPairingToken(random).also { storage.set(SETTINGS, TOKEN_KEY, it) }

    override fun accepts(token: String): Boolean =
        MessageDigest.isEqual(token.toByteArray(Charsets.UTF_8), this.token.toByteArray(Charsets.UTF_8))
}

/** A new pairing token: 16 bytes from [random], in unpadded base64url. */
fun newPairingToken(random: SecureRandom): String =
    Base64.UrlSafe.withPadding(Base64.PaddingOption.ABSENT).encode(ByteArray(16).also { random.nextBytes(it) })

/** A network interface as [homeAddress] weighs it. */
data class NetworkLink(val name: String, val up: Boolean, val loopback: Boolean, val addresses: List<InetAddress>)

/**
 * The mirror's address on the home network, for its pairing link: an IPv4 address of a link that is
 * up and not loopback, a private one (10/8, 172.16/12, 192.168/16) before any other, and Wi-Fi's
 * (`wlan`) before another link's; null when there is none.
 */
fun homeAddress(links: List<NetworkLink>): Inet4Address? = links
    .filter { it.up && !it.loopback }
    .flatMap { link -> link.addresses.filterIsInstance<Inet4Address>().map { link to it } }
    .sortedWith(compareBy({ !it.second.isSiteLocalAddress }, { !it.first.name.startsWith("wlan") }))
    .firstOrNull()?.second

/** This machine's links, for [homeAddress]. */
fun networkLinks(): List<NetworkLink> =
    (NetworkInterface.getNetworkInterfaces()?.toList() ?: emptyList()).map {
        NetworkLink(it.name, it.isUp, it.isLoopback, it.inetAddresses.toList())
    }
