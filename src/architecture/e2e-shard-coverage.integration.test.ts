import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateE2EShardCoverage, type E2EShardManifest } from './e2e-shard-coverage';

interface CIShardManifest {
  testTitles: string[];
  browserAssignments: Array<{ title: string; chromiumShard: string; webkitShard: string }>;
  visualReviewTests: Array<{ title: string; shard: string; characterIds: string[]; capturesControls: boolean }>;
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
    expect(actualTitles).toHaveLength(manifest.testTitles.length);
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
    })).filter((test) => test.tags.length > 0);
    expect(taggedTests).toHaveLength(manifest.browserAssignments.length);
    const visualTitles = manifest.visualReviewTests.map((test) => test.title);
    const expectedBrowserTitles = manifest.testTitles.filter((title) => !visualTitles.includes(title)).sort();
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

    const visualJobStart = workflowSource.indexOf('  visual-review:\n');
    expect(visualJobStart).toBeGreaterThanOrEqual(0);
    const nextJobMatch = /^  [A-Za-z0-9_-]+:/gm;
    nextJobMatch.lastIndex = visualJobStart + '  visual-review:'.length;
    const nextJob = nextJobMatch.exec(workflowSource);
    const visualJob = workflowSource.slice(visualJobStart, nextJob?.index ?? workflowSource.length);
    const actualVisualGroups = [...visualJob.matchAll(/- shard: (\d+)\s+grep: '(@visual-\d{2})'/g)]
      .map((match) => ({ shard: Number(match[1]), grep: match[2] }));
    const expectedVisualGroups = manifest.visualReviewTests.map((test) => ({
      shard: Number(test.shard),
      grep: `@visual-${test.shard}`
    }));
    expect(actualVisualGroups).toEqual(expectedVisualGroups);
    expect(visualJob).toContain('--grep "${{ matrix.grep }}"');
    expect(visualJob).toContain('character-gallery-review-chromium-desktop-shard-${{ matrix.shard }}');
  });


  it('assigns each visual review test to its exact character group', () => {
    const testHeader = /\btest\s*\(\s*(['"])(.*?)\1\s*,\s*\{\s*tag:\s*\[([^\]]*)\]\s*\}\s*,/g;
    const declarations = [...smokeSource.matchAll(testHeader)].map((match) => {
      const start = match.index ?? 0;
      const bodyStart = start + match[0].length;
      const nextTest = smokeSource.indexOf('\ntest(', bodyStart);
      return {
        title: match[2],
        tags: [...match[3].matchAll(/['"](@visual-\d{2})['"]/g)].map((tag) => tag[1]),
        body: smokeSource.slice(bodyStart, nextTest < 0 ? undefined : nextTest)
      };
    });
    const visualDeclarations = declarations.filter((test) => test.tags.some((tag) => tag.startsWith('@visual-')));
    expect(visualDeclarations).toHaveLength(manifest.visualReviewTests.length);
    expect(visualDeclarations.map((test) => test.title).sort())
      .toEqual(manifest.visualReviewTests.map((test) => test.title).sort());

    for (const expected of manifest.visualReviewTests) {
      const declaration = visualDeclarations.find((test) => test.title === expected.title);
      expect(declaration, expected.title).toBeDefined();
      expect(declaration!.tags).toEqual([`@visual-${expected.shard}`]);
      const ids = expected.characterIds.map((id) => `'${id}'`).join(', ');
      expect(declaration!.body).toContain(
        `captureCharacterGalleryReviewGroup(page, testInfo, [${ids}], ${expected.capturesControls})`
      );
    }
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
