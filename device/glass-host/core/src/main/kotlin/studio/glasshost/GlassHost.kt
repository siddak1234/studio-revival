package studio.glasshost

import kotlin.io.encoding.Base64
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import studio.glasshost.contract.CalendarFeed
import studio.glasshost.contract.CalendarFeedRequest
import studio.glasshost.contract.CalendarFeedResponse
import studio.glasshost.contract.CameraEvent
import studio.glasshost.contract.CameraRequestRequest
import studio.glasshost.contract.CameraRequestResponse
import studio.glasshost.contract.CameraStatusRequest
import studio.glasshost.contract.CameraStatusResponse
import studio.glasshost.contract.CapabilityDenied
import studio.glasshost.contract.CapabilityDeniedReason
import studio.glasshost.contract.CapabilityEvent
import studio.glasshost.contract.CapabilityFailure
import studio.glasshost.contract.CapabilityFailureError
import studio.glasshost.contract.CapabilityFailureErrorCode
import studio.glasshost.contract.CapabilityHello
import studio.glasshost.contract.CapabilityMessage
import studio.glasshost.contract.CapabilityRequest
import studio.glasshost.contract.CapabilitySuccess
import studio.glasshost.contract.ContractViolation
import studio.glasshost.contract.ControlDenied
import studio.glasshost.contract.ControlDeniedReason
import studio.glasshost.contract.ControlEvent
import studio.glasshost.contract.ControlHello
import studio.glasshost.contract.ControlInputMessage
import studio.glasshost.contract.ControlMessage
import studio.glasshost.contract.ControlPhoto
import studio.glasshost.contract.ControlPhotoBegin
import studio.glasshost.contract.ControlPhotoFinish
import studio.glasshost.contract.ControlPhotoPut
import studio.glasshost.contract.ControlPhotoRefused
import studio.glasshost.contract.ControlPhotoRefusedReason
import studio.glasshost.contract.ControlPhotoSaved
import studio.glasshost.contract.ControlSetting
import studio.glasshost.contract.DisplayInfoRequest
import studio.glasshost.contract.DisplayInfoResponse
import studio.glasshost.contract.DisplayKeepAwakeRequest
import studio.glasshost.contract.DisplayKeepAwakeResponse
import studio.glasshost.contract.Empty
import studio.glasshost.contract.ErrorMessage
import studio.glasshost.contract.MicEvent
import studio.glasshost.contract.MicRequestRequest
import studio.glasshost.contract.MicRequestResponse
import studio.glasshost.contract.MicStatusRequest
import studio.glasshost.contract.MicStatusResponse
import studio.glasshost.contract.PairingEvent
import studio.glasshost.contract.PairingStatus
import studio.glasshost.contract.PairingStatusRequest
import studio.glasshost.contract.PairingStatusResponse
import studio.glasshost.contract.Photo
import studio.glasshost.contract.PhotoData
import studio.glasshost.contract.PhotoList
import studio.glasshost.contract.PhotoPart
import studio.glasshost.contract.PhotoSent
import studio.glasshost.contract.PhotoSource
import studio.glasshost.contract.PhotosBeginRequest
import studio.glasshost.contract.PhotosBeginResponse
import studio.glasshost.contract.PhotosEvent
import studio.glasshost.contract.PhotosFinishRequest
import studio.glasshost.contract.PhotosFinishResponse
import studio.glasshost.contract.PhotosGetRequest
import studio.glasshost.contract.PhotosGetResponse
import studio.glasshost.contract.PhotosListRequest
import studio.glasshost.contract.PhotosListResponse
import studio.glasshost.contract.PhotosPutRequest
import studio.glasshost.contract.PhotosPutResponse
import studio.glasshost.contract.PhotosSendRequest
import studio.glasshost.contract.PhotosSendResponse
import studio.glasshost.contract.RequestId
import studio.glasshost.contract.Setting
import studio.glasshost.contract.SettingKey
import studio.glasshost.contract.SettingsEvent
import studio.glasshost.contract.SettingsGetRequest
import studio.glasshost.contract.SettingsGetResponse
import studio.glasshost.contract.SpeakerEvent
import studio.glasshost.contract.SpeakerGetVolumeRequest
import studio.glasshost.contract.SpeakerGetVolumeResponse
import studio.glasshost.contract.SpeakerSetVolumeRequest
import studio.glasshost.contract.SpeakerSetVolumeResponse
import studio.glasshost.contract.StorageGetRequest
import studio.glasshost.contract.StorageGetResponse
import studio.glasshost.contract.StorageRemoveRequest
import studio.glasshost.contract.StorageRemoveResponse
import studio.glasshost.contract.StorageSetRequest
import studio.glasshost.contract.StorageSetResponse
import studio.glasshost.contract.StorageValue
import studio.glasshost.contract.Welcome

