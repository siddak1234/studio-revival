package studio.glasshost

import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import studio.glasshost.contract.CameraEvent
import studio.glasshost.contract.CameraRequestRequest
import studio.glasshost.contract.CameraRequestResponse
import studio.glasshost.contract.CameraStatusRequest
import studio.glasshost.contract.CameraStatusResponse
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
import studio.glasshost.contract.DisplayInfoRequest
import studio.glasshost.contract.DisplayInfoResponse
import studio.glasshost.contract.DisplayKeepAwakeRequest
import studio.glasshost.contract.DisplayKeepAwakeResponse
import studio.glasshost.contract.Empty
import studio.glasshost.contract.MicEvent
import studio.glasshost.contract.MicRequestRequest
import studio.glasshost.contract.MicRequestResponse
import studio.glasshost.contract.MicStatusRequest
import studio.glasshost.contract.MicStatusResponse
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

    /** A web UI connected at /ui. */
    fun connectUi(connection: Connection<CapabilityMessage>): Session = UiSession(connection)

    /** A phone remote connected at /remote. */
    fun connectRemote(connection: Connection<ControlMessage>): Session = RemoteSession(connection)

    private fun broadcast(event: CapabilityEvent) {
        for ((ui, allowed) in uis.entries.toList()) {
            if (event.topic == "control" || event.topic in allowed) ui.connection.send(event)
        }
    }

    private inner class UiSession(val connection: Connection<CapabilityMessage>) : Session {
        private var app: String? = null
        private var allowed: Set<String> = emptySet()
        private var closed = false

        override fun receive(message: JsonElement) {
            // A hello read after the close would register a socket that is gone for events.
            if (closed) return
            val decoded = try {
                CapabilityMessage.fromJson(message)
            } catch (violation: ContractViolation) {
                // A message the schema rejects is answered only if it carries an id an answer can echo.
                val id = ((message as? JsonObject)?.get("id") as? JsonPrimitive)?.takeIf { it.isString }?.content
                if (id != null && id.length in 1..64) {
                    fail(id, CapabilityFailureErrorCode.INVALID, violation.message ?: "invalid")
                }
                return
            }
            when (decoded) {
                is CapabilityHello -> hello(decoded)
                is CapabilityRequest -> request(decoded)
                else -> Unit
            }
        }

        override fun close() {
            closed = true
            uis.remove(this)
        }

        private fun hello(hello: CapabilityHello) {
            if (app != null) {
                // One socket speaks for one app (glass.schema.json, CapabilityHello).
                uis.remove(this)
                connection.close()
                return
            }
            app = hello.app
            allowed = manifests.all().firstOrNull { it.id == hello.app }?.capabilities ?: emptySet()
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
            val response = try {
                handle(request)
            } catch (e: Exception) {
                // A port failed, or answered with a value the contract does not allow.
                return fail(
                    request.id,
                    CapabilityFailureErrorCode.INTERNAL,
                    "glass-host could not answer ${request.capability}.${request.op}",
                )
            }
            connection.send(response)
        }

        private fun fail(id: String, code: CapabilityFailureErrorCode, message: String) {
            connection.send(CapabilityFailure(id, CapabilityFailureError(code, message)))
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
    }

    private inner class RemoteSession(private val connection: Connection<ControlMessage>) : Session {
        private var paired = false
        private var closed = false

        override fun receive(message: JsonElement) {
            if (closed) return
            val decoded = try {
                ControlMessage.fromJson(message)
            } catch (violation: ContractViolation) {
                // A hello the schema rejects is taken to speak another version of the protocol.
                val m = message as? JsonObject
                if (m != null && m["kind"].isText("hello") && m["protocol"].isText("control")) {
                    connection.send(ControlDenied(ControlDeniedReason.VERSION))
                }
                return
            }
            when (decoded) {
                is ControlHello -> {
                    paired = pairing.accepts(decoded.pairingToken)
                    connection.send(if (paired) Welcome else ControlDenied(ControlDeniedReason.BAD_TOKEN))
                }
                is ControlInputMessage ->
                    if (paired) {
                        broadcast(ControlEvent(decoded.input))
                    } else {
                        connection.send(ControlDenied(ControlDeniedReason.NOT_PAIRED))
                    }
                else -> Unit
            }
        }

        override fun close() {
            closed = true
        }
    }
}

private fun JsonElement?.isText(value: String): Boolean =
    this is JsonPrimitive && isString && content == value
