export interface GalleryBounds3D {
  readonly min: { readonly x: number; readonly y: number; readonly z: number };
  readonly max: { readonly x: number; readonly y: number; readonly z: number };
}

export interface GallerySafeArea {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface GalleryViewport {
  readonly width: number;
  readonly height: number;
  readonly safeArea: GallerySafeArea;
}

export interface GalleryCameraFramingInput {
  readonly bounds: GalleryBounds3D;
  readonly viewport: GalleryViewport;
  readonly verticalFovRadians: number;
  readonly azimuthRadians: number;
  readonly elevationRadians: number;
  /** Existing camera zoom multiplier. Values below 1 move the camera closer. */
  readonly zoom: number;
  /** Fraction of the safe stage's width and height occupied by the model (0, 1). */
  readonly occupancy: number;
}

export interface GalleryCameraFraming {
  /** Distance from the camera target to the camera position. */
  readonly distance: number;
  /** World-space offset from the model bounds center to the camera target. */
  readonly targetOffset: { readonly x: number; readonly y: number; readonly z: number };
  /** Center of the safe stage in normalized device coordinates. */
  readonly stageCenterNdc: { readonly x: number; readonly y: number };
  /** Half extents of the allowed model rectangle in normalized device coordinates. */
  readonly stageHalfExtentsNdc: { readonly x: number; readonly y: number };
}

interface Vector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function isFiniteVector(value: Vector3): boolean {
  return Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z);
}

function dot(a: Vector3, b: Vector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function scale(vector: Vector3, amount: number): Vector3 {
  return { x: vector.x * amount, y: vector.y * amount, z: vector.z * amount };
}

function add(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function getSafeArea(viewport: GalleryViewport): GallerySafeArea {
  const { width, height, safeArea } = viewport;
  const values = [safeArea.left, safeArea.top, safeArea.right, safeArea.bottom];
  if (!values.every(Number.isFinite)) {
    return { left: 0, top: 0, right: 0, bottom: 0 };
  }

  const left = Math.max(0, Math.min(width, safeArea.left));
  const top = Math.max(0, Math.min(height, safeArea.top));
  const right = Math.max(0, Math.min(width, safeArea.right));
  const bottom = Math.max(0, Math.min(height, safeArea.bottom));
  if (left + right >= width || top + bottom >= height) {
    return { left: 0, top: 0, right: 0, bottom: 0 };
  }
  return { left, top, right, bottom };
}

/**
 * Fits all eight corners of a world-space AABB into the gallery's unobstructed
 * stage. It is pure so the perspective math can be tested without WebGL.
 */
export function calculateGalleryCameraFraming(
  input: GalleryCameraFramingInput
): GalleryCameraFraming {
  const {
    bounds,
    viewport,
    verticalFovRadians,
    azimuthRadians,
    elevationRadians,
    zoom,
    occupancy
  } = input;

  if (
    !Number.isFinite(viewport.width) || !Number.isFinite(viewport.height)
    || viewport.width <= 0 || viewport.height <= 0
  ) {
    throw new Error('Gallery camera viewport dimensions must be positive finite numbers');
  }
  if (
    !Number.isFinite(verticalFovRadians) || verticalFovRadians <= 0
    || verticalFovRadians >= Math.PI
  ) {
    throw new Error('Gallery camera vertical FOV must be between 0 and PI radians');
  }
  if (!Number.isFinite(azimuthRadians) || !Number.isFinite(elevationRadians)) {
    throw new Error('Gallery camera angles must be finite numbers');
  }
  if (!Number.isFinite(zoom) || zoom <= 0) {
    throw new Error('Gallery camera zoom must be a positive finite number');
  }
  if (!Number.isFinite(occupancy) || occupancy <= 0 || occupancy >= 1) {
    throw new Error('Gallery camera occupancy must be between 0 and 1');
  }
  if (
    !isFiniteVector(bounds.min) || !isFiniteVector(bounds.max)
    || bounds.max.x <= bounds.min.x
    || bounds.max.y <= bounds.min.y
    || bounds.max.z <= bounds.min.z
  ) {
    throw new Error('Gallery camera bounds must have positive finite dimensions');
  }

  const safeArea = getSafeArea(viewport);
  const safeWidth = viewport.width - safeArea.left - safeArea.right;
  const safeHeight = viewport.height - safeArea.top - safeArea.bottom;
  const stageCenterNdc = {
    x: (2 * (safeArea.left + safeWidth / 2) / viewport.width) - 1,
    y: 1 - (2 * (safeArea.top + safeHeight / 2) / viewport.height)
  };
  const stageHalfExtentsNdc = {
    // NDC spans two units across the viewport. Converting a pixel-space
    // half-size to NDC cancels that factor of two; do not halve occupancy again.
    x: (safeWidth / viewport.width) * occupancy,
    y: (safeHeight / viewport.height) * occupancy
  };

  const center = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2
  };
  const direction = {
    x: Math.sin(azimuthRadians) * Math.cos(elevationRadians),
    y: Math.sin(elevationRadians),
    z: Math.cos(azimuthRadians) * Math.cos(elevationRadians)
  };
  const right = {
    x: Math.cos(azimuthRadians),
    y: 0,
    z: -Math.sin(azimuthRadians)
  };
  const up = {
    x: -Math.sin(azimuthRadians) * Math.sin(elevationRadians),
    y: Math.cos(elevationRadians),
    z: -Math.cos(azimuthRadians) * Math.sin(elevationRadians)
  };

  const tangentVertical = Math.tan(verticalFovRadians / 2);
  const tangentHorizontal = tangentVertical * viewport.width / viewport.height;
  let requiredDistance = 0;

  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const relative = { x: x - center.x, y: y - center.y, z: z - center.z };
        const horizontal = dot(relative, right);
        const vertical = dot(relative, up);
        const depth = dot(relative, direction);

        // An off-centre safe stage is an asymmetric frustum. Solving its
        // left/right and top/bottom inequalities per corner keeps every point
        // inside the usable rectangle even when the toolbar/panel are uneven.
        const horizontalDistance = Math.max(
          (
            horizontal / tangentHorizontal
            + (stageCenterNdc.x + stageHalfExtentsNdc.x) * depth
          ) / stageHalfExtentsNdc.x,
          (
            -horizontal / tangentHorizontal
            - (stageCenterNdc.x - stageHalfExtentsNdc.x) * depth
          ) / stageHalfExtentsNdc.x
        );
        const verticalDistance = Math.max(
          (
            vertical / tangentVertical
            + (stageCenterNdc.y + stageHalfExtentsNdc.y) * depth
          ) / stageHalfExtentsNdc.y,
          (
            -vertical / tangentVertical
            - (stageCenterNdc.y - stageHalfExtentsNdc.y) * depth
          ) / stageHalfExtentsNdc.y
        );
        requiredDistance = Math.max(requiredDistance, depth, horizontalDistance, verticalDistance);
      }
    }
  }

  // A small positive clearance avoids a corner sitting exactly on the frustum
  // edge after floating-point projection and camera-controls interpolation.
  const distance = Math.max(0.1, requiredDistance + 0.01) * zoom;
  const targetOffset = add(
    scale(right, -stageCenterNdc.x * tangentHorizontal * distance),
    scale(up, -stageCenterNdc.y * tangentVertical * distance)
  );

  return {
    distance,
    targetOffset,
    stageCenterNdc,
    stageHalfExtentsNdc
  };
}
