package studio.glasshost

import kotlin.io.encoding.Base64
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Assertions.fail
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.ControlMessage
import studio.glasshost.dev.DEV_PAIRING_TOKEN
import studio.glasshost.dev.fakePorts
import java.io.IOException
import java.net.InetAddress
import java.net.URI
import java.net.http.HttpClient
import java.net.http.WebSocket
import java.nio.ByteBuffer
import java.time.Duration
import java.util.Collections
import java.util.concurrent.CompletionStage
import java.util.concurrent.CountDownLatch
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/** Which contract a socket speaks. */
enum class Side(val path: String) {
    UI("/ui") {
        override fun errors(text: String) = Schema.capabilityErrors(text)

        override fun decode(message: JsonElement) {
            CapabilityMessage.fromJson(message)
        }
    },
    REMOTE("/remote") {
        override fun errors(text: String) = Schema.controlErrors(text)

        override fun decode(message: JsonElement) {
            ControlMessage.fromJson(message)
        }
    }, ;

    abstract fun errors(text: String): List<String>

    /** Decodes as glass-host does; throws where glass-host rejects the message. */
    abstract fun decode(message: JsonElement)

    /** Whether glass-host accepts this text as a message: it parses as JSON and decodes. */
    fun accepts(text: String): Boolean {
        val message = JsonText.parse(text) ?: return false
        return runCatching { decode(message) }.isSuccess
    }
}

/**
 * A real WebSocket client for the conformance tests, built on the JDK's own client so that it shares
 * no code with the server. Every message glass-host sends it is checked against glass.schema.json,
 * and every message it sends is checked to be accepted by glass-host exactly when the schema allows it.
 */
class TestSocket private constructor(private val side: Side) : WebSocket.Listener {
    private val messages = LinkedBlockingQueue<JsonObject>()
    private val text = StringBuilder()
    private val closed = CountDownLatch(1)
    private lateinit var socket: WebSocket

    /** Contract breaches seen on the client's threads, reported by [checkContract]. */
    private val problems: MutableList<String> = Collections.synchronizedList(ArrayList())

    @Volatile
    var closeCode: Int? = null
        private set

    override fun onOpen(webSocket: WebSocket) {
        webSocket.request(1)
    }

    override fun onText(webSocket: WebSocket, data: CharSequence, last: Boolean): CompletionStage<*>? {
        text.append(data)
        if (last) {
            val message = text.toString()
            text.setLength(0)
            val errors = side.errors(message)
            if (errors.isNotEmpty()) problems.add("glass-host sent $message, which breaks the contract: $errors")
            messages.add(Json.parseToJsonElement(message).jsonObject)
        }
        webSocket.request(1)
        return null
    }

    override fun onBinary(webSocket: WebSocket, data: ByteBuffer, last: Boolean): CompletionStage<*>? {
        problems.add("glass-host sent a binary message")
        webSocket.request(1)
        return null
    }

    override fun onClose(webSocket: WebSocket, statusCode: Int, reason: String): CompletionStage<*>? {
        closeCode = statusCode
        closed.countDown()
        return null
    }

    override fun onError(webSocket: WebSocket, error: Throwable) {
        closed.countDown()
    }

    /** Sends one text message, after checking glass-host accepts it exactly when the schema does. */
    fun send(message: String) {
        val valid = side.errors(message).isEmpty()
        assertEquals(valid, side.accepts(message), "glass-host and the schema disagree on $message")
        socket.sendText(message, true).get(TIMEOUT_SECONDS, TimeUnit.SECONDS)
    }

    fun sendBinary(message: String) {
        socket.sendBinary(ByteBuffer.wrap(message.toByteArray(Charsets.UTF_8)), true)
            .get(TIMEOUT_SECONDS, TimeUnit.SECONDS)
    }

    /** The next message glass-host sends. */
    fun next(): JsonObject =
        messages.poll(TIMEOUT_SECONDS, TimeUnit.SECONDS) ?: fail("glass-host sent nothing in ${TIMEOUT_SECONDS}s")

    /** Everything glass-host sends from now until it has been quiet for [quietMillis]. */
    fun drain(quietMillis: Long = QUIET_MILLIS): List<JsonObject> {
        val all = ArrayList<JsonObject>()
        while (true) all.add(messages.poll(quietMillis, TimeUnit.MILLISECONDS) ?: return all)
    }

    fun awaitClose(): Int? {
        assertTrue(closed.await(TIMEOUT_SECONDS, TimeUnit.SECONDS), "glass-host did not close the socket")
        return closeCode
    }

