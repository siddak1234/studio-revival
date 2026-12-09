package studio.glasshost

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/**
 * The calendar feed, on the device and in the dev host: fetched over HTTP on a thread of its own,
 * so the host thread never waits on the network. Gives up [timeoutMillis] after the fetch starts,
 * however slowly the server sends, as the mock's fetch does, and stops reading once the feed passes
 * its limit. On the Mirror it uses Android's own HTTP stack and trust store, which decision 16
 * leaves to be checked on the unit for the calendar's servers.
 */
class HttpFeed(private val timeoutMillis: Int = 20_000) : FeedPort {
    private val threads = Executors.newCachedThreadPool { task ->
        Thread(task, "glass-host feed").apply { isDaemon = true }
    }

    /** Cuts off a fetch still going at its deadline: the connection's own timeouts are per read. */
    private val deadlines = Executors.newSingleThreadScheduledExecutor { task ->
        Thread(task, "glass-host feed deadline").apply { isDaemon = true }
    }

    override fun fetch(url: String, limit: Int, done: (Result<String>) -> Unit) {
        threads.execute { done(runCatching { read(url, limit) }) }
    }

    private fun read(url: String, limit: Int): String {
        val connection = URI(url).toURL().openConnection() as HttpURLConnection
        connection.connectTimeout = timeoutMillis
        connection.readTimeout = timeoutMillis
        connection.setRequestProperty("Accept", "text/calendar, */*")
        val late = AtomicBoolean(false)
        val deadline = deadlines.schedule(
            {
                late.set(true)
                // Closes the socket, so a read blocked on it ends with an IOException.
                connection.disconnect()
            },
            timeoutMillis.toLong(),
            TimeUnit.MILLISECONDS,
        )
        try {
            val status = connection.responseCode
            if (status !in 200..299) throw IOException("the calendar's server answered HTTP $status")
            val text = StringBuilder()
            connection.inputStream.reader(Charsets.UTF_8).use { reader ->
                val buffer = CharArray(8192)
                while (true) {
                    val read = reader.read(buffer)
                    if (read < 0) break
                    text.append(buffer, 0, read)
                    if (text.length > limit) throw IOException("the calendar is longer than the host takes")
                }
            }
            if (late.get()) throw IOException(TOO_SLOW)
            return text.toString()
        } catch (e: IOException) {
            if (late.get()) throw IOException(TOO_SLOW, e)
            throw e
        } finally {
            deadline.cancel(false)
            connection.disconnect()
        }
    }

    private companion object {
        const val TOO_SLOW = "the calendar's server took too long"
    }
}
