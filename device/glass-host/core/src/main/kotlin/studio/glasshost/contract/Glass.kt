// Generated from packages/bridge/contracts/glass.schema.json by `pnpm --filter @studio/bridge gen:kotlin`.
// Do not edit by hand: packages/bridge's tests fail when this file is out of date.
package studio.glasshost.contract

import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/**
 * A message, or a value in one, that glass.schema.json does not allow. [path] is a JSON Pointer to
 * the value, empty for the whole message.
 */
class ContractViolation(val path: String, val reason: String) :
    IllegalArgumentException((if (path.isEmpty()) "the message" else path) + " " + reason)

private val APP_ID_PATTERN = Regex("^[a-z][a-z0-9-]*\$")
private val STORAGE_KEY_PATTERN = Regex("^[A-Za-z0-9._-]{1,128}\$")

object AppId {
    /** The most characters a value may have, counted as JSON Schema counts them. */
    const val MAX_LENGTH = 64

    fun fromJson(element: JsonElement, at: String = ""): String =
        checkString(element.string(at), at, maxLength = 64, pattern = APP_ID_PATTERN)
}

object RequestId {
    /** The most characters a value may have, counted as JSON Schema counts them. */
    const val MAX_LENGTH = 64

    fun fromJson(element: JsonElement, at: String = ""): String =
        checkString(element.string(at), at, minLength = 1, maxLength = 64)
}

object PairingToken {
    /** The most characters a value may have, counted as JSON Schema counts them. */
    const val MAX_LENGTH = 256

    fun fromJson(element: JsonElement, at: String = ""): String =
        checkString(element.string(at), at, minLength = 1, maxLength = 256)
}

/** Human-readable, for logs; a host shortens a longer one. */
object ErrorMessage {
    /** The most characters a value may have, counted as JSON Schema counts them. */
    const val MAX_LENGTH = 1024

    fun fromJson(element: JsonElement, at: String = ""): String =
        checkString(element.string(at), at, maxLength = 1024)
}

object Level {
    fun fromJson(element: JsonElement, at: String = ""): Double =
        checkNumber(element.number(at), at, minimum = 0.0, maximum = 1.0)
}

data object Welcome : CapabilityMessage, ControlMessage {
    override val kind: String get() = "welcome"
    val version: Int get() = 1

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "welcome")
        put("version", 1)
    }

    fun fromJson(element: JsonElement, at: String = ""): Welcome {
        val o = element.objectAt(at)
        o.onlyKeys(at, "kind", "version")
        o.constant(at, "kind", JsonPrimitive("welcome"))
        o.constant(at, "version", JsonPrimitive(1))
        return Welcome
    }
}

data class PermissionStatus(
    val available: Boolean,
    val permission: PermissionStatusPermission,
) {
    fun toJson(): JsonObject = buildJsonObject {
        put("available", available)
        put("permission", permission.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): PermissionStatus {
            val o = element.objectAt(at)
            o.onlyKeys(at, "available", "permission")
            return PermissionStatus(
                available = o.field(at, "available").boolean("$at/available"),
                permission = PermissionStatusPermission.fromJson(o.field(at, "permission"), "$at/permission"),
            )
        }
    }
}

