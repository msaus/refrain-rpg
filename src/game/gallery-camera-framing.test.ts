import { describe, expect, it } from 'vitest';
import { calculateGalleryCameraFraming } from './gallery-camera-framing';

const standingBounds = {
  min: { x: -0.42, y: 0, z: -0.28 },
  max: { x: 0.42, y: 2.4, z: 0.28 }
};
const desktop = { width: 1280, height: 900, safeArea: { left: 40, top: 100, right: 40, bottom: 250 } };

function projectedNdc(
  bounds: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } },
  framing: ReturnType<typeof calculateGalleryCameraFraming>,
  azimuth: number,
  elevation: number,
  fov: number,
  viewport: { width: number; height: number }
) {
  const direction = {
    x: Math.sin(azimuth) * Math.cos(elevation),
    y: Math.sin(elevation),
    z: Math.cos(azimuth) * Math.cos(elevation)
  };
  const right = { x: Math.cos(azimuth), y: 0, z: -Math.sin(azimuth) };
  const up = {
    x: -Math.sin(azimuth) * Math.sin(elevation),
    y: Math.cos(elevation),
    z: -Math.cos(azimuth) * Math.sin(elevation)
  };
  const center = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2
  };
  const tanVertical = Math.tan(fov / 2);
  const tanHorizontal = tanVertical * viewport.width / viewport.height;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const px = x - center.x - framing.targetOffset.x;
        const py = y - center.y - framing.targetOffset.y;
        const pz = z - center.z - framing.targetOffset.z;
        const depth = framing.distance - (px * direction.x + py * direction.y + pz * direction.z);
        xs.push((px * right.x + py * right.y + pz * right.z) / depth / tanHorizontal);
        ys.push((px * up.x + py * up.y + pz * up.z) / depth / tanVertical);
      }
    }
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

