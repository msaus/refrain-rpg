import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const temporary = [];
async function tempDir() { const dir = await mkdtemp(path.join(os.tmpdir(), 'refrain-ci-')); temporary.push(dir); return dir; }
test.afterEach(async () => Promise.all(temporary.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))));
test('GHCR action keeps automatic removal and adds scoped cleanup plus resource snapshots', async () => {
  const action = await readFile(path.join(root, '.github/actions/ghcr-e2e-consumer/action.yml'), 'utf8');
  for (const value of ['docker run --rm', '--name "$container_name"', 'cleanup-ghcr-container.sh "$container_name"', '--label host-before-container', '--label container-before-test', '--label container-after-test', '--label host-after-container', '.ci-diagnostics/']) assert.ok(action.includes(value), 'missing: ' + value);
  assert.doesNotMatch(action, /docker system prune|pkill|killall/);
});
test('cleanup helper removes only the named container', async () => {
  const dir = await tempDir(), bin = path.join(dir, 'bin'), log = path.join(dir, 'docker.log');
  await mkdir(bin);
  await writeFile(path.join(bin, 'docker'), '#!/usr/bin/env bash\nprintf "%s\\n" "$*" >> "$DOCKER_LOG"\n[[ "$1 $2" == "container inspect" ]]\n', { mode: 0o755 });
  const result = spawnSync('bash', [path.join(root, 'scripts/ci/cleanup-ghcr-container.sh'), 'only-this-container'], { encoding: 'utf8', env: { ...process.env, PATH: bin + ':' + process.env.PATH, DOCKER_LOG: log } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(await readFile(log, 'utf8'), 'container inspect only-this-container\ncontainer rm --force only-this-container\n');
});
test('resource collector records memory, swap, cgroup and pressure and tolerates missing files', async () => {
  const dir = await tempDir(), proc = path.join(dir, 'proc'), cgroup = path.join(dir, 'cgroup');
  await mkdir(path.join(proc, 'pressure'), { recursive: true }); await mkdir(cgroup);
  await writeFile(path.join(proc, 'meminfo'), 'MemTotal: 8192 kB\nMemAvailable: 4096 kB\nSwapTotal: 2048 kB\nSwapFree: 1536 kB\n');
  await writeFile(path.join(proc, 'vmstat'), 'pswpin 11\npswpout 22\noom_kill 0\n');
  await writeFile(path.join(proc, 'pressure/memory'), 'some avg10=0.10 avg60=0.20 avg300=0.30 total=10\n');
  await writeFile(path.join(proc, 'pressure/cpu'), 'some avg10=1.10 avg60=1.20 avg300=1.30 total=20\n');
  await writeFile(path.join(cgroup, 'memory.current'), '123456\n'); await writeFile(path.join(cgroup, 'memory.max'), '987654\n');
  await writeFile(path.join(cgroup, 'memory.events'), 'oom 0\noom_kill 0\n'); await writeFile(path.join(cgroup, 'memory.swap.current'), '4096\n');
  const script = path.join(root, 'scripts/ci/collect-runner-resources.mjs');
  const run = spawnSync('node', [script, '--label', 'test', '--proc-root', proc, '--cgroup-root', cgroup], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr); const snapshot = JSON.parse(run.stdout);
  assert.deepEqual(snapshot.memory, { memTotalKb: 8192, memAvailableKb: 4096, swapTotalKb: 2048, swapFreeKb: 1536, pswpin: 11, pswpout: 22, oom_kill: 0 });
  assert.equal(snapshot.cgroup.memoryCurrentBytes, '123456'); assert.equal(snapshot.cgroup.memoryMaxBytes, '987654');
  assert.equal(snapshot.cgroup.memoryEvents, 'oom 0\noom_kill 0'); assert.equal(snapshot.cgroup.memorySwapCurrentBytes, '4096');
  assert.match(snapshot.pressure.memory, /avg10=0.10/); assert.match(snapshot.pressure.cpu, /avg10=1.10/);
  const missing = spawnSync('node', [script, '--label', 'empty', '--proc-root', path.join(dir, 'missing-proc'), '--cgroup-root', path.join(dir, 'missing-cgroup')], { encoding: 'utf8' });
  assert.equal(missing.status, 0, missing.stderr); const empty = JSON.parse(missing.stdout);
  assert.deepEqual(empty.memory, {}); assert.deepEqual(empty.pressure, {}); assert.deepEqual(empty.cgroup, {});
});