enum class PermissionStatusPermission(val json: String) {
    GRANTED("granted"),
    DENIED("denied"),
    PROMPT("prompt"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): PermissionStatusPermission {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

data class DisplayInfo(
    val width: Int,
    val height: Int,
    /** The panel's density in dots per inch, as Android reports it for the display; null until it is read off the unit (Phase 1). */
    val density: Double?,
    val orientation: DisplayInfoOrientation,
) {
    init {
        checkInteger(width, "/width", minimum = 1)
        checkInteger(height, "/height", minimum = 1)
        if (density != null) checkNumber(density, "/density", exclusiveMinimum = 0.0)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("width", width)
        put("height", height)
        put("density", density)
        put("orientation", orientation.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayInfo {
            val o = element.objectAt(at)
            o.onlyKeys(at, "width", "height", "density", "orientation")
            return DisplayInfo(
                width = checkInteger(o.field(at, "width").integer("$at/width"), "$at/width", minimum = 1),
                height = checkInteger(o.field(at, "height").integer("$at/height"), "$at/height", minimum = 1),
                density = o.field(at, "density").numberOrNull("$at/density")?.let { checkNumber(it, "$at/density", exclusiveMinimum = 0.0) },
                orientation = DisplayInfoOrientation.fromJson(o.field(at, "orientation"), "$at/orientation"),
            )
        }
    }
}

enum class DisplayInfoOrientation(val json: String) {
    PORTRAIT("portrait"),
    LANDSCAPE("landscape"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayInfoOrientation {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

data class KeepAwake(
    val on: Boolean,
) {
    fun toJson(): JsonObject = buildJsonObject {
        put("on", on)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): KeepAwake {
            val o = element.objectAt(at)
            o.onlyKeys(at, "on")
            return KeepAwake(
                on = o.field(at, "on").boolean("$at/on"),
            )
        }
    }
}

data class StorageValue(
    val value: String?,
) {
    init {
        if (value != null) checkString(value, "/value", maxLength = 65536)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("value", value)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageValue {
            val o = element.objectAt(at)
            o.onlyKeys(at, "value")
            return StorageValue(
                value = o.field(at, "value").stringOrNull("$at/value")?.let { checkString(it, "$at/value", maxLength = 65536) },
            )
        }
    }
}

data class Volume(
    val level: Double,
) {
    init {
        checkNumber(level, "/level", minimum = 0.0, maximum = 1.0)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("level", level)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): Volume {
            val o = element.objectAt(at)
            o.onlyKeys(at, "level")
            return Volume(
                level = checkNumber(o.field(at, "level").number("$at/level"), "$at/level", minimum = 0.0, maximum = 1.0),
            )
        }
    }
}

data object Empty {
    fun toJson(): JsonObject = buildJsonObject {
    }

    fun fromJson(element: JsonElement, at: String = ""): Empty {
        val o = element.objectAt(at)
        o.onlyKeys(at)
        return Empty
    }
}

object StorageKey {
    fun fromJson(element: JsonElement, at: String = ""): String =
        checkString(element.string(at), at, pattern = STORAGE_KEY_PATTERN)
}

/** The host's settings, which only a paired phone remote writes (ControlSetting): calendarLink is the private address of the owner's calendar feed (owner's decisions, 2026-12-08). */
enum class SettingKey(val json: String) {
    CALENDAR_LINK("calendarLink"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SettingKey {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

data class Setting(
    val key: SettingKey,
    /** null when the setting is not set. */
    val value: String?,
) {
    init {
        if (value != null) checkString(value, "/value", maxLength = 300)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("key", key.json)
        put("value", value)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): Setting {
            val o = element.objectAt(at)
            o.onlyKeys(at, "key", "value")
            return Setting(
                key = SettingKey.fromJson(o.field(at, "key"), "$at/key"),
                value = o.field(at, "value").stringOrNull("$at/value")?.let { checkString(it, "$at/value", maxLength = 300) },
            )
        }
    }
}

data class CalendarFeed(
    /** The calendar feed (iCalendar, RFC 5545) at the owner's calendar link, fetched by the host, since the feed's server lets no page read it. The host refuses a feed longer than this. */
    val text: String,
) {
    init {
        checkString(text, "/text", maxLength = 4194304)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("text", text)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CalendarFeed {
            val o = element.objectAt(at)
            o.onlyKeys(at, "text")
            return CalendarFeed(
                text = checkString(o.field(at, "text").string("$at/text"), "$at/text", maxLength = 4194304),
            )
        }
    }
}

/** The first message on a socket. It names the one app that socket speaks for; the page says which app it is, and with one web bundle (decision 14) the host cannot check that claim. The host answers welcome, or CapabilityDenied when it cannot accept the hello, and closes a socket that says hello again, whatever that hello holds. */
data class CapabilityHello(
    val app: String,
) : CapabilityMessage {
    override val kind: String get() = "hello"
    val protocol: String get() = "capability"
    val version: Int get() = 1

    init {
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "hello")
        put("protocol", "capability")
        put("version", 1)
        put("app", app)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityHello {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "protocol", "version", "app")
            o.constant(at, "kind", JsonPrimitive("hello"))
            o.constant(at, "protocol", JsonPrimitive("capability"))
            o.constant(at, "version", JsonPrimitive(1))
            return CapabilityHello(
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

/** The host's answer to a first hello it cannot accept; the host then closes the socket. version: the hello is for this protocol but names another version number. invalid: any other hello that does not match CapabilityHello, for example another protocol, no version, or a malformed app id. A second hello, whatever it holds, gets no answer: the host closes the socket. */
data class CapabilityDenied(
    val reason: CapabilityDeniedReason,
) : CapabilityMessage {
    override val kind: String get() = "denied"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "denied")
        put("reason", reason.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityDenied {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "reason")
            o.constant(at, "kind", JsonPrimitive("denied"))
            return CapabilityDenied(
                reason = CapabilityDeniedReason.fromJson(o.field(at, "reason"), "$at/reason"),
            )
        }
    }
}

enum class CapabilityDeniedReason(val json: String) {
    VERSION("version"),
    INVALID("invalid"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityDeniedReason {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

/** One variant per capability operation. Camera and mic frames never cross this bridge: the engine captures them itself, and this API carries permission and state only (FUP1-03). */
sealed interface CapabilityRequest : CapabilityMessage {
    val id: String
    val app: String
    val capability: String
    val op: String

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityRequest {
            val o = element.objectAt(at)
            return when (listOf(o["capability"], o["op"])) {
                listOf(JsonPrimitive("camera"), JsonPrimitive("status")) -> CameraStatusRequest.fromJson(o, at)
                listOf(JsonPrimitive("camera"), JsonPrimitive("request")) -> CameraRequestRequest.fromJson(o, at)
                listOf(JsonPrimitive("mic"), JsonPrimitive("status")) -> MicStatusRequest.fromJson(o, at)
                listOf(JsonPrimitive("mic"), JsonPrimitive("request")) -> MicRequestRequest.fromJson(o, at)
                listOf(JsonPrimitive("display"), JsonPrimitive("info")) -> DisplayInfoRequest.fromJson(o, at)
                listOf(JsonPrimitive("display"), JsonPrimitive("keepAwake")) -> DisplayKeepAwakeRequest.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("get")) -> StorageGetRequest.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("set")) -> StorageSetRequest.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("remove")) -> StorageRemoveRequest.fromJson(o, at)
                listOf(JsonPrimitive("speaker"), JsonPrimitive("getVolume")) -> SpeakerGetVolumeRequest.fromJson(o, at)
                listOf(JsonPrimitive("speaker"), JsonPrimitive("setVolume")) -> SpeakerSetVolumeRequest.fromJson(o, at)
                listOf(JsonPrimitive("settings"), JsonPrimitive("get")) -> SettingsGetRequest.fromJson(o, at)
                listOf(JsonPrimitive("calendar"), JsonPrimitive("feed")) -> CalendarFeedRequest.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

data class CameraStatusRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "camera"
    override val op: String get() = "status"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "camera")
        put("op", "status")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CameraStatusRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("camera"))
            o.constant(at, "op", JsonPrimitive("status"))
            return CameraStatusRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class CameraRequestRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "camera"
    override val op: String get() = "request"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "camera")
        put("op", "request")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CameraRequestRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("camera"))
            o.constant(at, "op", JsonPrimitive("request"))
            return CameraRequestRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class MicStatusRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "mic"
    override val op: String get() = "status"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "mic")
        put("op", "status")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): MicStatusRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("mic"))
            o.constant(at, "op", JsonPrimitive("status"))
            return MicStatusRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class MicRequestRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "mic"
    override val op: String get() = "request"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "mic")
        put("op", "request")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): MicRequestRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("mic"))
            o.constant(at, "op", JsonPrimitive("request"))
            return MicRequestRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class DisplayInfoRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "display"
    override val op: String get() = "info"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "display")
        put("op", "info")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayInfoRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("display"))
            o.constant(at, "op", JsonPrimitive("info"))
            return DisplayInfoRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class DisplayKeepAwakeRequest(
    override val id: String,
    override val app: String,
    val args: KeepAwake,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "display"
    override val op: String get() = "keepAwake"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "display")
        put("op", "keepAwake")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayKeepAwakeRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("display"))
            o.constant(at, "op", JsonPrimitive("keepAwake"))
            return DisplayKeepAwakeRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = KeepAwake.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class StorageGetRequest(
    override val id: String,
    override val app: String,
    val args: StorageGetRequestArgs,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "storage"
    override val op: String get() = "get"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "storage")
        put("op", "get")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageGetRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("get"))
            return StorageGetRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = StorageGetRequestArgs.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class StorageGetRequestArgs(
    val key: String,
) {
    init {
        checkString(key, "/key", pattern = STORAGE_KEY_PATTERN)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("key", key)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageGetRequestArgs {
            val o = element.objectAt(at)
            o.onlyKeys(at, "key")
            return StorageGetRequestArgs(
                key = checkString(o.field(at, "key").string("$at/key"), "$at/key", pattern = STORAGE_KEY_PATTERN),
            )
        }
    }
}

