import { describe, expect, it } from 'vitest';
import { inspectPartyCharacterAssets } from './inspect-character-assets.mjs';

describe('party character GLB inspection', () => {
  it('reports all seven assets and distinguishes humanoid rigs from static Gear', async () => {
    const reports = await inspectPartyCharacterAssets();
    expect(reports.map((report) => report.id)).toEqual([
      'leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'
    ]);
    for (const report of reports) {
      expect(report.fileSizeBytes, report.id).toBeGreaterThan(0);
      expect(report.sceneCount, report.id).toBeGreaterThan(0);
      expect(report.meshCount, report.id).toBeGreaterThan(0);
      expect(report.materialCount, report.id).toBeGreaterThan(0);
    }
    const gear = reports.find((report) => report.id === 'gear');
    expect(gear?.rigType).toBe('static');
    expect(gear?.animationNames).toEqual([]);
    for (const report of reports.filter((entry) => entry.id !== 'gear')) {
      expect(report.rigType, report.id).toBe('humanoid');
      expect(report.animationNames, report.id).toEqual([
        'Idle', 'Walk', 'Run', 'Attack', 'Damage', 'Victory'
      ]);
    }
  });
});
