import { readFile, appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

function stats(values) {
  if (!values.length || values.some((value) => !Number.isFinite(value))) {
    throw new Error('benchmark samples must be non-empty and finite');
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { count: sorted.length, median, p95: sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] };
}

export function summarizeBenchmarkRuns(runs) {
  if (!Array.isArray(runs) || !runs.length) throw new Error('benchmark runs are required');
  const modes = {};
  for (const mode of ['caster-on', 'caster-off']) {
    const selected = runs.filter((run) => run.mode === mode);
    if (!selected.length) throw new Error('both modes are required');
    modes[mode] = stats(selected.flatMap((run) => run.samples));
  }
  const delta = modes['caster-off'].median - modes['caster-on'].median;
  return { modes, delta: { median: delta, percent: modes['caster-on'].median === 0 ? null : delta / modes['caster-on'].median * 100 } };
}

async function main() {
  const paths = process.argv.slice(2);
  if (paths.length !== 6) throw new Error('expected six benchmark JSON paths');
  const files = await Promise.all(paths.map(async (path) => JSON.parse(await readFile(path, 'utf8'))));
  if (new Set(files.map(file => file.commitSha)).size !== 1 || !files[0].commitSha) {
    throw new Error('all six measurements must use the same checked-out commit SHA');
  }
  if (new Set(files.map(file => file.userAgent)).size !== 1 ||
      new Set(files.map(file => JSON.stringify(file.viewport))).size !== 1) {
    throw new Error('browser user agent and viewport must remain identical across all measurements');
  }
  if (files.some(file => file.sampleCount !== 30 || file.samples?.length !== 30)) {
    throw new Error('each benchmark repetition must contain exactly 30 frame samples');
  }
  for (const mode of ['caster-on', 'caster-off']) {
    if (files.filter(file => file.mode === mode).length !== 3) {
      throw new Error('each caster mode must contain exactly three repetitions');
    }
  }
  for (let repetition = 1; repetition <= 3; repetition += 1) {
    for (const mode of ['caster-on', 'caster-off']) {
      const file = files.find(entry => entry.repetition === repetition && entry.mode === mode);
      if (!file) throw new Error(`missing repetition ${repetition} for ${mode}`);
      if (file.expectedCastShadow !== (mode === 'caster-on') || file.receiveShadow !== true) {
        throw new Error(`shadow-role assertion missing for repetition ${repetition} (${mode})`);
      }
      if (new Set(file.samples.map(sample => sample.frameIndex)).size !== 30) {
        throw new Error(`repetition ${repetition} (${mode}) contains duplicate frame samples`);
      }
    }
  }
  const metrics = [
    ['frame interval (ms)', s => s.lastInterval],
    ['render duration (ms)', s => s.renderDuration],
    ['callback duration (ms)', s => s.callbackDuration],
    ['movement update duration (ms)', s => s.movementUpdateDuration],
    ['renderer calls', s => s.rendererInfo.render.calls],
    ['renderer triangles', s => s.rendererInfo.render.triangles],
    ['renderer points', s => s.rendererInfo.render.points],
    ['renderer lines', s => s.rendererInfo.render.lines],
    ['renderer geometries', s => s.rendererInfo.memory.geometries],
    ['renderer textures', s => s.rendererInfo.memory.textures]
  ];
  const lines = [
    '## Terrain shadow A/B benchmark', '',
    `Benchmark commit: ${files[0].commitSha}`,
    'Same commit, same WebKit runner, three paired repetitions; 30 distinct frames per run.',
    'Pair order: on/off, off/on, on/off.', '',
    '| Metric | Caster on median / p95 | Caster off median / p95 | Median delta | Delta % |',
    '|---|---:|---:|---:|---:|'
  ];
  for (const [label, pick] of metrics) {
    const summary = summarizeBenchmarkRuns(files.map(file => ({
      mode: file.mode, repetition: file.repetition, samples: file.samples.map(pick)
    })));
    const on = summary.modes['caster-on'], off = summary.modes['caster-off'];
    const delta = off.median - on.median;
    lines.push(`| ${label} | ${on.median.toFixed(2)} / ${on.p95.toFixed(2)} | ${off.median.toFixed(2)} / ${off.p95.toFixed(2)} | ${delta.toFixed(2)} | ${on.median === 0 ? 'n/a' : (delta / on.median * 100).toFixed(1) + '%'} |`);
  }
  lines.push('', 'Negative delta means caster-off is lower. Review raw JSON and screenshots before claiming visual equivalence.', '');
  const output = lines.join('\n');
  process.stdout.write(output);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, output, 'utf8');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
}
