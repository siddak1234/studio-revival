package studio.glasshost.dev

import studio.glasshost.FeedPort
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.util.concurrent.Executors

/**
 * The dev host's calendar feed: fetched over HTTP on a thread of its own, as the Android module's
 * will be, so the host thread never waits on the network. Gives up after [timeoutMillis] to connect
 * or to read, and stops reading once the feed passes its limit.
 */
class HttpFeed(private val timeoutMillis: Int = 20_000) : FeedPort {
    private val threads = Executors.newCachedThreadPool { task ->
        Thread(task, "glass-host feed").apply { isDaemon = true }
    }

    override fun fetch(url: String, limit: Int, done: (Result<String>) -> Unit) {
        threads.execute { done(runCatching { read(url, limit) }) }
    }

    private fun read(url: String, limit: Int): String {
        val connection = URI(url).toURL().openConnection() as HttpURLConnection
        connection.connectTimeout = timeoutMillis
        connection.readTimeout = timeoutMillis
        connection.setRequestProperty("Accept", "text/calendar, */*")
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
            return text.toString()
        } finally {
            connection.disconnect()
        }
    }
}
