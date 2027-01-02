export const MIN_CAMERA_ZOOM = 0.35;
export const MAX_CAMERA_ZOOM = 2.5;

/** Applies the shared camera zoom limits while preserving the existing clamp semantics. */
export function clampCameraZoom(value: number): number {
  return Math.min(MAX_CAMERA_ZOOM, Math.max(MIN_CAMERA_ZOOM, value));
}