    fun close() {
        if (!socket.isOutputClosed) socket.sendClose(WebSocket.NORMAL_CLOSURE, "")
        socket.abort()
    }

    fun checkContract() {
        assertEquals(emptyList<String>(), problems.toList())
    }

    companion object {
        const val TIMEOUT_SECONDS = 5L
        const val QUIET_MILLIS = 300L

        private val client: HttpClient = HttpClient.newHttpClient()

        /** Connects to glass-host; throws (an ExecutionException) when the server refuses. */
        fun connect(side: Side, port: Int, address: String = "127.0.0.1", path: String = side.path): TestSocket {
            val listener = TestSocket(side)
            listener.socket = client.newWebSocketBuilder()
                .connectTimeout(Duration.ofSeconds(TIMEOUT_SECONDS))
                .buildAsync(URI("ws://$address:$port$path"), listener)
                .get(TIMEOUT_SECONDS, TimeUnit.SECONDS)
            return listener
        }
    }
}

/**
 * A running GlassServer on free ports, with the client sockets a test opens, closed and checked at
 * the end, when no listener may have stopped. `/remote` listens on [remoteAddress].
 */
class Harness(
    manifests: AppManifests = AppManifests { TEST_MANIFESTS },
    val ports: Ports = fakePorts(),
    remoteAddress: InetAddress = IPV4_LOOPBACK,
) {
    /** The listeners the server reported stopped. */
    private val failures: MutableList<IOException> = Collections.synchronizedList(ArrayList())

    val server = GlassServer(
        GlassHost(manifests, PairingCheck { it == DEV_PAIRING_TOKEN }, ports),
        uiPort = 0,
        remoteAddress = remoteAddress,
        remotePort = 0,
        onFailure = { failures.add(it) },
    ).also { it.start() }

    private val sockets = ArrayList<TestSocket>()

    fun port(side: Side): Int = if (side == Side.UI) server.uiPort else server.remotePort

    fun connect(side: Side, path: String = side.path, address: String = "127.0.0.1"): TestSocket =
        TestSocket.connect(side, port(side), address, path).also { sockets.add(it) }

    /** A /ui socket that said hello as [app] and was welcomed. */
    fun ui(app: String, address: String = "127.0.0.1"): TestSocket {
        val socket = connect(Side.UI, address = address)
        socket.send("""{"kind":"hello","protocol":"capability","version":1,"app":"$app"}""")
        assertEquals(json("""{"kind":"welcome","version":1}"""), socket.next())
        return socket
    }

    /** A /remote socket that paired with [token] and was welcomed. */
    fun remote(token: String = DEV_PAIRING_TOKEN, address: String = "127.0.0.1"): TestSocket {
        val socket = connect(Side.REMOTE, address = address)
        socket.send("""{"kind":"hello","protocol":"control","version":1,"pairingToken":"$token"}""")
        assertEquals(json("""{"kind":"welcome","version":1}"""), socket.next())
        return socket
    }

    fun stop() {
        try {
            sockets.forEach { it.checkContract() }
        } finally {
            for (socket in sockets) {
                try {
                    socket.close()
                } catch (e: Exception) {
                    // Already closed by the server.
                }
            }
            server.stop()
        }
        assertEquals(emptyList<IOException>(), failures.toList(), "a listener stopped while the test ran")
    }
}

val IPV4_LOOPBACK: InetAddress = InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1))

fun json(text: String): JsonObject = Json.parseToJsonElement(text).jsonObject

fun request(id: String, app: String, capability: String, op: String, args: String? = null): String =
    """{"kind":"request","id":"$id","app":"$app","capability":"$capability","op":"$op"""" +
        (if (args == null) "" else ""","args":$args""") + "}"

fun success(id: String, capability: String, op: String, result: String): JsonObject =
    json("""{"kind":"response","id":"$id","ok":true,"capability":"$capability","op":"$op","result":$result}""")

/** A failure response with [id], code unavailable and [message]. */
fun unavailable(id: String, message: String): JsonObject =
    json("""{"kind":"response","id":"$id","ok":false,"error":{"code":"unavailable","message":"$message"}}""")

fun event(topic: String, data: String): JsonObject = json("""{"kind":"event","topic":"$topic","data":$data}""")

/** The code of a failure response with [id]; fails when [message] is anything else. */
fun failureCode(id: String, message: JsonObject): String {
    assertEquals(setOf("kind", "id", "ok", "error"), message.keys, "not a failure: $message")
    assertEquals(json("""{"kind":"response","id":"$id","ok":false}"""), JsonObject(message - "error"))
    return (message.getValue("error") as JsonObject).getValue("code").toString().trim('"')
}

