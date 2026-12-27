import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';

describe('Khronos glTF validation', () => {
  it('validates all seven bundled party GLBs and emits issue counts', () => {
    const result = spawnSync(process.execPath, ['scripts/validate-gltf-assets.mjs'], {
      encoding: 'utf8'
    });
    expect(result.status, result.stderr || result.stdout).toBe(0);
    const reports = JSON.parse(result.stdout.slice(result.stdout.indexOf('{')));
    expect(reports.assets.map((asset: { id: string }) => asset.id)).toEqual([
      'leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'
    ]);
    for (const asset of reports.assets) {
      expect(asset.errors, asset.id).toBe(0);
      expect(asset.warnings, asset.id).toBeGreaterThanOrEqual(0);
      expect(asset.infos, asset.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('returns a non-zero exit code when an asset cannot be read', () => {
    const result = spawnSync(process.execPath, ['scripts/validate-gltf-assets.mjs', '--asset', 'missing.glb'], {
      encoding: 'utf8'
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('missing.glb');
  });
});