/** One socket, as the host sees it. */
interface Connection<in M> {
    fun send(message: M)

    fun close()
}

/**
 * What the transport calls for each parsed message and when the socket closes. Close is final: a
 * message handed over after it is ignored. [GlassServer] can hand one over late when a socket closes
 * while that message is still being read, because Java-WebSocket may report the close on another thread.
 */
interface Session {
    /**
     * Handles one message. Throws if handling it fails, for example when a port or the app manifests
     * throw; the transport then answers or closes the socket, as the mock host's does ([GlassServer]).
     */
    fun receive(message: JsonElement)

    fun close()
}

/**
 * The engine-independent core of glass-host. It serves the two contracts of decision 12
 * (packages/bridge/contracts/glass.schema.json): the Capability API for web UIs and the Control
 * protocol for phone remotes, and behaves as tooling/preview/mock/host.ts, the reference the UI is
 * built against. Each UI socket speaks for one app, and that app's manifest gates both its requests
 * and the capability events it receives (plan p. 11: "The Capability API gates every access");
 * input from a paired remote goes to every UI socket.
 *
 * Not thread-safe: call it from one thread. [GlassServer] does.
 */
class GlassHost(
    private val manifests: AppManifests,
    private val pairing: PairingCheck,
    private val ports: Ports,
) {
    /** Each UI socket that said hello, with the capabilities its app's manifest lists, in hello order. */
    private val uis = LinkedHashMap<UiSession, Set<String>>()

    /** The remote sockets that have been welcomed: where photos.send sends a photo. */
    private val remotes = LinkedHashSet<RemoteSession>()

    /** A web UI connected at /ui. */
    fun connectUi(connection: Connection<CapabilityMessage>): Session = UiSession(connection)

    /** A phone remote connected at /remote. */
    fun connectRemote(connection: Connection<ControlMessage>): Session = RemoteSession(connection)

    private fun broadcast(event: CapabilityEvent) {
        for ((ui, allowed) in uis.entries.toList()) {
            if (event.topic == "control" || event.topic in allowed) ui.connection.send(event)
        }
    }

    /** How a phone pairs, and how many are paired (pairing.status and PairingEvent). */
    private fun pairingStatus() = PairingStatus(ports.pairing.link(), remotes.size)

    /** Tells the UIs that list pairing that a phone paired or left, or that the link changed. */
    private fun pairingChanged() = broadcast(PairingEvent(pairingStatus()))

    /**
     * Tells the UIs that list pairing that the link [Ports.pairing] gives has changed, as when the
     * mirror's address on the home network does. Call it on the host's thread: [GlassServer.onHostThread].
     */
    fun linkChanged() = pairingChanged()

    /**
     * Keeps a whole upload's photo, from either path, and tells the UIs that list photos. Refuses
     * with storage once the mirror holds 10,000, or when the port cannot keep it.
     */
    private fun keep(open: OpenUpload, source: PhotoSource): Photo {
        finishUpload(open)
        if (ports.photos.count() >= PHOTO_COUNT_LIMIT) {
            throw UploadRefusal(ControlPhotoRefusedReason.STORAGE, "the mirror keeps at most 10,000 photos")
        }
        val photo = try {
            ports.photos.keep(open.start, source, open.full, open.thumbnail)
        } catch (e: Exception) {
            throw UploadRefusal(
                ControlPhotoRefusedReason.STORAGE,
                "the photo could not be kept: ${e.message ?: e.javaClass.simpleName}",
            )
        }
        broadcast(PhotosEvent(photo))
        return photo
    }

    private inner class UiSession(val connection: Connection<CapabilityMessage>) : Session {
        private var app: String? = null
        private var allowed: Set<String> = emptySet()

        /** Read on the feed port's thread too (feed), so it is volatile. */
        @Volatile
        private var closed = false

        /** The upload open on this socket (photos.begin), if any. */
        private var upload: OpenUpload? = null

        override fun receive(message: JsonElement) {
            // A hello read after the close would register a socket that is gone for events.
            if (closed) return
            val decoded = try {
                CapabilityMessage.fromJson(message)
            } catch (violation: ContractViolation) {
                val m = message as? JsonObject
                if (m != null && m["kind"].isText("hello")) {
                    // A first hello the schema rejects is refused, and its socket closed (glass.schema.json,
                    // CapabilityDenied); a second, whatever it holds, closes the socket with no reply.
                    if (app == null) connection.send(CapabilityDenied(capabilityRefusal(m)))
                    return end()
                }
                // Of the other messages the schema rejects, only a request is answered, if its id can be echoed.
                val id = idToAnswer(message) ?: return
                return fail(id, CapabilityFailureErrorCode.INVALID, violation.message ?: "invalid")
            }
            when (decoded) {
                is CapabilityHello -> hello(decoded)
                is CapabilityRequest -> request(decoded)
                else -> Unit
            }
        }

        override fun close() {
            closed = true
            upload = null
            uis.remove(this)
        }

        /** Sends this socket no more events, acts on nothing it still delivers, and closes it. */
        private fun end() {
            closed = true
            upload = null
            uis.remove(this)
            connection.close()
        }

        private fun hello(hello: CapabilityHello) {
            // One socket speaks for one app (glass.schema.json, CapabilityHello).
            if (app != null) return end()
            // Read before the socket takes the app: a hello whose manifests fail leaves it without one, as in the mock.
            val manifest = manifests.all().firstOrNull { it.id == hello.app }
            app = hello.app
            allowed = manifest?.capabilities ?: emptySet()
            uis[this] = allowed
            connection.send(Welcome)
        }

        private fun request(request: CapabilityRequest) {
            val app = app ?: return fail(request.id, CapabilityFailureErrorCode.DENIED, "send hello first")
            if (request.app != app) {
                return fail(
                    request.id,
                    CapabilityFailureErrorCode.DENIED,
                    "this socket said hello as $app, not ${request.app}",
                )
            }
            if (request.capability !in allowed) {
                return fail(
                    request.id,
                    CapabilityFailureErrorCode.DENIED,
                    "$app's manifest does not list ${request.capability}",
                )
            }
            if (request is CalendarFeedRequest) return feed(request)
            if (request.capability == "photos") return photos(request)
            // A port that fails, or answers with a value the contract does not allow, throws here;
            // the transport answers the request with internal (GlassServer), as the mock's does.
            connection.send(handle(request))
        }

        /**
         * Answers calendar.feed when the feed port does, from the port's thread: so this only sends,
         * which the connection allows from any thread, and sends nothing once the socket has closed.
         */
        private fun feed(request: CalendarFeedRequest) {
            val link = ports.storage.get(SETTINGS, SettingKey.CALENDAR_LINK.json)
                ?: return fail(request.id, CapabilityFailureErrorCode.UNAVAILABLE, "no calendar link is set: add it on the phone remote")
            ports.feed.fetch(link, CALENDAR_FEED_LIMIT) { result ->
                if (closed) return@fetch
                val answer = try {
                    CalendarFeedResponse(request.id, CalendarFeed(result.getOrThrow()))
                } catch (e: Exception) {
                    return@fetch fail(
                        request.id,
                        CapabilityFailureErrorCode.UNAVAILABLE,
                        "the calendar could not be fetched: ${e.message ?: e.javaClass.simpleName}",
                    )
                }
                connection.send(answer)
            }
        }

        /** Answers the photos operations, whose uploads belong to this socket. */
        private fun photos(request: CapabilityRequest) {
            try {
                when (request) {
                    is PhotosListRequest -> connection.send(PhotosListResponse(request.id, PhotoList(ports.photos.list())))
                    is PhotosGetRequest -> {
                        val (id, part) = request.args
                        val (_, bytes) = ports.photos.read(id, part)
                            ?: return fail(request.id, CapabilityFailureErrorCode.UNAVAILABLE, noPhoto(id))
                        connection.send(PhotosGetResponse(request.id, PhotoData(id, part, Base64.encode(bytes))))
                    }
                    is PhotosBeginRequest -> {
                        upload = beginUpload(upload, request.args)
                        connection.send(PhotosBeginResponse(request.id, Empty))
                    }
                    is PhotosPutRequest -> {
                        val open = upload?.takeIf { it.start.upload == request.args.upload }
                            ?: throw notOpen(request.args.upload)
                        // A piece the upload cannot take drops the upload.
                        upload = null
                        putPiece(open, request.args)
                        upload = open
                        connection.send(PhotosPutResponse(request.id, Empty))
                    }
                    is PhotosFinishRequest -> {
                        val open = upload?.takeIf { it.start.upload == request.args.upload }
                            ?: throw notOpen(request.args.upload)
                        upload = null
                        connection.send(PhotosFinishResponse(request.id, keep(open, PhotoSource.MIRROR)))
                    }
                    is PhotosSendRequest -> {
                        val (photo, bytes) = ports.photos.read(request.args.id, PhotoPart.FULL)
                            ?: return fail(request.id, CapabilityFailureErrorCode.UNAVAILABLE, noPhoto(request.args.id))
                        val data = Base64.encode(bytes)
                        for (remote in remotes.toList()) remote.connection.send(ControlPhoto(photo, data))
                        connection.send(PhotosSendResponse(request.id, PhotoSent(remotes.size)))
                    }
                    else -> error("${request.capability}.${request.op} is no photos operation")
                }
            } catch (refusal: UploadRefusal) {
                val code = if (refusal.reason == ControlPhotoRefusedReason.STORAGE) {
                    CapabilityFailureErrorCode.UNAVAILABLE
                } else {
                    CapabilityFailureErrorCode.INVALID
                }
                fail(request.id, code, refusal.message ?: "")
            }
        }

        private fun fail(id: String, code: CapabilityFailureErrorCode, message: String) {
            connection.send(CapabilityFailure(id, CapabilityFailureError(code, withinLimit(message))))
        }
    }

    /** A success that echoes the request's capability and op, with that operation's result. */
    private fun handle(request: CapabilityRequest): CapabilitySuccess = when (request) {
        is CameraStatusRequest -> CameraStatusResponse(request.id, ports.camera.status())
        is CameraRequestRequest -> {
            val status = ports.camera.request()
            broadcast(CameraEvent(status))
            CameraRequestResponse(request.id, status)
        }
        is MicStatusRequest -> MicStatusResponse(request.id, ports.mic.status())
        is MicRequestRequest -> {
            val status = ports.mic.request()
            broadcast(MicEvent(status))
            MicRequestResponse(request.id, status)
        }
        is DisplayInfoRequest -> DisplayInfoResponse(request.id, ports.display.info())
        is DisplayKeepAwakeRequest ->
            DisplayKeepAwakeResponse(request.id, ports.display.keepAwake(request.args))
        is StorageGetRequest ->
            StorageGetResponse(request.id, StorageValue(ports.storage.get(request.app, request.args.key)))
        is StorageSetRequest -> {
            ports.storage.set(request.app, request.args.key, request.args.value)
            StorageSetResponse(request.id, Empty)
        }
        is StorageRemoveRequest -> {
            ports.storage.remove(request.app, request.args.key)
            StorageRemoveResponse(request.id, Empty)
        }
        is SpeakerGetVolumeRequest -> SpeakerGetVolumeResponse(request.id, ports.speaker.getVolume())
        is SpeakerSetVolumeRequest -> {
            val volume = ports.speaker.setVolume(request.args)
            broadcast(SpeakerEvent(volume))
            SpeakerSetVolumeResponse(request.id, volume)
        }
        is SettingsGetRequest ->
            SettingsGetResponse(request.id, Setting(request.args.key, ports.storage.get(SETTINGS, request.args.key.json)))
        is PairingStatusRequest -> PairingStatusResponse(request.id, pairingStatus())
        is CalendarFeedRequest -> error("calendar.feed is answered apart, when its feed arrives")
        is PhotosListRequest, is PhotosGetRequest, is PhotosBeginRequest, is PhotosPutRequest,
        is PhotosFinishRequest, is PhotosSendRequest,
        -> error("photos are answered by the socket, whose uploads they are")
    }

    private inner class RemoteSession(val connection: Connection<ControlMessage>) : Session {
        private var paired = false
        private var closed = false

        /** The upload open on this socket, and the last one refused, whose other messages are ignored. */
        private var upload: OpenUpload? = null
        private var refused: String? = null

        override fun receive(message: JsonElement) {
            if (closed) return
            val m = message as? JsonObject
            val isHello = m?.get("kind").isText("hello")
            // After welcome the host sends the remote only the answers to its uploads and the photos the mirror
            // sends it: a second hello, whatever it holds, closes the socket.
            if (paired && isHello) return end()
            val decoded = try {
                ControlMessage.fromJson(message)
            } catch (violation: ContractViolation) {
                // A first hello the schema rejects is refused, and its socket closed (glass.schema.json, ControlDenied).
                if (m != null && isHello) refuse(controlRefusal(m))
                return
            }
            when (decoded) {
                is ControlHello -> {
                    if (!pairing.accepts(decoded.pairingToken)) return refuse(ControlDeniedReason.BAD_TOKEN)
                    paired = true
                    remotes.add(this)
                    connection.send(Welcome)
                    pairingChanged()
                }
                // Input before a welcome is refused, and the socket kept open.
                is ControlInputMessage ->
                    if (paired) {
                        broadcast(ControlEvent(decoded.input))
                    } else {
                        connection.send(ControlDenied(ControlDeniedReason.NOT_PAIRED))
                    }
                is ControlSetting ->
                    if (paired) {
                        write(decoded)
                    } else {
                        connection.send(ControlDenied(ControlDeniedReason.NOT_PAIRED))
                    }
                is ControlPhotoBegin, is ControlPhotoPut, is ControlPhotoFinish ->
                    if (paired) {
                        photo(decoded)
                    } else {
                        connection.send(ControlDenied(ControlDeniedReason.NOT_PAIRED))
                    }
                else -> Unit
            }
        }

        override fun close() {
            closed = true
            upload = null
            if (remotes.remove(this)) pairingChanged()
        }

        /** Takes a step of a photo upload from the phone; answers its end, or its first fault. */
        private fun photo(message: ControlMessage) {
            val id = when (message) {
                is ControlPhotoBegin -> message.start.upload
                is ControlPhotoPut -> message.put.upload
                is ControlPhotoFinish -> message.upload
                else -> return
            }
            try {
                if (message is ControlPhotoBegin) {
                    upload = beginUpload(upload, message.start)
                    return
                }
                val open = upload?.takeIf { it.start.upload == id }
                    ?: if (id != refused) throw notOpen(id) else return
                // A piece the upload cannot take, or an end it fails, drops the upload.
                upload = null
                if (message is ControlPhotoPut) {
                    putPiece(open, message.put)
                    upload = open
                    return
                }
                connection.send(ControlPhotoSaved(id, keep(open, PhotoSource.PHONE)))
            } catch (refusal: UploadRefusal) {
                refused = id
                connection.send(ControlPhotoRefused(id, refusal.reason, withinLimit(refusal.message ?: "")))
            }
        }

        /** Keeps a setting, or clears it on null, and tells the UIs whose manifest lists settings. */
        private fun write(setting: ControlSetting) {
            // A link the host would not fetch is ignored.
            val value = setting.value?.let { calendarFeedUrl(it) ?: return }
            if (value == null) {
                ports.storage.remove(SETTINGS, setting.key.json)
            } else {
                ports.storage.set(SETTINGS, setting.key.json, value)
            }
            broadcast(SettingsEvent(Setting(setting.key, value)))
        }

        private fun refuse(reason: ControlDeniedReason) {
            connection.send(ControlDenied(reason))
            end()
        }

        /** Acts on nothing this socket still delivers, and closes it, as the mock's session does. */
        private fun end() {
            closed = true
            upload = null
            if (remotes.remove(this)) pairingChanged()
            connection.close()
        }
    }
}

