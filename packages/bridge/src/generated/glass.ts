/* Generated from contracts/glass.schema.json by `pnpm gen`. Do not edit by hand. */

/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "AppId".
 */
export type AppId = string
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "RequestId".
 */
export type RequestId = string
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "PairingToken".
 */
export type PairingToken = string
/**
 * Human-readable, for logs; a host shortens a longer one.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ErrorMessage".
 */
export type ErrorMessage = string
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Level".
 */
export type Level = number
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageKey".
 */
export type StorageKey = string
/**
 * The host's settings, which only a paired phone remote writes (ControlSetting): calendarLink is the private address of the owner's calendar feed (owner's decisions, 2026-12-08).
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SettingKey".
 */
export type SettingKey = 'calendarLink'
/**
 * One variant per capability operation. Camera and mic frames never cross this bridge: the engine captures them itself, and this API carries permission and state only (FUP1-03).
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityRequest".
 */
export type CapabilityRequest =
  | CameraStatusRequest
  | CameraRequestRequest
  | MicStatusRequest
  | MicRequestRequest
  | DisplayInfoRequest
  | DisplayKeepAwakeRequest
  | StorageGetRequest
  | StorageSetRequest
  | StorageRemoveRequest
  | SpeakerGetVolumeRequest
  | SpeakerSetVolumeRequest
  | SettingsGetRequest
  | CalendarFeedRequest
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityResponse".
 */
export type CapabilityResponse = CapabilitySuccess | CapabilityFailure
/**
 * A successful answer echoes the capability and op it answers, so each result's shape is checked against its operation.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilitySuccess".
 */
export type CapabilitySuccess =
  | CameraStatusResponse
  | CameraRequestResponse
  | MicStatusResponse
  | MicRequestResponse
  | DisplayInfoResponse
  | DisplayKeepAwakeResponse
  | StorageGetResponse
  | StorageSetResponse
  | StorageRemoveResponse
  | SpeakerGetVolumeResponse
  | SpeakerSetVolumeResponse
  | SettingsGetResponse
  | CalendarFeedResponse
/**
 * Host to UI. An event about a capability goes only to sockets whose app's manifest lists that capability; control events go to every UI socket.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityEvent".
 */
export type CapabilityEvent =
  ControlEvent | CameraEvent | MicEvent | DisplayEvent | SpeakerEvent | SettingsEvent
/**
 * What the phone remote board can send (plan p. 13): the touch surface ('Swipe to move · tap to select' on the board), Back, Home, Play/pause, Voice, Open Closet and volume.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Input".
 */
export type Input = KeyInput | OpenAppInput
/**
 * Every message on the UI <-> host socket. The host ignores a message that matches none of these, except a first hello, which it answers with CapabilityDenied; a second hello, which closes the socket; and a request with a usable id, which it answers with the failure invalid.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityMessage".
 */
export type CapabilityMessage =
  | CapabilityHello
  | Welcome
  | CapabilityDenied
  | CapabilityRequest
  | CapabilityResponse
  | CapabilityEvent
/**
 * Every message on the remote <-> host socket (the plan's Control protocol, a typed WebSocket message set, p. 6). The host ignores a message that matches none of these, except a first hello, which it answers with ControlDenied, and a second hello, which closes the socket.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlMessage".
 */
export type ControlMessage =
  ControlHello | ControlInputMessage | Welcome | ControlDenied | ControlSetting

/**
 * The two device contracts, served by glass-host's local WebSocket server (decision 12, docs/plan/README.md). CapabilityMessage: web UI <-> host, at /ui on 127.0.0.1. ControlMessage: phone remote <-> host, at /remote on the LAN. Framing: every message is one JSON object in one UTF-8 text frame; the host closes a socket that sends a binary frame with code 1003, and the clients close a socket that sends them one. A message to the host is at most 1,048,576 bytes on /ui and 4,096 bytes on /remote; the host closes a socket that sends a larger one with code 1009. A message from the host is bounded by the string limits alone; a calendar feed is the longest. The host gives the page the /ui address in its ?bridge= query parameter: ws://127.0.0.1:<port>/ui on the glass (Phase 0 choice). This file is the single source of truth; TypeScript types are generated from it (pnpm gen), and glass-host's Kotlin types are generated from it in Phase 2.
 */