data class StorageSetRequest(
    override val id: String,
    override val app: String,
    val args: StorageSetRequestArgs,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "storage"
    override val op: String get() = "set"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "storage")
        put("op", "set")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageSetRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("set"))
            return StorageSetRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = StorageSetRequestArgs.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class StorageSetRequestArgs(
    val key: String,
    val value: String,
) {
    init {
        checkString(key, "/key", pattern = STORAGE_KEY_PATTERN)
        checkString(value, "/value", maxLength = 65536)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("key", key)
        put("value", value)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageSetRequestArgs {
            val o = element.objectAt(at)
            o.onlyKeys(at, "key", "value")
            return StorageSetRequestArgs(
                key = checkString(o.field(at, "key").string("$at/key"), "$at/key", pattern = STORAGE_KEY_PATTERN),
                value = checkString(o.field(at, "value").string("$at/value"), "$at/value", maxLength = 65536),
            )
        }
    }
}

data class StorageRemoveRequest(
    override val id: String,
    override val app: String,
    val args: StorageRemoveRequestArgs,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "storage"
    override val op: String get() = "remove"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "storage")
        put("op", "remove")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageRemoveRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("remove"))
            return StorageRemoveRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = StorageRemoveRequestArgs.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class StorageRemoveRequestArgs(
    val key: String,
) {
    init {
        checkString(key, "/key", pattern = STORAGE_KEY_PATTERN)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("key", key)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageRemoveRequestArgs {
            val o = element.objectAt(at)
            o.onlyKeys(at, "key")
            return StorageRemoveRequestArgs(
                key = checkString(o.field(at, "key").string("$at/key"), "$at/key", pattern = STORAGE_KEY_PATTERN),
            )
        }
    }
}

