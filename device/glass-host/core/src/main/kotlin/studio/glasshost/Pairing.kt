package studio.glasshost

import java.net.URLEncoder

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
