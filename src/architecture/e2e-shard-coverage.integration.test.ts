import { existsSync, readFileSync } from 'node:fs';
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
const manualBenchmarkPath = resolve(root, 'e2e/terrain-shadow-benchmark.spec.ts');
const manualBenchmarkSource = existsSync(manualBenchmarkPath)
  ? readFileSync(manualBenchmarkPath, 'utf8')
  : '';
const manualBenchmarkWorkflow = readFileSync(
  resolve(root, '.github/workflows/terrain-shadow-ab-benchmark.yml'),
  'utf8'
);

function getSmokeTestBlock(title: string): string {
  const start = smokeSource.indexOf("test('" + title + "'");
  if (start < 0) return '';
  const next = smokeSource.indexOf('\ntest(', start + 5);
  return smokeSource.slice(start, next < 0 ? undefined : next);
}

function getSmokeTestBlocks(): Array<{ title: string; body: string }> {
  const headers = [...smokeSource.matchAll(/\btest\s*\(\s*(['"])(.*?)\1/g)];
  return headers.map((match) => {
    const start = match.index ?? 0;
    const end = smokeSource.indexOf('\ntest(', start + match[0].length);
    return {
      title: match[2],
      body: smokeSource.slice(start, end < 0 ? undefined : end)
    };
  });
}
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

  it('keeps the manual terrain-shadow benchmark out of regular browser shard coverage', () => {
    const title = 'terrain shadow benchmark records 30 distinct WebKit frames for the selected caster mode';
    expect(smokeSource).not.toContain("test('" + title + "'");
    expect(manifest.testTitles).not.toContain(title);
    expect(manifest.browserAssignments.some((assignment) => assignment.title === title)).toBe(false);
    expect(existsSync(manualBenchmarkPath)).toBe(true);
    expect(manualBenchmarkSource).toContain("test('" + title + "'");
    const declaration = manualBenchmarkSource.match(
      /\btest\s*\(\s*(['"])(.*?)\1\s*,\s*\{\s*tag:\s*\[([^\]]*)\]\s*\}\s*,/
    );
    expect(declaration?.[2]).toBe(title);
    expect(declaration?.[3]).toContain('@terrain-shadow-benchmark');
    expect(declaration?.[3]).not.toMatch(/@(?:chromium|webkit)-\d{2}/);
    expect(manualBenchmarkSource).toContain("test.skip(process.env.TERRAIN_SHADOW_BENCHMARK !== '1'");
  });

  it('keeps the manual terrain-shadow workflow on its dedicated WebKit spec and all paired repetitions', () => {
    expect(manualBenchmarkWorkflow).toContain(
      "npx playwright test e2e/terrain-shadow-benchmark.spec.ts --project=webkit-mobile --grep '@terrain-shadow-benchmark' --workers=1"
    );
    expect(manualBenchmarkWorkflow).toContain('TERRAIN_SHADOW_BENCHMARK=1');
    for (const run of [
      'run_mode caster-on 1 true',
      'run_mode caster-off 1 false',
      'run_mode caster-off 2 false',
      'run_mode caster-on 2 true',
      'run_mode caster-on 3 true',
      'run_mode caster-off 3 false'
    ]) {
      expect(manualBenchmarkWorkflow).toContain(run);
    }
  });

  it('keeps the DPR=1 diagnostic focused on actual canvas dimensions', () => {
    const dprTest = getSmokeTestBlock('DPR=1 diagnostic run repeats the northward movement sequence');
    expect(dprTest).not.toBe('');
    expect(dprTest).toContain('diagnostic.canvas.width).toBe(diagnostic.viewport.width)');
    expect(dprTest).toContain('diagnostic.canvas.height).toBe(diagnostic.viewport.height)');
    expect(dprTest).toContain("testInfo.attach('dpr-1-frame-diagnostics'");
    for (const duplicateMovement of ['pointerdown', 'pointerup', 'heldDirections', 'moved', 'initialZ']) {
      expect(dprTest).not.toContain(duplicateMovement);
    }
    const movementTitle = 'holding the up direction moves the player north';
    expect(smokeSource).toContain("test('" + movementTitle + "'");
    expect(manifest.browserAssignments.find((assignment) => assignment.title === movementTitle))
      .toMatchObject({ chromiumShard: '09', webkitShard: '02' });
  });

  it('checks gallery camera enabled state only in the dedicated camera-controls test', () => {
    const otherTitles = [
      'character gallery zoom-in changes the actual camera distance',
      'character gallery view presets issue distinct camera requests and settle',
      'character gallery animation previews and character switching preserve gameplay state'
    ];
    for (const title of otherTitles) {
      const block = getSmokeTestBlock(title);
      expect(block, title).not.toContain('galleryCameraControlsEnabled');
      expect(block, title).toContain("await expect(page.locator('#character-gallery')).toBeHidden();");
    }
    const stateConsumers = getSmokeTestBlocks()
      .filter((declaration) => declaration.body.includes('galleryCameraControlsEnabled'))
      .map((declaration) => declaration.title);
    expect(stateConsumers).toEqual(['gallery camera controls are enabled only while the gallery is open']);
  });

});