/**
 * The id an answer to a Capability API message the host cannot handle echoes: a request's id, if
 * the contract would accept it as one. Any other message gets no answer, whatever id it carries
 * (glass.schema.json, CapabilityMessage), as in the mock host and its transport.
 */
internal fun idToAnswer(message: JsonElement): String? {
    val request = message as? JsonObject ?: return null
    if (!request["kind"].isText("request")) return null
    val id = request["id"] ?: return null
    return try {
        RequestId.fromJson(id)
    } catch (violation: ContractViolation) {
        null
    }
}

/** What photos.get and photos.send say of an id the mirror has no photo for, as the mock does. */
private fun noPhoto(id: String) = "no photo $id is on the mirror"

/**
 * A failure's message, shortened to the contract's limit (ErrorMessage), in characters as JSON
 * Schema counts them: as the mock host's `withinLimit`, the first 1,023 and an ellipsis.
 */
internal fun withinLimit(message: String): String {
    val limit = ErrorMessage.MAX_LENGTH
    if (message.codePointCount(0, message.length) <= limit) return message
    return message.substring(0, message.offsetByCodePoints(0, limit - 1)) + "…"
}

/** Why a Capability API hello the schema rejects is refused: `version` only for this protocol at another version number. */
private fun capabilityRefusal(hello: JsonObject): CapabilityDeniedReason =
    if (hello["protocol"].isText("capability") && hello["version"].isOtherVersion()) {
        CapabilityDeniedReason.VERSION
    } else {
        CapabilityDeniedReason.INVALID
    }

