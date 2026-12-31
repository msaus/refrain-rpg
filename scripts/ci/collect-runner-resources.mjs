import { appendFile, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

async function readOptional(file) { try { return (await readFile(file, 'utf8')).trim(); } catch { return undefined; } }
async function first(paths) { for (const file of paths) { const value = await readOptional(file); if (value !== undefined) return value; } }
function parseArgs(args) {
  const options = { label: 'snapshot', procRoot: '/proc', cgroupRoot: '/sys/fs/cgroup' };
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i], value = args[i + 1];
    if (!value || value.startsWith('--')) throw new Error('Missing value for ' + key);
    if (key === '--label') options.label = value;
    else if (key === '--proc-root') options.procRoot = value;
    else if (key === '--cgroup-root') options.cgroupRoot = value;
    else if (key === '--output') options.output = value;
    else throw new Error('Unknown argument: ' + key);
  }
  return options;
}
export async function collectRunnerResources(options = {}) {
  const procRoot = options.procRoot || '/proc', cgroupRoot = options.cgroupRoot || '/sys/fs/cgroup';
  const [memInfo, vmStat, load, memoryPressure, cpuPressure, ioPressure, membership] = await Promise.all([
    readOptional(path.join(procRoot, 'meminfo')), readOptional(path.join(procRoot, 'vmstat')),
    readOptional(path.join(procRoot, 'loadavg')), readOptional(path.join(procRoot, 'pressure/memory')),
    readOptional(path.join(procRoot, 'pressure/cpu')), readOptional(path.join(procRoot, 'pressure/io')),
    readOptional(path.join(procRoot, 'self/cgroup'))
  ]);
  const memory = {};
  for (const line of (memInfo || '').split('\n')) {
    const match = /^(MemTotal|MemAvailable|SwapTotal|SwapFree):\s+(\d+)\s+kB$/.exec(line.trim());
    if (match) memory[match[1][0].toLowerCase() + match[1].slice(1) + 'Kb'] = Number(match[2]);
  }
  for (const line of (vmStat || '').split('\n')) {
    const match = /^(pswpin|pswpout|oom_kill)\s+(\d+)$/.exec(line.trim());
    if (match) memory[match[1]] = Number(match[2]);
  }
  const memberships = (membership || '').split('\n').map((line) => line.split(':'));
  const v2 = memberships.find(([id, controllers]) => id === '0' && controllers === '');
  const v1Memory = memberships.find(([, controllers]) => controllers && controllers.split(',').includes('memory'));
  const v1Cpu = memberships.find(([, controllers]) => controllers && controllers.split(',').includes('cpu'));
  const relative = (entry) => entry && entry[2] ? entry[2].replace(/^\/+/, '') : '';
  const v2Dir = path.join(cgroupRoot, relative(v2));
  const v1MemoryDir = path.join(cgroupRoot, 'memory', relative(v1Memory));
  const v1CpuDir = path.join(cgroupRoot, 'cpu', relative(v1Cpu));
  const candidates = {
    memoryCurrentBytes: [path.join(v2Dir, 'memory.current'), path.join(v1MemoryDir, 'memory.usage_in_bytes'), path.join(cgroupRoot, 'memory/memory.usage_in_bytes')],
    memoryMaxBytes: [path.join(v2Dir, 'memory.max'), path.join(v1MemoryDir, 'memory.limit_in_bytes'), path.join(cgroupRoot, 'memory/memory.limit_in_bytes')],
    memoryPeakBytes: [path.join(v2Dir, 'memory.peak'), path.join(v1MemoryDir, 'memory.max_usage_in_bytes'), path.join(cgroupRoot, 'memory/memory.max_usage_in_bytes')],
    memoryEvents: [path.join(v2Dir, 'memory.events')],
    memoryFailCount: [path.join(v1MemoryDir, 'memory.failcnt'), path.join(cgroupRoot, 'memory/memory.failcnt')],
    memorySwapCurrentBytes: [path.join(v2Dir, 'memory.swap.current')],
    memorySwapMaxBytes: [path.join(v2Dir, 'memory.swap.max')],
    cpuStat: [path.join(v2Dir, 'cpu.stat'), path.join(v1CpuDir, 'cpu.stat'), path.join(cgroupRoot, 'cpu/cpu.stat')],
    cpuPressure: [path.join(v2Dir, 'cpu.pressure')],
    memoryPressure: [path.join(v2Dir, 'memory.pressure')]
  };
  const cgroup = {};
  for (const [key, files] of Object.entries(candidates)) { const value = await first(files); if (value !== undefined) cgroup[key] = value; }
  const pressure = {};
  for (const [key, value] of [['memory', memoryPressure], ['cpu', cpuPressure], ['io', ioPressure]]) if (value !== undefined) pressure[key] = value;
  return {
    label: options.label || 'snapshot', capturedAt: new Date().toISOString(),
    host: { hostname: os.hostname(), platform: os.platform(), architecture: os.arch(), cpuCount: os.cpus().length, loadAverage: load ? load.split(/\s+/).slice(0, 3).map(Number) : [] },
    memory, pressure, cgroup
  };
}
async function main() {
  const options = parseArgs(process.argv.slice(2));
  const snapshot = JSON.stringify(await collectRunnerResources(options));
  if (options.output) await appendFile(options.output, snapshot + '\n', 'utf8');
  process.stdout.write(snapshot + '\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => { process.stderr.write(error.message + '\n'); process.exitCode = 1; });
}
