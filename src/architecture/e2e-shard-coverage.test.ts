import { describe, expect, it } from 'vitest';
import { validateE2EShardCoverage, type E2EShardManifest } from './e2e-shard-coverage';

const validManifest: E2EShardManifest = {
  tests: [
    { title: 'keyboard movement', chromiumShard: '01', webkitShard: '01' },
    { title: 'gallery camera', chromiumShard: '02', webkitShard: '02' }
  ],
  visualGroups: [
    { shard: '01', characterIds: ['leon', 'seria', 'rize'] },
    { shard: '02', characterIds: ['gran', 'gear'] },
    { shard: '03', characterIds: ['asha', 'zelevan'] }
  ],
  workflowGroups: [
    { project: 'chromium-desktop', shard: '01' },
    { project: 'chromium-desktop', shard: '02' },
    { project: 'webkit-mobile', shard: '01' },
    { project: 'webkit-mobile', shard: '02' },
    { project: 'visual-review', shard: '01' },
    { project: 'visual-review', shard: '02' },
    { project: 'visual-review', shard: '03' }
  ]
};

describe('validateE2EShardCoverage', () => {
  it('accepts complete, non-overlapping browser and visual groups', () => {
    expect(validateE2EShardCoverage(validManifest)).toEqual([]);
  });

  it('reports duplicate test titles and missing browser workflow groups', () => {
    const manifest: E2EShardManifest = {
      ...validManifest,
      tests: [
        ...validManifest.tests,
        { title: 'keyboard movement', chromiumShard: '03', webkitShard: '01' }
      ],
      workflowGroups: validManifest.workflowGroups.filter(
        (group) => !(group.project === 'chromium-desktop' && group.shard === '02')
      )
    };

    expect(validateE2EShardCoverage(manifest)).toEqual(expect.arrayContaining([
      expect.stringContaining('duplicate test title'),
      expect.stringContaining('chromium-desktop shard 02')
    ]));
  });

  it('rejects tests with missing or unknown browser shard assignments', () => {
    const manifest: E2EShardManifest = {
      ...validManifest,
      tests: [
        { title: 'keyboard movement', chromiumShard: '', webkitShard: '99' }
      ]
    };

    expect(validateE2EShardCoverage(manifest)).toEqual(expect.arrayContaining([
      expect.stringContaining('missing chromium shard'),
      expect.stringContaining('webkit-mobile shard 99')
    ]));
  });

  it('requires the seven character IDs exactly once across visual groups', () => {
    const manifest: E2EShardManifest = {
      ...validManifest,
      visualGroups: [
        { shard: '01', characterIds: ['leon', 'seria', 'rize'] },
        { shard: '02', characterIds: ['gran', 'gear'] },
        { shard: '03', characterIds: ['asha', 'leon'] }
      ]
    };

    expect(validateE2EShardCoverage(manifest)).toEqual(expect.arrayContaining([
      expect.stringContaining('duplicate visual character leon'),
      expect.stringContaining('missing visual character zelevan')
    ]));
  });

  it('rejects empty visual groups and workflow groups without assigned tests', () => {
    const manifest: E2EShardManifest = {
      ...validManifest,
      tests: [{ title: 'keyboard movement', chromiumShard: '01', webkitShard: '01' }],
      visualGroups: [
        { shard: '01', characterIds: ['leon', 'seria', 'rize'] },
        { shard: '02', characterIds: ['gran', 'gear'] },
        { shard: '03', characterIds: ['asha', 'zelevan'] },
        { shard: '04', characterIds: [] }
      ],
      workflowGroups: [
        { project: 'chromium-desktop', shard: '01' },
        { project: 'chromium-desktop', shard: '02' },
        { project: 'webkit-mobile', shard: '01' },
        { project: 'webkit-mobile', shard: '02' },
        { project: 'visual-review', shard: '01' },
        { project: 'visual-review', shard: '02' },
        { project: 'visual-review', shard: '03' },
        { project: 'visual-review', shard: '04' }
      ]
    };

    expect(validateE2EShardCoverage(manifest)).toEqual(expect.arrayContaining([
      expect.stringContaining('empty visual group 04'),
      expect.stringContaining('chromium-desktop shard 02 has no tests'),
      expect.stringContaining('webkit-mobile shard 02 has no tests')
    ]));
  });
});