data class SpeakerGetVolumeRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "speaker"
    override val op: String get() = "getVolume"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "speaker")
        put("op", "getVolume")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SpeakerGetVolumeRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("speaker"))
            o.constant(at, "op", JsonPrimitive("getVolume"))
            return SpeakerGetVolumeRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

data class SpeakerSetVolumeRequest(
    override val id: String,
    override val app: String,
    val args: Volume,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "speaker"
    override val op: String get() = "setVolume"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "speaker")
        put("op", "setVolume")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SpeakerSetVolumeRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("speaker"))
            o.constant(at, "op", JsonPrimitive("setVolume"))
            return SpeakerSetVolumeRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = Volume.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class SettingsGetRequest(
    override val id: String,
    override val app: String,
    val args: SettingsGetRequestArgs,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "settings"
    override val op: String get() = "get"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "settings")
        put("op", "get")
        put("args", args.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SettingsGetRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op", "args")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("settings"))
            o.constant(at, "op", JsonPrimitive("get"))
            return SettingsGetRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
                args = SettingsGetRequestArgs.fromJson(o.field(at, "args"), "$at/args"),
            )
        }
    }
}

data class SettingsGetRequestArgs(
    val key: SettingKey,
) {
    fun toJson(): JsonObject = buildJsonObject {
        put("key", key.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SettingsGetRequestArgs {
            val o = element.objectAt(at)
            o.onlyKeys(at, "key")
            return SettingsGetRequestArgs(
                key = SettingKey.fromJson(o.field(at, "key"), "$at/key"),
            )
        }
    }
}

data class CalendarFeedRequest(
    override val id: String,
    override val app: String,
) : CapabilityRequest {
    override val kind: String get() = "request"
    override val capability: String get() = "calendar"
    override val op: String get() = "feed"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
        checkString(app, "/app", maxLength = 64, pattern = APP_ID_PATTERN)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "request")
        put("id", id)
        put("app", app)
        put("capability", "calendar")
        put("op", "feed")
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CalendarFeedRequest {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "app", "capability", "op")
            o.constant(at, "kind", JsonPrimitive("request"))
            o.constant(at, "capability", JsonPrimitive("calendar"))
            o.constant(at, "op", JsonPrimitive("feed"))
            return CalendarFeedRequest(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                app = checkString(o.field(at, "app").string("$at/app"), "$at/app", maxLength = 64, pattern = APP_ID_PATTERN),
            )
        }
    }
}

