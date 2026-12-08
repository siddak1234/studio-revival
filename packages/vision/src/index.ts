/**
 * The vision interface Track C builds against (plan p. 8: Track C depends on the "vision
 * contract"; p. 9: "the vision interface" is a typed boundary). Implementations arrive in
 * Phase 4: MediaPipe Tasks in the web layer first (plan p. 14), and possibly another provider on
 * the LAN (plan p. 15: "just another provider behind the vision contract").
 *
 * Frames come from the engine's own camera capture, not over the Capability API (FUP1-03).
 */

/** One body landmark in normalized image coordinates (0..1), as pose landmarkers report them. */
export interface Landmark {
  x: number
  y: number
  /** Depth relative to the hips; smaller is closer to the camera. */
  z: number
  /** 0..1, when the provider reports it. */
  visibility?: number
}

export interface Pose {
  /** The pose landmarker models output 33 landmarks per person (VIS-14). */
  landmarks: Landmark[]
}

/** A per-pixel mask; values 0..1 mark the person (or a class, for multiclass segmenters). */
export interface SegmentationMask {
  width: number
  height: number
  data: Float32Array
}

export interface VisionFrameResult {
  /** Milliseconds, from the source frame's timestamp. */
  timestamp: number
  poses: Pose[]
  mask?: SegmentationMask
}

export interface VisionProvider {
  /** Loads models. Offline builds bundle and pin the model and WASM files (VIS-03). */
  start(): Promise<void>
  /** Runs on one camera frame from the engine's own capture. */
  process(frame: TexImageSource, timestamp: number): Promise<VisionFrameResult>
  stop(): void
}
