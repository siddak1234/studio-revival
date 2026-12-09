package studio.glasshost

import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.io.File
import java.net.InetSocketAddress
import java.net.Socket

/** The page server: the web bundles' files, and nothing outside them, over plain HTTP. */
class StaticPagesTest {
    @TempDir
    lateinit var root: File

    private lateinit var pages: StaticPages

    @BeforeEach
    fun start() {
        File(root, "assets").mkdirs()
        File(root, "index.html").writeText("<!doctype html><title>home</title>")
        File(root, "assets/app.js").writeText("console.log('é')")
        File(root, "manifest.webmanifest").writeText("{}")
        File(root, "a b.txt").writeText("spaced")
        File(root.parentFile, "secret.txt").writeText("outside")
        pages = StaticPages(InetSocketAddress("127.0.0.1", 0), FolderPages(root))
    }

    @AfterEach
    fun stop() = pages.stop()

    /** Sends [request] as written and returns the whole answer: its status line, its head, and its body. */
    private fun send(request: String): Triple<String, String, String> {
        Socket("127.0.0.1", pages.port).use { socket ->
            socket.soTimeout = 5_000
            socket.getOutputStream().apply {
                write(request.toByteArray(Charsets.ISO_8859_1))
                flush()
            }
            val answer = socket.getInputStream().readBytes().toString(Charsets.UTF_8)
            val head = answer.substringBefore("\r\n\r\n")
            return Triple(head.substringBefore("\r\n"), head, answer.substringAfter("\r\n\r\n"))
        }
    }

    private fun get(target: String, method: String = "GET") = send("$method $target HTTP/1.1\r\nHost: x\r\n\r\n")

    @Test
    fun `serves the index for the root and a file by its path, each with its type, and not to be cached`() {
        val (status, head, body) = get("/")
        assertEquals("HTTP/1.1 200 OK", status)
        assertTrue("Content-Type: text/html; charset=utf-8" in head, head)
        assertTrue("Cache-Control: no-cache" in head, head)
        assertTrue("Connection: close" in head, head)
        assertEquals("<!doctype html><title>home</title>", body)
        val (_, js, script) = get("/assets/app.js?v=1#x")
        assertTrue("Content-Type: text/javascript; charset=utf-8" in js, js)
        assertTrue("Content-Length: ${"console.log('é')".toByteArray().size}" in js, js)
        assertEquals("console.log('é')", script)
        assertTrue("Content-Type: application/manifest+json" in get("/manifest.webmanifest").second)
        assertEquals("spaced", get("/a%20b.txt").third)
    }

    @Test
    fun `answers HEAD with the head alone, and only GET and HEAD`() {
        val (status, head, body) = get("/", "HEAD")
        assertEquals("HTTP/1.1 200 OK", status)
        assertTrue("Content-Length: 34" in head, head)
        assertEquals("", body)
        val (refused, allowed, _) = get("/", "POST")
        assertEquals("HTTP/1.1 405 Method Not Allowed", refused)
        assertTrue("Allow: GET, HEAD" in allowed, allowed)
    }

    @Test
    fun `serves nothing outside its files`() {
        assertEquals("HTTP/1.1 404 Not Found", get("/missing.js").first)
        assertEquals("HTTP/1.1 404 Not Found", get("/assets").first)
        for (target in listOf("/../secret.txt", "/assets/../../secret.txt", "/%2e%2e/secret.txt", "/assets%2F..%2F..%2Fsecret.txt", "/a\\b", "/%00", "//etc/passwd", "/assets//app.js", "/./index.html", "secret.txt", "/%zz", "/%c3")) {
            assertEquals("HTTP/1.1 400 Bad Request", get(target).first, target)
        }
    }

    @Test
    fun `refuses a request it cannot read`() {
        assertEquals("HTTP/1.1 400 Bad Request", send("GET /\r\n\r\n").first)
        assertEquals("HTTP/1.1 400 Bad Request", send("GET / SPDY/3\r\n\r\n").first)
        assertEquals("HTTP/1.1 431 Request Header Fields Too Large", send("GET / HTTP/1.1\r\nX: ${"a".repeat(17_000)}\r\n\r\n").first)
    }

    @Test
    fun `reads a path as the browser wrote it`() {
        assertEquals("index.html", StaticPages.pagePath("/"))
        assertEquals("assets/index.html", StaticPages.pagePath("/assets/"))
        assertEquals("assets/app.js", StaticPages.pagePath("/assets/app.js?x=/../y"))
        assertEquals("é.txt", StaticPages.pagePath("/%C3%A9.txt"))
        assertNull(StaticPages.pagePath("/%C3"))
        assertEquals("text/css; charset=utf-8", StaticPages.contentType("assets/a.CSS"))
        assertEquals("application/octet-stream", StaticPages.contentType("assets/blob"))
    }
}