sealed interface CapabilityResponse : CapabilityMessage {
    val id: String
    val ok: Boolean

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityResponse {
            val o = element.objectAt(at)
            return when (o["ok"]) {
                JsonPrimitive(true) -> CapabilitySuccess.fromJson(o, at)
                JsonPrimitive(false) -> CapabilityFailure.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

/** A successful answer echoes the capability and op it answers, so each result's shape is checked against its operation. */
sealed interface CapabilitySuccess : CapabilityResponse {
    val capability: String
    val op: String

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilitySuccess {
            val o = element.objectAt(at)
            return when (listOf(o["capability"], o["op"])) {
                listOf(JsonPrimitive("camera"), JsonPrimitive("status")) -> CameraStatusResponse.fromJson(o, at)
                listOf(JsonPrimitive("camera"), JsonPrimitive("request")) -> CameraRequestResponse.fromJson(o, at)
                listOf(JsonPrimitive("mic"), JsonPrimitive("status")) -> MicStatusResponse.fromJson(o, at)
                listOf(JsonPrimitive("mic"), JsonPrimitive("request")) -> MicRequestResponse.fromJson(o, at)
                listOf(JsonPrimitive("display"), JsonPrimitive("info")) -> DisplayInfoResponse.fromJson(o, at)
                listOf(JsonPrimitive("display"), JsonPrimitive("keepAwake")) -> DisplayKeepAwakeResponse.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("get")) -> StorageGetResponse.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("set")) -> StorageSetResponse.fromJson(o, at)
                listOf(JsonPrimitive("storage"), JsonPrimitive("remove")) -> StorageRemoveResponse.fromJson(o, at)
                listOf(JsonPrimitive("speaker"), JsonPrimitive("getVolume")) -> SpeakerGetVolumeResponse.fromJson(o, at)
                listOf(JsonPrimitive("speaker"), JsonPrimitive("setVolume")) -> SpeakerSetVolumeResponse.fromJson(o, at)
                listOf(JsonPrimitive("settings"), JsonPrimitive("get")) -> SettingsGetResponse.fromJson(o, at)
                listOf(JsonPrimitive("calendar"), JsonPrimitive("feed")) -> CalendarFeedResponse.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

data class CameraStatusResponse(
    override val id: String,
    val result: PermissionStatus,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "camera"
    override val op: String get() = "status"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "camera")
        put("op", "status")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CameraStatusResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("camera"))
            o.constant(at, "op", JsonPrimitive("status"))
            return CameraStatusResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = PermissionStatus.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class CameraRequestResponse(
    override val id: String,
    val result: PermissionStatus,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "camera"
    override val op: String get() = "request"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "camera")
        put("op", "request")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CameraRequestResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("camera"))
            o.constant(at, "op", JsonPrimitive("request"))
            return CameraRequestResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = PermissionStatus.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class MicStatusResponse(
    override val id: String,
    val result: PermissionStatus,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "mic"
    override val op: String get() = "status"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "mic")
        put("op", "status")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): MicStatusResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("mic"))
            o.constant(at, "op", JsonPrimitive("status"))
            return MicStatusResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = PermissionStatus.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class MicRequestResponse(
    override val id: String,
    val result: PermissionStatus,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "mic"
    override val op: String get() = "request"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "mic")
        put("op", "request")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): MicRequestResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("mic"))
            o.constant(at, "op", JsonPrimitive("request"))
            return MicRequestResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = PermissionStatus.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class DisplayInfoResponse(
    override val id: String,
    val result: DisplayInfo,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "display"
    override val op: String get() = "info"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "display")
        put("op", "info")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayInfoResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("display"))
            o.constant(at, "op", JsonPrimitive("info"))
            return DisplayInfoResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = DisplayInfo.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class DisplayKeepAwakeResponse(
    override val id: String,
    val result: KeepAwake,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "display"
    override val op: String get() = "keepAwake"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "display")
        put("op", "keepAwake")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayKeepAwakeResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("display"))
            o.constant(at, "op", JsonPrimitive("keepAwake"))
            return DisplayKeepAwakeResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = KeepAwake.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class StorageGetResponse(
    override val id: String,
    val result: StorageValue,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "storage"
    override val op: String get() = "get"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "storage")
        put("op", "get")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageGetResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("get"))
            return StorageGetResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = StorageValue.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class StorageSetResponse(
    override val id: String,
    val result: Empty,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "storage"
    override val op: String get() = "set"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "storage")
        put("op", "set")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageSetResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("set"))
            return StorageSetResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = Empty.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class StorageRemoveResponse(
    override val id: String,
    val result: Empty,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "storage"
    override val op: String get() = "remove"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "storage")
        put("op", "remove")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): StorageRemoveResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("storage"))
            o.constant(at, "op", JsonPrimitive("remove"))
            return StorageRemoveResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = Empty.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class SpeakerGetVolumeResponse(
    override val id: String,
    val result: Volume,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "speaker"
    override val op: String get() = "getVolume"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "speaker")
        put("op", "getVolume")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SpeakerGetVolumeResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("speaker"))
            o.constant(at, "op", JsonPrimitive("getVolume"))
            return SpeakerGetVolumeResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = Volume.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class SpeakerSetVolumeResponse(
    override val id: String,
    val result: Volume,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "speaker"
    override val op: String get() = "setVolume"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "speaker")
        put("op", "setVolume")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SpeakerSetVolumeResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("speaker"))
            o.constant(at, "op", JsonPrimitive("setVolume"))
            return SpeakerSetVolumeResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = Volume.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class SettingsGetResponse(
    override val id: String,
    val result: Setting,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "settings"
    override val op: String get() = "get"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "settings")
        put("op", "get")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SettingsGetResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("settings"))
            o.constant(at, "op", JsonPrimitive("get"))
            return SettingsGetResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = Setting.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class CalendarFeedResponse(
    override val id: String,
    val result: CalendarFeed,
) : CapabilitySuccess {
    override val kind: String get() = "response"
    override val ok: Boolean get() = true
    override val capability: String get() = "calendar"
    override val op: String get() = "feed"

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", true)
        put("capability", "calendar")
        put("op", "feed")
        put("result", result.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CalendarFeedResponse {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "capability", "op", "result")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(true))
            o.constant(at, "capability", JsonPrimitive("calendar"))
            o.constant(at, "op", JsonPrimitive("feed"))
            return CalendarFeedResponse(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                result = CalendarFeed.fromJson(o.field(at, "result"), "$at/result"),
            )
        }
    }
}

data class CapabilityFailure(
    override val id: String,
    val error: CapabilityFailureError,
) : CapabilityResponse {
    override val kind: String get() = "response"
    override val ok: Boolean get() = false

    init {
        checkString(id, "/id", minLength = 1, maxLength = 64)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "response")
        put("id", id)
        put("ok", false)
        put("error", error.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityFailure {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "id", "ok", "error")
            o.constant(at, "kind", JsonPrimitive("response"))
            o.constant(at, "ok", JsonPrimitive(false))
            return CapabilityFailure(
                id = checkString(o.field(at, "id").string("$at/id"), "$at/id", minLength = 1, maxLength = 64),
                error = CapabilityFailureError.fromJson(o.field(at, "error"), "$at/error"),
            )
        }
    }
}

data class CapabilityFailureError(
    val code: CapabilityFailureErrorCode,
    /** Human-readable, for logs; a host shortens a longer one. */
    val message: String,
) {
    init {
        checkString(message, "/message", maxLength = 1024)
    }

    fun toJson(): JsonObject = buildJsonObject {
        put("code", code.json)
        put("message", message)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityFailureError {
            val o = element.objectAt(at)
            o.onlyKeys(at, "code", "message")
            return CapabilityFailureError(
                code = CapabilityFailureErrorCode.fromJson(o.field(at, "code"), "$at/code"),
                message = checkString(o.field(at, "message").string("$at/message"), "$at/message", maxLength = 1024),
            )
        }
    }
}

