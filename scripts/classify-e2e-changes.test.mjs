import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyChangedPaths } from './classify-e2e-changes.mjs';

test('runtime source and browser assets run core and browser suites', () => {
  for (const path of [
    'src/main.ts',
    'src/game/character/runtime.ts',
    'src/ui/gallery.ts',
    'src/style.css',
    'index.html',
    'public/assets/characters/leon.glb',
    'playwright.config.ts',
    'e2e/smoke.spec.ts',
    'vite.config.ts',
    'wrangler.jsonc',
    '.github/workflows/ci.yml',
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), { runCore: true, runE2E: true }, path);
  }
});

test('architecture-only changes retain core checks but skip browser suites', () => {
  assert.deepEqual(classifyChangedPaths([
    'src/architecture/dependency-boundaries.test.ts',
    'src/architecture/e2e-shard-coverage.ts',
    '.github/workflows/cloudflare-preview.yml',
    'docs/architecture.md'
  ]), { runCore: true, runE2E: false });
});

test('documentation-only changes skip both suites', () => {
  assert.deepEqual(classifyChangedPaths([
    'README.md',
    'docs/superpowers/plans/example.md'
  ]), { runCore: false, runE2E: false });
});

test('unrelated workflows retain core checks but skip browser suites', () => {
  assert.deepEqual(classifyChangedPaths([
    '.github/workflows/deploy.yml'
  ]), { runCore: true, runE2E: false });
});

test('package and runtime asset tooling changes run browser suites', () => {
  for (const path of [
    'package.json',
    'package-lock.json',
    'scripts/copy-basis-transcoder.mjs',
    'scripts/validate-character-assets.mjs',
    'scripts/combine-character-animations.mjs'
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), { runCore: true, runE2E: true }, path);
  }
});

test('type, test, and architecture support changes run core checks only', () => {
  for (const path of [
    'tsconfig.app.json',
    'vitest.config.ts',
    'src/architecture/dependency-boundaries.test.ts',
    'scripts/report-npm-audit.mjs',
    '.github/workflows/ci.yml'
  ]) {
    assert.deepEqual(classifyChangedPaths([path]), { runCore: true, runE2E: false }, path);
  }
});

test('mixed changes enable browser suites if any runtime input changes', () => {
  assert.deepEqual(classifyChangedPaths([
    'src/architecture/dependency-boundaries.test.ts',
    'src/game/model-bounds.ts'
  ]), { runCore: true, runE2E: true });
});
