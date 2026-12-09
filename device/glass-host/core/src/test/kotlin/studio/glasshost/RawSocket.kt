package studio.glasshost

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.DataInputStream
import java.net.Socket

/**
 * A WebSocket client that writes each frame itself, for what the JDK's client cannot send: a request
 * target java.net.URI rejects, a frame header whose payload never follows, a message in fragments.
 * As with [TestSocket], every message glass-host sends it is checked against glass.schema.json, and
 * every whole message it sends is checked to be accepted by glass-host exactly when the schema
 * allows it.
 */
class RawSocket private constructor(private val side: Side, private val socket: Socket) : Closeable {
    private val input = DataInputStream(BufferedInputStream(socket.getInputStream()))
    private val output = socket.getOutputStream()

    /** Sends [text] in one text frame. */
    fun send(text: String) = write(textFrame(text))

    /** [text] as one text frame, for [write]: checked first, as [send] checks it. */
    fun textFrame(text: String): ByteArray {
        checkAgreement(text)
        return encode(TEXT, text.toByteArray(Charsets.UTF_8))
    }

    /** Checks glass-host accepts [text] exactly when the schema does; for a message sent in pieces. */
    fun checkAgreement(text: String) {
        assertEquals(side.errors(text).isEmpty(), side.accepts(text), "glass-host and the schema disagree on $text")
    }

    /** Writes one masked frame (see [encode]). */
    fun frame(opcode: Int, payload: ByteArray, fin: Boolean = true, announced: Long = payload.size.toLong()) =
        write(encode(opcode, payload, fin, announced))

    /**
     * Writes [frames] in one write, so that they reach glass-host together, before it can answer the
     * first. A test of what glass-host does with the frames behind one that closes the socket then
     * does not hang on how fast it closes, as with the JDK's client, whose output shuts once the
     * close arrives (TestSocket.onClose).
     */
    fun write(vararg frames: ByteArray) {
        output.write(frames.fold(ByteArray(0), ByteArray::plus))
        output.flush()
    }

    /**
     * One masked frame carrying [payload]. [announced] is the payload length its header announces;
     * a larger one announces bytes that never follow.
     */
    fun encode(opcode: Int, payload: ByteArray, fin: Boolean = true, announced: Long = payload.size.toLong()): ByteArray {
        val frame = ByteArrayOutputStream()
        frame.write((if (fin) 0x80 else 0) or opcode)
        when {
            announced < 126 -> frame.write(0x80 or announced.toInt())
            announced <= 0xFFFF -> {
                frame.write(0x80 or 126)
                frame.write((announced shr 8).toInt() and 0xFF)
                frame.write(announced.toInt() and 0xFF)
            }
            else -> {
                frame.write(0x80 or 127)
                for (shift in 56 downTo 0 step 8) frame.write((announced shr shift).toInt() and 0xFF)
            }
        }
        frame.write(MASK)
        for ((i, byte) in payload.withIndex()) frame.write(byte.toInt() xor MASK[i % MASK.size].toInt())
        return frame.toByteArray()
    }

    /** The next message glass-host sends. */
    fun next(): JsonObject {
        val (opcode, payload) = read()
        assertEquals(TEXT, opcode, "expected a text frame")
        val text = payload.toString(Charsets.UTF_8)
        assertEquals(emptyList<String>(), side.errors(text), "glass-host sent $text, which breaks the contract")
        return Json.parseToJsonElement(text).jsonObject
    }

    /** The status code of the close frame glass-host sends next. */
    fun closeCode(): Int {
        val (opcode, payload) = read()
        assertEquals(CLOSE, opcode, "expected a close frame")
        assertTrue(payload.size >= 2, "the close frame carries no status code")
        return ((payload[0].toInt() and 0xFF) shl 8) or (payload[1].toInt() and 0xFF)
    }

    /** One unmasked frame from the server: its opcode and payload. */
    private fun read(): Pair<Int, ByteArray> {
        val first = input.readUnsignedByte()
        val length = when (val short = input.readUnsignedByte() and 0x7F) {
            126 -> input.readUnsignedShort().toLong()
            127 -> input.readLong()
            else -> short.toLong()
        }
        val payload = ByteArray(Math.toIntExact(length))
        input.readFully(payload)
        return (first and 0x0F) to payload
    }

    override fun close() = socket.close()

    companion object {
        const val CONTINUATION = 0x0
        const val TEXT = 0x1
        const val CLOSE = 0x8
        private val MASK = byteArrayOf(1, 2, 3, 4)

        /**
         * Connects to 127.0.0.1 and asks to upgrade [target], naming [host] and, if given, [origin].
         * Returns the socket and the status line of glass-host's answer; the socket carries frames
         * only after `HTTP/1.1 101`.
         */
        fun upgrade(
            side: Side,
            port: Int,
            target: String = side.path,
            host: String = "127.0.0.1:$port",
            origin: String? = null,
        ): Pair<RawSocket, String> {
            val socket = Socket("127.0.0.1", port)
            socket.soTimeout = Math.toIntExact(TestSocket.TIMEOUT_SECONDS * 1_000)
            val raw = RawSocket(side, socket)
            val request = "GET $target HTTP/1.1\r\nHost: $host\r\nUpgrade: websocket\r\n" +
                (if (origin == null) "" else "Origin: $origin\r\n") +
                "Connection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n"
            raw.output.write(request.toByteArray(Charsets.US_ASCII))
            raw.output.flush()
            val head = StringBuilder()
            while (!head.endsWith("\r\n\r\n")) head.append(raw.input.readUnsignedByte().toChar())
            return raw to head.substring(0, head.indexOf("\r\n"))
        }

        /** A socket upgraded at its side's path. */
        fun open(side: Side, port: Int): RawSocket {
            val (raw, status) = upgrade(side, port)
            assertTrue(status.startsWith("HTTP/1.1 101 "), "the upgrade was refused: $status")
            return raw
        }
    }
}
