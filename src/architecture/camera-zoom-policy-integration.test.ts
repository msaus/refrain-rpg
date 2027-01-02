import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const mainSource = readFileSync(resolve(process.cwd(), 'src/main.ts'), 'utf8');

describe('Camera Zoom composition-root policy', () => {
  it('uses the public Camera Zoom clamp in the runtime setter', () => {
    const cameraZoomImport = mainSource.match(
      /import\s*\{([^}]+)\}\s*from\s*['"]\.\/ui\/camera-zoom['"]/
    );
    expect(cameraZoomImport?.[1]).toMatch(/\bclampCameraZoom\b/);
    expect(mainSource).toContain('cameraZoom = clampCameraZoom(value);');
  });

  it('does not duplicate the feature-owned zoom bounds in the composition root', () => {
    expect(mainSource).not.toMatch(/const MIN_CAMERA_ZOOM\s*=\s*0\.35/);
    expect(mainSource).not.toMatch(/const MAX_CAMERA_ZOOM\s*=\s*2\.5/);
    expect(mainSource).not.toContain(
      'cameraZoom = THREE.MathUtils.clamp(value, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM);'
    );
  });
});
