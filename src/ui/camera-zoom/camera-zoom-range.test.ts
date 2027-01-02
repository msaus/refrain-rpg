import { describe, expect, it } from 'vitest';
import { clampCameraZoom } from './index';

describe('clampCameraZoom', () => {
  it('clamps values below the supported minimum', () => {
    expect(clampCameraZoom(-1)).toBe(0.35);
    expect(clampCameraZoom(0)).toBe(0.35);
  });

  it('clamps values above the supported maximum', () => {
    expect(clampCameraZoom(3)).toBe(2.5);
    expect(clampCameraZoom(10)).toBe(2.5);
  });

  it('preserves the exact supported boundaries', () => {
    expect(clampCameraZoom(0.35)).toBe(0.35);
    expect(clampCameraZoom(2.5)).toBe(2.5);
  });

  it('preserves decimal values already inside the supported range', () => {
    expect(clampCameraZoom(0.72)).toBe(0.72);
    expect(clampCameraZoom(1.23)).toBe(1.23);
  });

  it('preserves NaN and clamps infinite values using the existing Math clamp semantics', () => {
    expect(clampCameraZoom(Number.NaN)).toBeNaN();
    expect(clampCameraZoom(Number.POSITIVE_INFINITY)).toBe(2.5);
    expect(clampCameraZoom(Number.NEGATIVE_INFINITY)).toBe(0.35);
  });
});
