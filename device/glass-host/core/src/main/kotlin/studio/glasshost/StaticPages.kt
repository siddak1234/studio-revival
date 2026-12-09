package studio.glasshost

import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketException
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CodingErrorAction
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException

/** Where a page server's files come from: a file's bytes by its path, such as `index.html` or `assets/app.js`, or null. */
fun interface PageSource {
    fun open(path: String): InputStream?
}

/** A folder's files, for the dev host and the tests; the device's come from its APK. */
class FolderPages(private val folder: File) : PageSource {
    override fun open(path: String): InputStream? {
        val file = File(folder, path)
        return if (file.isFile) file.inputStream() else null
    }
}

/**
 * A small HTTP/1.1 server of the files in [source], on [address] (port 0 picks one; [port] says
 * which): the home view's web bundle on 127.0.0.1 for the engine, and the phone remote's on the home
 * network (decision 13). It answers GET and HEAD only, each whole, and closes the connection after.
 * A path names a file under the source, a path ending in `/` that folder's index.html, and nothing
 * outside it: a path with `..`, `.`, an empty segment, a backslash or a NUL is refused, as is one
 * that is not UTF-8. Every answer asks not to be cached, so a bundle an update replaces is fetched
 * afresh. A connection that sends nothing for 10 seconds, or a request head over 16 KiB, is closed;
 * after an answer, the server waits up to a second for the client to close first.
 */
class StaticPages(address: InetSocketAddress, private val source: PageSource) {
    private val server = ServerSocket().apply {
        reuseAddress = true
        bind(address, BACKLOG)
    }

    /** The port this server listens on. */
    val port: Int get() = server.localPort

    private val workers: ExecutorService = Executors.newFixedThreadPool(WORKERS) { task ->
        Thread(task, "glass-host pages").apply { isDaemon = true }
    }

    init {
        Thread({ accept() }, "glass-host pages accept").apply { isDaemon = true }.start()
    }

    /** Stops listening and drops the connections still being answered. */
    fun stop() {
        server.close()
        workers.shutdownNow()
    }

    private fun accept() {
        while (true) {
            val socket = try {
                server.accept()
            } catch (e: IOException) {
                return // Closed by stop().
            }
            try {
                workers.execute { serve(socket) }
            } catch (e: RejectedExecutionException) {
                socket.close()
            }
        }
    }

    private fun serve(socket: Socket) {
        try {
            socket.use {
                it.soTimeout = READ_TIMEOUT_MILLIS
                answer(it.getInputStream(), it.getOutputStream())
                // Closes gently: ends the answer, then takes what the client still sends, a refused
                // request's rest among it, since closing with bytes unread would reset the connection,
                // and the client could lose the answer before reading it.
                it.shutdownOutput()
                it.soTimeout = DRAIN_MILLIS
                val rest = ByteArray(8_192)
                var drained = 0
                while (drained < DRAIN_LIMIT) {
                    val read = it.getInputStream().read(rest)
                    if (read < 0) break
                    drained += read
                }
            }
        } catch (e: IOException) {
            // The client went away, or sent nothing in time: nothing more to do.
        }
    }

    private fun answer(input: InputStream, output: OutputStream) {
        val head = readHead(input) ?: return output.write(response(431, "Request Header Fields Too Large"))
        val parts = head.substringBefore("\r\n").split(' ')
        if (parts.size != 3 || !parts[2].startsWith("HTTP/1.")) return output.write(response(400, "Bad Request"))
        val (method, target) = parts
        if (method != "GET" && method != "HEAD") {
            return output.write(response(405, "Method Not Allowed", extra = "Allow: GET, HEAD\r\n"))
        }
        val path = pagePath(target) ?: return output.write(response(400, "Bad Request"))
        val body = source.open(path)?.use { it.readBytes() } ?: return output.write(response(404, "Not Found"))
        output.write(response(200, "OK", type = contentType(path), length = body.size))
        if (method == "GET") output.write(body)
        output.flush()
    }

    /** The request's head, up to the blank line, or null past [HEAD_LIMIT] bytes. */
    private fun readHead(input: InputStream): String? {
        val head = ByteArrayOutputStream()
        var matched = 0
        while (matched < 4) {
            val byte = input.read()
            if (byte < 0) throw SocketException("the request ended before its head did")
            head.write(byte)
            if (head.size() > HEAD_LIMIT) return null
            matched = when {
                byte == END[matched].code -> matched + 1
                byte == '\r'.code -> 1
                else -> 0
            }
        }
        return head.toString("ISO-8859-1")
    }

    internal companion object {
        private const val BACKLOG = 50
        private const val WORKERS = 4
        private const val READ_TIMEOUT_MILLIS = 10_000
        private const val HEAD_LIMIT = 16_384
        private const val DRAIN_MILLIS = 1_000
        private const val DRAIN_LIMIT = 65_536
        private const val END = "\r\n\r\n"

        /**
         * The file a request target names, or null for one this server refuses: the target's path, up to its
         * query or fragment, percent-decoded as UTF-8, under the source's root, `index.html` for a folder.
         */
        fun pagePath(target: String): String? {
            val raw = target.substringBefore('?').substringBefore('#')
            if (!raw.startsWith('/')) return null
            val decoded = percentDecode(raw) ?: return null
            if ('\\' in decoded || '\u0000' in decoded) return null
            val segments = decoded.substring(1).split('/')
            if (segments.dropLast(1).any { it.isEmpty() } || segments.any { it == "." || it == ".." }) return null
            val path = segments.joinToString("/")
            return if (path.isEmpty() || path.endsWith('/')) "${path}index.html" else path
        }

        /** [text] with each `%XX` read as a byte, the whole read as UTF-8; null when either is malformed. */
        private fun percentDecode(text: String): String? {
            val bytes = ByteArrayOutputStream()
            var i = 0
            while (i < text.length) {
                val c = text[i]
                if (c == '%') {
                    if (i + 2 >= text.length) return null
                    val byte = text.substring(i + 1, i + 3).toIntOrNull(16) ?: return null
                    bytes.write(byte)
                    i += 3
                } else {
                    bytes.write(c.toString().toByteArray(Charsets.UTF_8))
                    i += 1
                }
            }
            return try {
                Charsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes.toByteArray()))
                    .toString()
            } catch (e: CharacterCodingException) {
                null
            }
        }

        /** The type a file is served as, by its extension; the web bundles' kinds, and bytes for any other. */
        fun contentType(path: String): String = when (path.substringAfterLast('/').substringAfterLast('.', "").lowercase()) {
            "html" -> "text/html; charset=utf-8"
            "js", "mjs" -> "text/javascript; charset=utf-8"
            "css" -> "text/css; charset=utf-8"
            "json" -> "application/json"
            "webmanifest" -> "application/manifest+json"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "ico" -> "image/x-icon"
            "woff2" -> "font/woff2"
            "woff" -> "font/woff"
            "txt" -> "text/plain; charset=utf-8"
            else -> "application/octet-stream"
        }

        private fun response(
            status: Int,
            reason: String,
            type: String = "text/plain; charset=utf-8",
            length: Int? = null,
            extra: String = "",
        ): ByteArray {
            val body = if (length == null) "$reason\n" else ""
            val head = "HTTP/1.1 $status $reason\r\n" +
                "Content-Type: $type\r\n" +
                "Content-Length: ${length ?: body.length}\r\n" +
                "Cache-Control: no-cache\r\n" +
                "X-Content-Type-Options: nosniff\r\n" +
                extra +
                "Connection: close\r\n\r\n"
            return (head + body).toByteArray(Charsets.ISO_8859_1)
        }
    }
}