describe('calculateGalleryCameraFraming', () => {
  it.each([0, Math.PI / 2, Math.PI, -Math.PI / 2])(
    'fits the complete bounds at azimuth %s',
    (azimuthRadians) => {
      const fov = 48 * Math.PI / 180;
      const elevation = 0.08;
      const framing = calculateGalleryCameraFraming({
        bounds: standingBounds,
        viewport: desktop,
        verticalFovRadians: fov,
        azimuthRadians,
        elevationRadians: elevation,
        zoom: 1,
        occupancy: 0.68
      });
      const projected = projectedNdc(standingBounds, framing, azimuthRadians, elevation, fov, desktop);
      const safe = desktop.safeArea;
      const halfWidth = ((desktop.width - safe.left - safe.right) / desktop.width) * 0.68 * 0.5;
      const halfHeight = ((desktop.height - safe.top - safe.bottom) / desktop.height) * 0.68 * 0.5;
      const centerX = 2 * (safe.left + (desktop.width - safe.left - safe.right) / 2) / desktop.width - 1;
      const centerY = 1 - 2 * (safe.top + (desktop.height - safe.top - safe.bottom) / 2) / desktop.height;
      expect(framing.stageHalfExtentsNdc.x).toBeCloseTo(halfWidth);
    expect(framing.stageHalfExtentsNdc.y).toBeCloseTo(halfHeight);
    expect(projected.minX).toBeGreaterThanOrEqual(centerX - halfWidth - 1e-6);
      expect(projected.maxX).toBeLessThanOrEqual(centerX + halfWidth + 1e-6);
      expect(projected.minY).toBeGreaterThanOrEqual(centerY - halfHeight - 1e-6);
      expect(projected.maxY).toBeLessThanOrEqual(centerY + halfHeight + 1e-6);
    }
  );

  it('fits wide equipment bounds in portrait and landscape viewports', () => {
    const wideBounds = {
      min: { x: -1.35, y: 0, z: -0.32 },
      max: { x: 1.35, y: 2.2, z: 0.32 }
    };
    for (const viewport of [
      { width: 390, height: 844, safeArea: { left: 8, top: 90, right: 8, bottom: 300 } },
      { width: 1280, height: 900, safeArea: { left: 40, top: 100, right: 40, bottom: 250 } }
    ]) {
      const fov = 48 * Math.PI / 180;
      const framing = calculateGalleryCameraFraming({
        bounds: wideBounds,
        viewport,
        verticalFovRadians: fov,
        azimuthRadians: Math.PI / 2,
        elevationRadians: 0.08,
        zoom: 1,
        occupancy: 0.68
      });
      expect(Number.isFinite(framing.distance)).toBe(true);
      expect(framing.distance).toBeGreaterThan(0);
      const projected = projectedNdc(wideBounds, framing, Math.PI / 2, 0.08, fov, viewport);
      const safe = viewport.safeArea;
      const halfWidth = ((viewport.width - safe.left - safe.right) / viewport.width) * 0.68 * 0.5;
      const halfHeight = ((viewport.height - safe.top - safe.bottom) / viewport.height) * 0.68 * 0.5;
      const centerX = 2 * (safe.left + (viewport.width - safe.left - safe.right) / 2) / viewport.width - 1;
      const centerY = 1 - 2 * (safe.top + (viewport.height - safe.top - safe.bottom) / 2) / viewport.height;
      expect(projected.minX).toBeGreaterThanOrEqual(centerX - halfWidth - 1e-6);
      expect(projected.maxX).toBeLessThanOrEqual(centerX + halfWidth + 1e-6);
      expect(projected.minY).toBeGreaterThanOrEqual(centerY - halfHeight - 1e-6);
      expect(projected.maxY).toBeLessThanOrEqual(centerY + halfHeight + 1e-6);
    }
  });

  it('centers the model in an asymmetrically inset safe stage', () => {
    const viewport = {
      width: 1280,
      height: 900,
      safeArea: { left: 90, top: 80, right: 10, bottom: 240 }
    };
    const framing = calculateGalleryCameraFraming({
      bounds: standingBounds,
      viewport,
      verticalFovRadians: 48 * Math.PI / 180,
      azimuthRadians: Math.PI / 2,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    });
    const projected = projectedNdc(
      standingBounds, framing, Math.PI / 2, 0.08, 48 * Math.PI / 180, viewport
    );
    const halfWidth = ((viewport.width - 100) / viewport.width) * 0.68 * 0.5;
    const halfHeight = ((viewport.height - 320) / viewport.height) * 0.68 * 0.5;
    const centerX = 2 * (90 + (viewport.width - 100) / 2) / viewport.width - 1;
    const centerY = 1 - 2 * (80 + (viewport.height - 320) / 2) / viewport.height;
    expect(framing.stageCenterNdc.x).toBeCloseTo(centerX);
    expect(framing.stageCenterNdc.y).toBeCloseTo(centerY);
    expect(projected.minX).toBeGreaterThanOrEqual(centerX - halfWidth - 1e-6);
    expect(projected.maxX).toBeLessThanOrEqual(centerX + halfWidth + 1e-6);
    expect(projected.minY).toBeGreaterThanOrEqual(centerY - halfHeight - 1e-6);
    expect(projected.maxY).toBeLessThanOrEqual(centerY + halfHeight + 1e-6);
  });

  it('fits a tall narrow silhouette inside a portrait safe stage', () => {
    const tallBounds = {
      min: { x: -0.24, y: 0, z: -0.2 },
      max: { x: 0.24, y: 3.1, z: 0.2 }
    };
    const viewport = {
      width: 390,
      height: 844,
      safeArea: { left: 8, top: 88, right: 8, bottom: 260 }
    };
    const fov = 48 * Math.PI / 180;
    const framing = calculateGalleryCameraFraming({
      bounds: tallBounds,
      viewport,
      verticalFovRadians: fov,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    });
    const projected = projectedNdc(tallBounds, framing, 0, 0.08, fov, viewport);
    const halfWidth = ((viewport.width - 16) / viewport.width) * 0.68 * 0.5;
    const halfHeight = ((viewport.height - 88 - 260) / viewport.height) * 0.68 * 0.5;
    const centerY = 1 - 2 * (88 + (viewport.height - 88 - 260) / 2) / viewport.height;
    expect(framing.stageHalfExtentsNdc.x).toBeCloseTo(halfWidth);
    expect(framing.stageHalfExtentsNdc.y).toBeCloseTo(halfHeight);
    expect(projected.minX).toBeGreaterThanOrEqual(-halfWidth - 1e-6);
    expect(projected.maxX).toBeLessThanOrEqual(halfWidth + 1e-6);
    expect(projected.minY).toBeGreaterThanOrEqual(centerY - halfHeight - 1e-6);
    expect(projected.maxY).toBeLessThanOrEqual(centerY + halfHeight + 1e-6);
  });

  it('keeps zoom monotonic while preserving the safe-stage aim offset', () => {
    const input = {
      bounds: standingBounds,
      viewport: desktop,
      verticalFovRadians: 48 * Math.PI / 180,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      occupancy: 0.68
    };
    const zoomedIn = calculateGalleryCameraFraming({ ...input, zoom: 0.7 });
    const normal = calculateGalleryCameraFraming({ ...input, zoom: 1 });
    const zoomedOut = calculateGalleryCameraFraming({ ...input, zoom: 1.4 });
    expect(zoomedIn.distance).toBeLessThan(normal.distance);
    expect(normal.distance).toBeLessThan(zoomedOut.distance);
    expect(normal.targetOffset.y).not.toBe(0);
  });

  it('uses a centered full-viewport fallback for invalid safe-area measurements', () => {
    const framing = calculateGalleryCameraFraming({
      bounds: standingBounds,
      viewport: { width: 1280, height: 900, safeArea: { left: Number.NaN, top: 0, right: 0, bottom: 0 } },
      verticalFovRadians: 48 * Math.PI / 180,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    });
    expect(framing.distance).toBeGreaterThan(0);
    expect(framing.targetOffset.x).toBeCloseTo(0);
    expect(framing.targetOffset.y).toBeCloseTo(0);
    expect(framing.targetOffset.z).toBeCloseTo(0);
  });

  it('rejects empty bounds and invalid camera dimensions', () => {
    expect(() => calculateGalleryCameraFraming({
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
      viewport: desktop,
      verticalFovRadians: 48 * Math.PI / 180,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    })).toThrow(/bounds/i);
    expect(() => calculateGalleryCameraFraming({
      bounds: standingBounds,
      viewport: { ...desktop, width: 0 },
      verticalFovRadians: 48 * Math.PI / 180,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    })).toThrow(/viewport/i);
    expect(() => calculateGalleryCameraFraming({
      bounds: standingBounds,
      viewport: desktop,
      verticalFovRadians: Math.PI,
      azimuthRadians: 0,
      elevationRadians: 0.08,
      zoom: 1,
      occupancy: 0.68
    })).toThrow(/FOV/i);
  });
});
