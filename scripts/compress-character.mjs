import { access, mkdir, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const input = resolve(process.argv[2] ?? 'public/assets/characters/leon-source.glb');
const output = resolve(process.argv[3] ?? 'public/assets/characters/leon.glb');
await access(input);
await mkdir(dirname(output), { recursive: true });
const run = (args) => {
  const result = spawnSync('npx', ['--yes', '@gltf-transform/cli@4.5.1', ...args], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
const intermediate = output.replace(/\.glb$/i, '.meshopt.glb');
run(['meshopt', input, intermediate, '--level', 'medium']);
run(['optimize', intermediate, output, '--compress', 'meshopt', '--texture-compress', 'ktx2', '--texture-size', '1024']);
const before = (await stat(input)).size;
const after = (await stat(output)).size;
console.log(`Leon GLB: ${(before / 1048576).toFixed(2)} MiB → ${(after / 1048576).toFixed(2)} MiB (${(100 - after / before * 100).toFixed(1)}% smaller)`);
if (after > 10 * 1048576) {
  console.error('Optimized Leon GLB exceeds the 10 MiB initial-download budget.');
  process.exit(1);
}
