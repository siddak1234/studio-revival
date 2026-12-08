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
 * via the `definition` "Level".
 */
export type Level = number
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "StorageKey".
 */
export type StorageKey = string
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
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityResponse".
 */
export type CapabilityResponse = CapabilitySuccess | CapabilityFailure
/**
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityEvent".
 */
export type CapabilityEvent = ControlEvent | CameraEvent | MicEvent | DisplayEvent | SpeakerEvent
/**
 * What the phone remote board can send (plan p. 13): the touch surface ('Swipe to move · tap to select' on the board), Back, Home, Play/pause, Voice, Open Closet and volume.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "Input".
 */
export type Input = KeyInput | OpenAppInput
/**
 * Every message on the UI <-> host socket.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "CapabilityMessage".
 */
export type CapabilityMessage =
  CapabilityHello | Welcome | CapabilityRequest | CapabilityResponse | CapabilityEvent
/**
 * Every message on the remote <-> host socket (the plan's Control protocol, a typed WebSocket message set, p. 6).
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlMessage".
 */
export type ControlMessage = ControlHello | ControlInputMessage | Welcome | ControlDenied

/**
 * The two device contracts, served by glass-host's local WebSocket server (decision 3, docs/plan/README.md). CapabilityMessage: web UI <-> host, at /ui on 127.0.0.1. ControlMessage: phone remote <-> host, at /remote on the LAN. This file is the single source of truth; TypeScript types are generated from it (pnpm gen), and glass-host's Kotlin types are generated from it in Phase 2.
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
 * via the `definition` "CapabilityHello".
 */
export interface CapabilityHello {
  kind: 'hello'
  protocol: 'capability'
  version: 1
  app: AppId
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
 * via the `definition` "CapabilitySuccess".
 */
export interface CapabilitySuccess {
  kind: 'response'
  id: RequestId
  ok: true
  result: PermissionStatus | DisplayInfo | KeepAwake | StorageValue | Volume | Empty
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
     * denied: the app's manifest does not list this capability (the Capability API gates every access, plan p. 11).
     */
    code: 'denied' | 'unsupported' | 'invalid' | 'unavailable' | 'internal'
    message: string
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
export interface OpenAppInput {
  action: 'openApp'
  app: AppId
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
 * First message from a remote. The pairing token comes from the QR code shown on the mirror (plan p. 18); its format is set in Phase 3.
 *
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlHello".
 */
export interface ControlHello {
  kind: 'hello'
  protocol: 'control'
  version: 1
  pairingToken: string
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
 * This interface was referenced by `GlassContracts`'s JSON-Schema
 * via the `definition` "ControlDenied".
 */
export interface ControlDenied {
  kind: 'denied'
  reason: 'bad-token' | 'version' | 'not-paired'
}