/**
 * Why a Control protocol hello the schema rejects is refused, decided as the mock decides it:
 * `bad-token` only when the token is the hello's one fault, that is, when the same hello with a
 * well-formed stand-in token would pass (glass.schema.json, ControlDenied).
 */
private fun controlRefusal(hello: JsonObject): ControlDeniedReason = when {
    !hello["protocol"].isText("control") -> ControlDeniedReason.INVALID
    hello["version"].isOtherVersion() -> ControlDeniedReason.VERSION
    isControlHello(JsonObject(hello + ("pairingToken" to JsonPrimitive(STAND_IN_TOKEN)))) -> ControlDeniedReason.BAD_TOKEN
    else -> ControlDeniedReason.INVALID
}

/** A well-formed pairing token, the mock's stand-in for a hello's own when it asks what else is wrong. */
private const val STAND_IN_TOKEN = "x"

private fun isControlHello(message: JsonObject): Boolean = try {
    ControlHello.fromJson(message)
    true
} catch (violation: ContractViolation) {
    false
}

private fun JsonElement?.isText(value: String): Boolean =
    this is JsonPrimitive && isString && content == value

/** This value as JavaScript holds a number `JSON.parse` read, a double; null when it is not a number. */
private fun JsonElement?.jsonNumber(): Double? =
    if (this is JsonPrimitive && this !is JsonNull && !isString) content.toDoubleOrNull() else null

/** Whether a hello's version is a number other than 1 (the mock host's `otherVersion`). */
private fun JsonElement?.isOtherVersion(): Boolean = jsonNumber().let { it != null && it != 1.0 }