/** denied: the socket has not said hello, the request names another app than its hello, or that app's manifest does not list the capability (the Capability API gates every access, plan p. 11). unsupported: this host or unit cannot perform the operation. invalid: the request does not match this schema. unavailable: the capability cannot be used now; the client also raises it for a call the connection's end cut off. internal: the host failed while handling the request; the client also raises it for an answer that does not match its request. */
enum class CapabilityFailureErrorCode(val json: String) {
    DENIED("denied"),
    UNSUPPORTED("unsupported"),
    INVALID("invalid"),
    UNAVAILABLE("unavailable"),
    INTERNAL("internal"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityFailureErrorCode {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

/** Host to UI. An event about a capability goes only to sockets whose app's manifest lists that capability; control events go to every UI socket. */
sealed interface CapabilityEvent : CapabilityMessage {
    val topic: String

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityEvent {
            val o = element.objectAt(at)
            return when (o["topic"]) {
                JsonPrimitive("control") -> ControlEvent.fromJson(o, at)
                JsonPrimitive("camera") -> CameraEvent.fromJson(o, at)
                JsonPrimitive("mic") -> MicEvent.fromJson(o, at)
                JsonPrimitive("display") -> DisplayEvent.fromJson(o, at)
                JsonPrimitive("speaker") -> SpeakerEvent.fromJson(o, at)
                JsonPrimitive("settings") -> SettingsEvent.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

/** A paired phone remote's input, relayed by the host to the UI. */
data class ControlEvent(
    val data: Input,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "control"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "control")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("control"))
            return ControlEvent(
                data = Input.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

data class CameraEvent(
    val data: PermissionStatus,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "camera"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "camera")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CameraEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("camera"))
            return CameraEvent(
                data = PermissionStatus.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

data class MicEvent(
    val data: PermissionStatus,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "mic"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "mic")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): MicEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("mic"))
            return MicEvent(
                data = PermissionStatus.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

data class DisplayEvent(
    val data: DisplayInfo,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "display"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "display")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): DisplayEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("display"))
            return DisplayEvent(
                data = DisplayInfo.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

data class SpeakerEvent(
    val data: Volume,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "speaker"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "speaker")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SpeakerEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("speaker"))
            return SpeakerEvent(
                data = Volume.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

/** A setting the phone remote has just written. */
data class SettingsEvent(
    val data: Setting,
) : CapabilityEvent {
    override val kind: String get() = "event"
    override val topic: String get() = "settings"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "event")
        put("topic", "settings")
        put("data", data.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): SettingsEvent {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "topic", "data")
            o.constant(at, "kind", JsonPrimitive("event"))
            o.constant(at, "topic", JsonPrimitive("settings"))
            return SettingsEvent(
                data = Setting.fromJson(o.field(at, "data"), "$at/data"),
            )
        }
    }
}

/** Every message on the UI <-> host socket. The host ignores a message that matches none of these, except a first hello, which it answers with CapabilityDenied; a second hello, which closes the socket; and a request with a usable id, which it answers with the failure invalid. */
sealed interface CapabilityMessage {
    val kind: String

