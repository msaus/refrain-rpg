import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { classifyChangedPaths } from './classify-e2e-changes.mjs';

test('runtime source and browser assets run core and browser suites', () => {
  for (const path of [
    'src/main.ts',
    'src/game/character/runtime.ts',
    'src/ui/character-gallery/controls.ts',
    'src/style.css',
    'index.html',
    'public/assets/characters/leon.glb',
    'playwright.config.ts',
    'e2e/smoke.spec.ts',
    'vite.config.ts',
    'wrangler.jsonc',
    '.github/workflows/ci.yml',
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), {
      runCore: true,
      runE2E: true,
      runVisualReview: true
    }, path);
  }
});

test('architecture-only changes retain core checks but skip browser suites', () => {
  assert.deepEqual(classifyChangedPaths([
    'src/architecture/dependency-boundaries.test.ts',
    'src/architecture/e2e-shard-coverage.ts',
    '.github/workflows/cloudflare-preview.yml',
    'docs/architecture.md'
  ]), { runCore: true, runE2E: false, runVisualReview: false });
});

test('documentation-only changes skip all verification suites', () => {
  assert.deepEqual(classifyChangedPaths([
    'README.md',
    'docs/superpowers/plans/example.md'
  ]), { runCore: false, runE2E: false, runVisualReview: false });
});

test('unrelated workflows retain core checks but skip browser suites', () => {
  assert.deepEqual(classifyChangedPaths([
    '.github/workflows/deploy.yml'
  ]), { runCore: true, runE2E: false, runVisualReview: false });
});

test('package and runtime asset tooling changes run browser and visual review suites', () => {
  for (const path of [
    'package.json',
    'package-lock.json',
    'scripts/copy-basis-transcoder.mjs',
    'scripts/validate-character-assets.mjs',
    'scripts/combine-character-animations.mjs'
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), {
      runCore: true,
      runE2E: true,
      runVisualReview: true
    }, path);
  }
});

test('type, test, and architecture support changes run core checks only', () => {
  for (const path of [
    'tsconfig.app.json',
    'vitest.config.ts',
    'src/architecture/dependency-boundaries.test.ts',
    'scripts/report-npm-audit.mjs',
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), {
      runCore: true,
      runE2E: false,
      runVisualReview: false
    }, path);
  }
});

test('mixed changes enable browser and visual review suites if any visual runtime input changes', () => {
  assert.deepEqual(classifyChangedPaths([
    'src/architecture/dependency-boundaries.test.ts',
    'src/game/model-bounds.ts'
  ]), { runCore: true, runE2E: true, runVisualReview: true });
});

test('visual-sensitive paths trigger visual review and browser suites', () => {
  for (const path of [
    'src/main.ts',
    'src/game/character/motion.ts',
    'src/game/party/party-models.ts',
    'src/game/asset-component.ts',
    'src/game/model-bounds.ts',
    'src/game/asset-manager.ts',
    'src/game/scene-lifecycle.ts',
    'src/app/bootstrap/create-game-renderer.ts',
    'src/app/bootstrap/renderer-context-lifecycle.ts',
    'src/app/composition/create-character-gallery-ui.ts',
    'src/app/composition/create-game-ui.ts',
    'src/ui/game-controls/game-controls.ts',
    'src/ui/character-gallery/controls.ts',
    'src/ui/camera-zoom/camera-zoom-range.ts',
    'public/assets/characters/leon.glb',
    'e2e/smoke.spec.ts',
    'playwright.config.ts',
    '.github/actions/run-playwright-in-runtime/action.yml',
    '.github/ci/playwright-runtime.Dockerfile'
  ]) {
    const result = classifyChangedPaths([path]);
    assert.equal(result.runCore, true, path);
    assert.equal(result.runE2E, true, path);
    assert.equal(result.runVisualReview, true, path);
  }
});

test('gameplay-only changes keep browser E2E but skip unrelated character gallery visual review', () => {
  for (const path of [
    'src/game/world/chapter-interaction/resolve.ts',
    'src/game/world/props/world-props.ts',
    'src/game/battle/battle-ai.ts',
    'src/ui/narrative/dialogue-panel.ts',
    'src/ui/hud/hud-panel.ts'
  ]) {
    const result = classifyChangedPaths([path]);
    assert.equal(result.runCore, true, path);
    assert.equal(result.runE2E, true, path);
    assert.equal(result.runVisualReview, false, path);
  }
});

test('pull request CI includes stacked pull requests targeting non-main branches', () => {
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const lines = workflow.split('\n');
  const eventStart = lines.indexOf('  pull_request:');

  assert.notEqual(eventStart, -1, 'CI workflow must define a pull_request event');
  const eventLines = [];
  for (const line of lines.slice(eventStart + 1)) {
    if (/^  [A-Za-z0-9_-]+:/.test(line)) break;
    eventLines.push(line);
  }
  assert.equal(
    eventLines.some((line) => line.trimStart().startsWith('branches:')),
    false,
    'pull_request must not restrict base branches'
  );
});

test('push CI remains restricted to main', () => {
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const lines = workflow.split('\n');
  const eventStart = lines.indexOf('  push:');

  assert.notEqual(eventStart, -1, 'CI workflow must define a push event');
  const eventLines = [];
  for (const line of lines.slice(eventStart + 1)) {
    if (/^  [A-Za-z0-9_-]+:/.test(line)) break;
    eventLines.push(line);
  }
  assert.ok(eventLines.some((line) => line.trim() === 'branches: [main]'));
});