export interface GlassContracts {
  [k: string]: unknown
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Welcome".
 */
export interface Welcome {
  kind: 'welcome'
  version: 1
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "PermissionStatus".
 */
export interface PermissionStatus {
  available: boolean
  permission: 'granted' | 'denied' | 'prompt'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayInfo".
 */
export interface DisplayInfo {
  width: number
  height: number
  /**
   * The panel's density in dots per inch, as Android reports it for the display; null until it is read off the unit (Phase 1).
   */
  density: number | null
  orientation: 'portrait' | 'landscape'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "KeepAwake".
 */
export interface KeepAwake {
  on: boolean
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageValue".
 */
export interface StorageValue {
  value: string | null
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Volume".
 */
export interface Volume {
  level: Level
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Empty".
 */
export interface Empty {}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Setting".
 */
export interface Setting {
  key: SettingKey
  /**
   * null when the setting is not set.
   */
  value: string | null
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CalendarFeed".
 */
export interface CalendarFeed {
  /**
   * The calendar feed (iCalendar, RFC 5545) at the owner's calendar link, fetched by the host, since the feed's server lets no page read it. The host refuses a feed longer than this.
   */
  text: string
}
/**
 * The first message on a socket. It names the one app that socket speaks for; the page says which app it is, and with one web bundle (decision 14) the host cannot check that claim. The host answers welcome, or CapabilityDenied when it cannot accept the hello, and closes a socket that says hello again, whatever that hello holds.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityHello".
 */
export interface CapabilityHello {
  kind: 'hello'
  protocol: 'capability'
  version: 1
  app: AppId
}
/**
 * The host's answer to a first hello it cannot accept; the host then closes the socket. version: the hello is for this protocol but names another version number. invalid: any other hello that does not match CapabilityHello, for example another protocol, no version, or a malformed app id. A second hello, whatever it holds, gets no answer: the host closes the socket.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityDenied".
 */
export interface CapabilityDenied {
  kind: 'denied'
  reason: 'version' | 'invalid'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CameraStatusRequest".
 */
export interface CameraStatusRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'camera'
  op: 'status'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CameraRequestRequest".
 */
export interface CameraRequestRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'camera'
  op: 'request'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "MicStatusRequest".
 */
export interface MicStatusRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'mic'
  op: 'status'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "MicRequestRequest".
 */
export interface MicRequestRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'mic'
  op: 'request'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayInfoRequest".
 */
export interface DisplayInfoRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'display'
  op: 'info'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayKeepAwakeRequest".
 */
export interface DisplayKeepAwakeRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'display'
  op: 'keepAwake'
  args: KeepAwake
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageGetRequest".
 */
export interface StorageGetRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'storage'
  op: 'get'
  args: {
    key: StorageKey
  }
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageSetRequest".
 */
export interface StorageSetRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'storage'
  op: 'set'
  args: {
    key: StorageKey
    value: string
  }
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageRemoveRequest".
 */
export interface StorageRemoveRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'storage'
  op: 'remove'
  args: {
    key: StorageKey
  }
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SpeakerGetVolumeRequest".
 */
export interface SpeakerGetVolumeRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'speaker'
  op: 'getVolume'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SpeakerSetVolumeRequest".
 */
export interface SpeakerSetVolumeRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'speaker'
  op: 'setVolume'
  args: Volume
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SettingsGetRequest".
 */
export interface SettingsGetRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'settings'
  op: 'get'
  args: {
    key: SettingKey
  }
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CalendarFeedRequest".
 */
export interface CalendarFeedRequest {
  kind: 'request'
  id: RequestId
  app: AppId
  capability: 'calendar'
  op: 'feed'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CameraStatusResponse".
 */
export interface CameraStatusResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'camera'
  op: 'status'
  result: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CameraRequestResponse".
 */
export interface CameraRequestResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'camera'
  op: 'request'
  result: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "MicStatusResponse".
 */
export interface MicStatusResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'mic'
  op: 'status'
  result: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "MicRequestResponse".
 */
export interface MicRequestResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'mic'
  op: 'request'
  result: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayInfoResponse".
 */
export interface DisplayInfoResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'display'
  op: 'info'
  result: DisplayInfo
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayKeepAwakeResponse".
 */
export interface DisplayKeepAwakeResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'display'
  op: 'keepAwake'
  result: KeepAwake
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageGetResponse".
 */
export interface StorageGetResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'storage'
  op: 'get'
  result: StorageValue
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageSetResponse".
 */
export interface StorageSetResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'storage'
  op: 'set'
  result: Empty
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageRemoveResponse".
 */
export interface StorageRemoveResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'storage'
  op: 'remove'
  result: Empty
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SpeakerGetVolumeResponse".
 */
export interface SpeakerGetVolumeResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'speaker'
  op: 'getVolume'
  result: Volume
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SpeakerSetVolumeResponse".
 */
export interface SpeakerSetVolumeResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'speaker'
  op: 'setVolume'
  result: Volume
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SettingsGetResponse".
 */
export interface SettingsGetResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'settings'
  op: 'get'
  result: Setting
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CalendarFeedResponse".
 */
export interface CalendarFeedResponse {
  kind: 'response'
  id: RequestId
  ok: true
  capability: 'calendar'
  op: 'feed'
  result: CalendarFeed
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityFailure".
 */
export interface CapabilityFailure {
  kind: 'response'
  id: RequestId
  ok: false
  error: {
    /**
     * denied: the socket has not said hello, the request names another app than its hello, or that app's manifest does not list the capability (the Capability API gates every access, plan p. 11). unsupported: this host or unit cannot perform the operation. invalid: the request does not match this schema. unavailable: the capability cannot be used now; the client also raises it for a call the connection's end cut off. internal: the host failed while handling the request; the client also raises it for an answer that does not match its request.
     */
    code: 'denied' | 'unsupported' | 'invalid' | 'unavailable' | 'internal'
    message: ErrorMessage
  }
}
/**
 * A paired phone remote's input, relayed by the host to the UI.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlEvent".
 */
export interface ControlEvent {
  kind: 'event'
  topic: 'control'
  data: Input
}
export interface KeyInput {
  action:
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'select'
    | 'back'
    | 'home'
    | 'playPause'
    | 'voice'
    | 'volumeUp'
    | 'volumeDown'
}
/**
 * The remote board's one app button, Open Closet. The board names no other app, so no other id is allowed.
 */
export interface OpenAppInput {
  action: 'openApp'
  app: 'closet'
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CameraEvent".
 */
export interface CameraEvent {
  kind: 'event'
  topic: 'camera'
  data: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "MicEvent".
 */
export interface MicEvent {
  kind: 'event'
  topic: 'mic'
  data: PermissionStatus
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "DisplayEvent".
 */
export interface DisplayEvent {
  kind: 'event'
  topic: 'display'
  data: DisplayInfo
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SpeakerEvent".
 */
export interface SpeakerEvent {
  kind: 'event'
  topic: 'speaker'
  data: Volume
}
/**
 * A setting the phone remote has just written.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "SettingsEvent".
 */
export interface SettingsEvent {
  kind: 'event'
  topic: 'settings'
  data: Setting
}
/**
 * First message from a remote. Pairing by scanning a QR code on the mirror is the plan's (p. 18); that the QR carries this token is this build's design (Phase 0 choice), and its format is set in Phase 3. The host answers welcome or ControlDenied, and closes a socket that says hello again, whatever that hello holds.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlHello".
 */
export interface ControlHello {
  kind: 'hello'
  protocol: 'control'
  version: 1
  pairingToken: PairingToken
}
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlInputMessage".
 */
export interface ControlInputMessage {
  kind: 'input'
  input: Input
}
/**
 * Remote to host, once paired: writes one of the host's settings, or clears it with null. The host keeps it on the device and tells the UIs whose manifest lists settings (SettingsEvent). A calendarLink is an http, https or webcal address in printable ASCII, as Google's and iCloud's are (calendarFeedUrl in packages/bridge and glass-host); the host reads webcal as https and ignores anything else.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlSetting".
 */
export interface ControlSetting {
  kind: 'setting'
  key: SettingKey
  value: string | null
}
/**
 * The host's refusal. To a first hello, after which the host closes the socket: version, the hello is for this protocol but names another version number; bad-token, the hello's only fault is its pairing token, which is missing, malformed or wrong; invalid, any other hello that does not match ControlHello, for example another protocol, no version, or a token with another fault beside it. To input: not-paired, the socket has had no welcome. After welcome the host sends the remote nothing: a second hello closes the socket.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlDenied".
 */
export interface ControlDenied {
  kind: 'denied'
  reason: 'bad-token' | 'version' | 'invalid' | 'not-paired'
}