    fun toJson(): JsonObject

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): CapabilityMessage {
            val o = element.objectAt(at)
            return when (o["kind"]) {
                JsonPrimitive("hello") -> CapabilityHello.fromJson(o, at)
                JsonPrimitive("welcome") -> Welcome.fromJson(o, at)
                JsonPrimitive("denied") -> CapabilityDenied.fromJson(o, at)
                JsonPrimitive("request") -> CapabilityRequest.fromJson(o, at)
                JsonPrimitive("response") -> CapabilityResponse.fromJson(o, at)
                JsonPrimitive("event") -> CapabilityEvent.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

/** What the phone remote board can send (plan p. 13): the touch surface ('Swipe to move · tap to select' on the board), Back, Home, Play/pause, Voice, Open Closet and volume. */
sealed interface Input {
    fun toJson(): JsonObject

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): Input {
            val o = element.objectAt(at)
            return when (o["action"]) {
                JsonPrimitive("up"), JsonPrimitive("down"), JsonPrimitive("left"), JsonPrimitive("right"), JsonPrimitive("select"), JsonPrimitive("back"), JsonPrimitive("home"), JsonPrimitive("playPause"), JsonPrimitive("voice"), JsonPrimitive("volumeUp"), JsonPrimitive("volumeDown") -> KeyInput.fromJson(o, at)
                JsonPrimitive("openApp") -> OpenAppInput.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

data class KeyInput(
    val action: KeyInputAction,
) : Input {
    override fun toJson(): JsonObject = buildJsonObject {
        put("action", action.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): KeyInput {
            val o = element.objectAt(at)
            o.onlyKeys(at, "action")
            return KeyInput(
                action = KeyInputAction.fromJson(o.field(at, "action"), "$at/action"),
            )
        }
    }
}

enum class KeyInputAction(val json: String) {
    UP("up"),
    DOWN("down"),
    LEFT("left"),
    RIGHT("right"),
    SELECT("select"),
    BACK("back"),
    HOME("home"),
    PLAY_PAUSE("playPause"),
    VOICE("voice"),
    VOLUME_UP("volumeUp"),
    VOLUME_DOWN("volumeDown"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): KeyInputAction {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

/** The remote board's one app button, Open Closet. The board names no other app, so no other id is allowed. */
data object OpenAppInput : Input {
    val action: String get() = "openApp"
    val app: String get() = "closet"

    override fun toJson(): JsonObject = buildJsonObject {
        put("action", "openApp")
        put("app", "closet")
    }

    fun fromJson(element: JsonElement, at: String = ""): OpenAppInput {
        val o = element.objectAt(at)
        o.onlyKeys(at, "action", "app")
        o.constant(at, "action", JsonPrimitive("openApp"))
        o.constant(at, "app", JsonPrimitive("closet"))
        return OpenAppInput
    }
}

/** First message from a remote. Pairing by scanning a QR code on the mirror is the plan's (p. 18); that the QR carries this token is this build's design (Phase 0 choice), and its format is set in Phase 3. The host answers welcome or ControlDenied, and closes a socket that says hello again, whatever that hello holds. */
data class ControlHello(
    val pairingToken: String,
) : ControlMessage {
    override val kind: String get() = "hello"
    val protocol: String get() = "control"
    val version: Int get() = 1

    init {
        checkString(pairingToken, "/pairingToken", minLength = 1, maxLength = 256)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "hello")
        put("protocol", "control")
        put("version", 1)
        put("pairingToken", pairingToken)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlHello {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "protocol", "version", "pairingToken")
            o.constant(at, "kind", JsonPrimitive("hello"))
            o.constant(at, "protocol", JsonPrimitive("control"))
            o.constant(at, "version", JsonPrimitive(1))
            return ControlHello(
                pairingToken = checkString(o.field(at, "pairingToken").string("$at/pairingToken"), "$at/pairingToken", minLength = 1, maxLength = 256),
            )
        }
    }
}

data class ControlInputMessage(
    val input: Input,
) : ControlMessage {
    override val kind: String get() = "input"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "input")
        put("input", input.toJson())
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlInputMessage {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "input")
            o.constant(at, "kind", JsonPrimitive("input"))
            return ControlInputMessage(
                input = Input.fromJson(o.field(at, "input"), "$at/input"),
            )
        }
    }
}

/** Remote to host, once paired: writes one of the host's settings, or clears it with null. The host keeps it on the device and tells the UIs whose manifest lists settings (SettingsEvent). A calendarLink is an http, https or webcal address in printable ASCII, as Google's and iCloud's are (calendarFeedUrl in packages/bridge and glass-host); the host reads webcal as https and ignores anything else. */
data class ControlSetting(
    val key: SettingKey,
    val value: String?,
) : ControlMessage {
    override val kind: String get() = "setting"

    init {
        if (value != null) checkString(value, "/value", minLength = 1, maxLength = 300)
    }

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "setting")
        put("key", key.json)
        put("value", value)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlSetting {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "key", "value")
            o.constant(at, "kind", JsonPrimitive("setting"))
            return ControlSetting(
                key = SettingKey.fromJson(o.field(at, "key"), "$at/key"),
                value = o.field(at, "value").stringOrNull("$at/value")?.let { checkString(it, "$at/value", minLength = 1, maxLength = 300) },
            )
        }
    }
}

/** The host's refusal. To a first hello, after which the host closes the socket: version, the hello is for this protocol but names another version number; bad-token, the hello's only fault is its pairing token, which is missing, malformed or wrong; invalid, any other hello that does not match ControlHello, for example another protocol, no version, or a token with another fault beside it. To input: not-paired, the socket has had no welcome. After welcome the host sends the remote nothing: a second hello closes the socket. */
data class ControlDenied(
    val reason: ControlDeniedReason,
) : ControlMessage {
    override val kind: String get() = "denied"

    override fun toJson(): JsonObject = buildJsonObject {
        put("kind", "denied")
        put("reason", reason.json)
    }

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlDenied {
            val o = element.objectAt(at)
            o.onlyKeys(at, "kind", "reason")
            o.constant(at, "kind", JsonPrimitive("denied"))
            return ControlDenied(
                reason = ControlDeniedReason.fromJson(o.field(at, "reason"), "$at/reason"),
            )
        }
    }
}

enum class ControlDeniedReason(val json: String) {
    BAD_TOKEN("bad-token"),
    VERSION("version"),
    INVALID("invalid"),
    NOT_PAIRED("not-paired"),
    ;

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlDeniedReason {
            val value = element.string(at)
            return entries.firstOrNull { it.json == value }
                ?: throw ContractViolation(at, "must be equal to one of the allowed values")
        }
    }
}

/** Every message on the remote <-> host socket (the plan's Control protocol, a typed WebSocket message set, p. 6). The host ignores a message that matches none of these, except a first hello, which it answers with ControlDenied, and a second hello, which closes the socket. */
sealed interface ControlMessage {
    val kind: String

