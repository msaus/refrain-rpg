import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { summarizeBenchmarkRuns } from './summarize-terrain-shadow-benchmark.mjs';

test('summarizes paired terrain-shadow samples with median, p95 and deltas', () => {
  const runs = [
    { mode: 'caster-on', repetition: 1, samples: [10, 20, 30, 40] },
    { mode: 'caster-off', repetition: 1, samples: [8, 16, 24, 32] }
  ];
  const result = summarizeBenchmarkRuns(runs);
  assert.equal(result.modes['caster-on'].median, 25);
  assert.equal(result.modes['caster-off'].median, 20);
  assert.equal(result.modes['caster-on'].p95, 40);
  assert.equal(result.modes['caster-off'].p95, 32);
  assert.equal(result.delta.median, -5);
  assert.equal(result.delta.percent, -20);
});

test('rejects incomplete or non-finite benchmark samples', () => {
  assert.throws(() => summarizeBenchmarkRuns([
    { mode: 'caster-on', repetition: 1, samples: [10, Number.NaN] },
    { mode: 'caster-off', repetition: 1, samples: [8, 9] }
  ]), /finite/);
  assert.throws(() => summarizeBenchmarkRuns([
    { mode: 'caster-on', repetition: 1, samples: [10] }
  ]), /both modes/);
});

test('uploads terrain benchmark evidence from a non-hidden directory', async () => {
  const workflow = await readFile(
    new URL('../../.github/workflows/terrain-shadow-ab-benchmark.yml', import.meta.url),
    'utf8'
  );

  assert.match(workflow, /mkdir -p benchmark-output/);
  assert.match(workflow, /path: benchmark-output\//);
  assert.doesNotMatch(workflow, /\.benchmark-output/);
});
