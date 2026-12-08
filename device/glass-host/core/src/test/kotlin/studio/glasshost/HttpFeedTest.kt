package studio.glasshost

import com.sun.net.httpserver.HttpServer
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import studio.glasshost.dev.HttpFeed
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong

/** The dev host's calendar feed against a feed server on the loopback address. */
class HttpFeedTest {
    private val server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).also { it.start() }

    @AfterEach
    fun stop() {
        server.stop(0)
    }

    private fun serve(path: String, status: Int, body: ByteArray) {
        server.createContext(path) { exchange ->
            exchange.sendResponseHeaders(status, if (body.isEmpty()) -1 else body.size.toLong())
            exchange.responseBody.use { it.write(body) }
        }
    }

    private fun fetch(path: String, limit: Int = CALENDAR_FEED_LIMIT, feed: HttpFeed = HttpFeed()): Result<String> {
        val result = CompletableFuture<Result<String>>()
        feed.fetch("http://127.0.0.1:${server.address.port}$path", limit) { result.complete(it) }
        return result.get(20, TimeUnit.SECONDS)
    }

    @Test
    fun `reads a feed as UTF-8, a byte order mark included, as the mock host does`() {
        val text = "﻿BEGIN:VCALENDAR\r\nSUMMARY:Café ☕\r\nEND:VCALENDAR\r\n"
        serve("/a.ics", 200, text.toByteArray(Charsets.UTF_8))
        assertEquals(text, fetch("/a.ics").getOrThrow())
    }

    @Test
    fun `fails on an answer other than 2xx`() {
        serve("/gone.ics", 404, ByteArray(0))
        assertEquals("the calendar's server answered HTTP 404", fetch("/gone.ics").exceptionOrNull()?.message)
    }

    @Test
    fun `gives up once the whole fetch passes its deadline, however slowly the server sends`() {
        server.createContext("/slow.ics") { exchange ->
            try {
                exchange.sendResponseHeaders(200, 0)
                exchange.responseBody.use { body ->
                    // A byte every 100 ms: each read is quick, and the feed never ends.
                    repeat(200) {
                        body.write('A'.code)
                        body.flush()
                        Thread.sleep(100)
                    }
                }
            } catch (closed: IOException) {
                // The feed's reader hung up.
            }
        }
        val started = System.nanoTime()
        val result = fetch("/slow.ics", feed = HttpFeed(timeoutMillis = 500))
        assertEquals("the calendar's server took too long", result.exceptionOrNull()?.message)
        assertTrue(System.nanoTime() - started < TimeUnit.SECONDS.toNanos(5), "it waited past its deadline")
    }

    @Test
    fun `stops reading a feed once it passes the limit`() {
        val written = AtomicLong()
        val stopped = CountDownLatch(1)
        val endless = 64L * 1024 * 1024
        server.createContext("/endless.ics") { exchange ->
            try {
                exchange.sendResponseHeaders(200, 0)
                val chunk = ByteArray(8192) { 'A'.code.toByte() }
                exchange.responseBody.use { body ->
                    while (written.get() < endless) {
                        body.write(chunk)
                        written.addAndGet(chunk.size.toLong())
                    }
                }
            } catch (closed: IOException) {
                // The feed's reader hung up.
            } finally {
                stopped.countDown()
            }
        }
        assertEquals("the calendar is longer than the host takes", fetch("/endless.ics", limit = 100_000).exceptionOrNull()?.message)
        assertTrue(stopped.await(20, TimeUnit.SECONDS))
        assertTrue(written.get() < endless, "the server wrote the whole feed, ${written.get()} bytes")
    }
}
