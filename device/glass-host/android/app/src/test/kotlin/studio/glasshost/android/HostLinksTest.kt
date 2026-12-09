package studio.glasshost.android

import org.junit.Assert.assertEquals
import org.junit.Test
import java.net.URI
import java.net.URLDecoder

class HostLinksTest {
    @Test
    fun `opens the home view from its own pages, with the Capability API's address`() {
        val url = homeViewUrl(HostPorts.UI_PAGES, HostPorts.UI)
        assertEquals("http://127.0.0.1:7073/?bridge=ws%3A%2F%2F127.0.0.1%3A7072%2Fui", url)
        assertEquals("bridge=ws://127.0.0.1:7072/ui", URLDecoder.decode(URI(url).rawQuery, "UTF-8"))
    }

    @Test
    fun `gives the phone the remote's pages and the Control protocol on the mirror's home address`() {
        assertEquals(
            "http://192.168.1.20:7070/?mirror=ws%3A%2F%2F192.168.1.20%3A7071%2Fremote&token=Qk9lR3d2Y2xpZW50X3Rva2Vu",
            mirrorLink("192.168.1.20", "Qk9lR3d2Y2xpZW50X3Rva2Vu"),
        )
    }
}