    fun toJson(): JsonObject

    companion object {
        fun fromJson(element: JsonElement, at: String = ""): ControlMessage {
            val o = element.objectAt(at)
            return when (o["kind"]) {
                JsonPrimitive("hello") -> ControlHello.fromJson(o, at)
                JsonPrimitive("input") -> ControlInputMessage.fromJson(o, at)
                JsonPrimitive("welcome") -> Welcome.fromJson(o, at)
                JsonPrimitive("denied") -> ControlDenied.fromJson(o, at)
                JsonPrimitive("setting") -> ControlSetting.fromJson(o, at)
                else -> throw ContractViolation(at, "must match exactly one schema in oneOf")
            }
        }
    }
}

private val JSON_NUMBER = Regex("-?(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?")

private fun JsonElement.objectAt(at: String): JsonObject =
    this as? JsonObject ?: throw ContractViolation(at, "must be object")

private fun JsonObject.field(at: String, key: String): JsonElement =
    this[key] ?: throw ContractViolation(at, "must have required property '$key'")

private fun JsonObject.onlyKeys(at: String, vararg allowed: String) {
    for (key in keys) {
        if (key !in allowed) throw ContractViolation(at, "must NOT have additional property '$key'")
    }
}

private fun JsonObject.constant(at: String, key: String, expected: JsonPrimitive) {
    val actual = field(at, key)
    val same = when {
        actual !is JsonPrimitive || actual is JsonNull -> false
        expected.isString || actual.isString ->
            actual.isString == expected.isString && actual.content == expected.content
        expected.content == "true" || expected.content == "false" -> actual.content == expected.content
        else -> JSON_NUMBER.matches(actual.content) && actual.content.toDouble() == expected.content.toDouble()
    }
    if (!same) throw ContractViolation("$at/$key", "must be equal to constant")
}

private fun JsonElement.string(at: String): String {
    if (this is JsonPrimitive && isString) return content
    throw ContractViolation(at, "must be string")
}

private fun JsonElement.stringOrNull(at: String): String? = if (this is JsonNull) null else string(at)

private fun JsonElement.number(at: String): Double {
    if (this is JsonPrimitive && this !is JsonNull && !isString && JSON_NUMBER.matches(content)) {
        val value = content.toDouble()
        if (!value.isInfinite()) return value
    }
    throw ContractViolation(at, "must be number")
}

private fun JsonElement.numberOrNull(at: String): Double? = if (this is JsonNull) null else number(at)

private fun JsonElement.integer(at: String): Int {
    val value = try {
        number(at)
    } catch (e: ContractViolation) {
        throw ContractViolation(at, "must be integer")
    }
    if (value != Math.floor(value)) throw ContractViolation(at, "must be integer")
    if (value < Int.MIN_VALUE || value > Int.MAX_VALUE) {
        throw ContractViolation(at, "must be an integer of at most 32 bits")
    }
    return value.toInt()
}

private fun JsonElement.integerOrNull(at: String): Int? = if (this is JsonNull) null else integer(at)

private fun JsonElement.boolean(at: String): Boolean {
    if (this is JsonPrimitive && this !is JsonNull && !isString) {
        if (content == "true") return true
        if (content == "false") return false
    }
    throw ContractViolation(at, "must be boolean")
}

private fun JsonElement.booleanOrNull(at: String): Boolean? = if (this is JsonNull) null else boolean(at)

/** Lengths count code points, as JSON Schema does. */
private fun checkString(
    value: String,
    at: String,
    minLength: Int = 0,
    maxLength: Int = Int.MAX_VALUE,
    pattern: Regex? = null,
): String {
    val length = value.codePointCount(0, value.length)
    if (length < minLength) throw ContractViolation(at, "must NOT have fewer than $minLength characters")
    if (length > maxLength) throw ContractViolation(at, "must NOT have more than $maxLength characters")
    if (pattern != null && !pattern.matches(value)) {
        throw ContractViolation(at, "must match pattern \"${pattern.pattern}\"")
    }
    return value
}

private fun checkNumber(
    value: Double,
    at: String,
    minimum: Double = Double.NEGATIVE_INFINITY,
    maximum: Double = Double.POSITIVE_INFINITY,
    exclusiveMinimum: Double = Double.NEGATIVE_INFINITY,
): Double {
    if (value.isNaN() || value.isInfinite()) throw ContractViolation(at, "must be a finite number")
    if (value < minimum) throw ContractViolation(at, "must be >= $minimum")
    if (value > maximum) throw ContractViolation(at, "must be <= $maximum")
    if (value <= exclusiveMinimum) throw ContractViolation(at, "must be > $exclusiveMinimum")
    return value
}

private fun checkInteger(
    value: Int,
    at: String,
    minimum: Int = Int.MIN_VALUE,
    maximum: Int = Int.MAX_VALUE,
): Int {
    if (value < minimum) throw ContractViolation(at, "must be >= $minimum")
    if (value > maximum) throw ContractViolation(at, "must be <= $maximum")
    return value
}
