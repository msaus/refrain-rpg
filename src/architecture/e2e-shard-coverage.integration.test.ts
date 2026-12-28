import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateE2EShardCoverage, type E2EShardManifest } from './e2e-shard-coverage';

interface CIShardManifest {
  testTitles: string[];
  browserAssignments: Array<{ title: string; chromiumShard: string; webkitShard: string }>;
  visualReviewTitle: string;
  plannedWorkflowGroups: E2EShardManifest['workflowGroups'];
  workflowGroups: Array<{
    project: 'chromium-desktop' | 'webkit-mobile';
    shard: number;
    shardTotal: number;
  }>;
  visualGroups: Array<{
    shard: string;
    characterIds: string[];
  }>;
}

const root = process.cwd();
const smokeSource = readFileSync(resolve(root, 'e2e/smoke.spec.ts'), 'utf8');
const workflowSource = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8');
const manifest = JSON.parse(
  readFileSync(resolve(root, 'e2e/ci-shard-groups.json'), 'utf8')
) as CIShardManifest;

describe('CI shard manifest integration', () => {
  it('covers every actual smoke test title exactly once', () => {
    const actualTitles = [...smokeSource.matchAll(/\btest\s*\(\s*(['"])(.*?)\1/g)]
      .map((match) => match[2]);
    expect(actualTitles).toHaveLength(26);
    expect(new Set(manifest.testTitles).size).toBe(manifest.testTitles.length);
    expect(manifest.testTitles).toHaveLength(actualTitles.length);
    expect([...manifest.testTitles].sort()).toEqual([...actualTitles].sort());
  });

  it('assigns every browser test exactly one weighted group per browser', () => {
    const taggedTests = [...smokeSource.matchAll(
      /\btest\s*\(\s*(['"])(.*?)\1\s*,\s*\{\s*tag:\s*\[([^\]]*)\]\s*\}\s*,/g
    )].map((match) => ({
      title: match[2],
      tags: [...match[3].matchAll(/['"](@(?:chromium|webkit)-\d{2})['"]/g)].map((tag) => tag[1])
    }));
    expect(taggedTests).toHaveLength(manifest.browserAssignments.length);
    const expectedBrowserTitles = manifest.testTitles.filter((title) => title !== manifest.visualReviewTitle).sort();
    expect(manifest.browserAssignments.map((assignment) => assignment.title).sort()).toEqual(expectedBrowserTitles);
    expect(taggedTests.map((test) => test.title).sort()).toEqual(expectedBrowserTitles);
    for (const assignment of manifest.browserAssignments) {
      const declaration = taggedTests.find((test) => test.title === assignment.title);
      expect(declaration, assignment.title).toBeDefined();
      expect(declaration!.tags).toEqual([
        `@chromium-${assignment.chromiumShard}`,
        `@webkit-${assignment.webkitShard}`
      ]);
    }
  });

  it('passes the pure coverage validator with the planned weighted groups', () => {
    const errors = validateE2EShardCoverage({
      tests: manifest.browserAssignments,
      visualGroups: manifest.visualGroups,
      workflowGroups: manifest.plannedWorkflowGroups
    });
    expect(errors).toEqual([]);
  });

  it('matches the declared browser groups to the actual GitHub Actions matrix', () => {
    const actualGroups = [...workflowSource.matchAll(
      /- project: (chromium-desktop|webkit-mobile)\s+browser: (?:chromium|webkit)\s+shard: (\d+)\s+shard_total: (\d+)/g
    )].map((match) => ({
      project: match[1] as 'chromium-desktop' | 'webkit-mobile',
      shard: Number(match[2]),
      shardTotal: Number(match[3])
    }));
    const byGroup = (a: typeof actualGroups, b: typeof actualGroups) => {
      const actual = a.map((group) => `${group.project}:${group.shard}/${group.shardTotal}`).sort();
      const expected = b.map((group) => `${group.project}:${group.shard}/${group.shardTotal}`).sort();
      expect(actual).toEqual(expected);
    };
    byGroup(manifest.workflowGroups, actualGroups);
    expect(workflowSource).toContain('  visual-review:');
  });

  it('partitions the seven required characters into non-empty visual groups exactly once', () => {
    const expected = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];
    const actual = manifest.visualGroups.flatMap((group) => group.characterIds);
    expect(manifest.visualGroups).toHaveLength(3);
    expect(manifest.visualGroups.every((group) => group.characterIds.length > 0)).toBe(true);
    expect(new Set(actual).size).toBe(expected.length);
    expect([...actual].sort()).toEqual([...expected].sort());
  });
});