/**
 * Sends the contract's 20 operations on [this] socket, which said hello as [app], an app whose
 * manifest lists every capability, in the order of mock-host.test.ts's scenario, and checks each
 * answer, and the events among them, against what the mock host answers with its device as it starts:
 * with no calendar link set, so calendar.feed answers unavailable and nothing is fetched, no phone
 * paired, and the pairing [link] the host gives, the mock's none.
 */
fun TestSocket.checkAllOperations(app: String, link: String? = null) {
    val prompt = """{"available":true,"permission":"prompt"}"""
    val granted = """{"available":true,"permission":"granted"}"""
    // Each operation, its arguments and its result, in the mock scenario's order.
    val calls = listOf(
        Triple("camera.status", null, prompt),
        Triple("camera.request", null, granted),
        Triple("mic.status", null, prompt),
        Triple("mic.request", null, granted),
        Triple("mic.status", null, granted),
        Triple("display.info", null, MockHostScenariosTest.DISPLAY),
        Triple("display.keepAwake", """{"on":true}""", """{"on":true}"""),
        Triple("storage.set", """{"key":"k","value":"v"}""", "{}"),
        Triple("storage.get", """{"key":"k"}""", """{"value":"v"}"""),
        Triple("storage.remove", """{"key":"k"}""", "{}"),
        Triple("speaker.getVolume", null, """{"level":0.5}"""),
        Triple("speaker.setVolume", """{"level":0.2}""", """{"level":0.2}"""),
        Triple("settings.get", """{"key":"calendarLink"}""", """{"key":"calendarLink","value":null}"""),
    )
    val events = ArrayList<JsonObject>()
    var sent = 0
    fun call(operation: String, args: String?, result: String) {
        val (capability, op) = operation.split(".")
        val id = "${++sent}"
        send(request(id, app, capability, op, args))
        // TestSocket checks every message against the schema as it arrives.
        var answer = next()
        while (answer["kind"] == JsonPrimitive("event")) {
            events.add(answer)
            answer = next()
        }
        assertEquals(success(id, capability, op, result), answer, operation)
    }
    for ((operation, args, result) in calls) call(operation, args, result)
    val feed = "${++sent}"
    send(request(feed, app, "calendar", "feed"))
    assertEquals(unavailable(feed, "no calendar link is set: add it on the phone remote"), next(), "calendar.feed")
    // A photo, sent in pieces as CapabilityClient.photos.add sends it in the mock scenario, then read
    // back and sent to no phone.
    val full = jpeg(20_000, 1)
    val thumbnail = jpeg(100, 2)
    val piece = { part: String, offset: Int, bytes: ByteArray ->
        """{"upload":"u1","part":"$part","offset":$offset,"data":"${Base64.encode(bytes)}"}"""
    }
    val photo = """{"id":"1","taken":"2026-12-08T17:41:00Z","source":"mirror","width":1080,"height":1440}"""
    call("photos.list", null, """{"photos":[]}""")
    call(
        "photos.begin",
        """{"upload":"u1","bytes":20000,"thumbnailBytes":100,"width":1080,"height":1440,"taken":"2026-12-08T17:41:00Z"}""",
        "{}",
    )
    call("photos.put", piece("thumbnail", 0, thumbnail), "{}")
    call("photos.put", piece("full", 0, full.copyOfRange(0, 12_288)), "{}")
    call("photos.put", piece("full", 12_288, full.copyOfRange(12_288, 20_000)), "{}")
    call("photos.finish", """{"upload":"u1"}""", photo)
    call(
        "photos.get",
        """{"id":"1","part":"thumbnail"}""",
        """{"id":"1","part":"thumbnail","data":"${Base64.encode(thumbnail)}"}""",
    )
    call("photos.send", """{"id":"1"}""", """{"phones":0}""")
    call("pairing.status", null, """{"link":${JsonPrimitive(link)},"phones":0}""")
    assertEquals(
        listOf(
            event("camera", granted),
            event("mic", granted),
            event("speaker", """{"level":0.2}"""),
            event("photos", photo),
        ),
        events,
    )
}

/** When the mock scenarios' photos were taken. */
const val TAKEN = "2026-12-08T17:41:00Z"

/** [size] bytes of [fill] that start as a JPEG does, FF D8 FF, as the mock scenarios' photos do. */
fun jpeg(size: Int, fill: Int): ByteArray =
    ByteArray(size) { fill.toByte() }.also { bytes ->
        bytes[0] = 0xFF.toByte()
        bytes[1] = 0xD8.toByte()
        bytes[2] = 0xFF.toByte()
    }
