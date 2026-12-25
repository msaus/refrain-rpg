import { access, mkdir, rm, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const input = resolve(process.argv[2] ?? 'public/assets/characters/leon-source.glb');
const output = resolve(process.argv[3] ?? 'public/assets/characters/leon.glb');
const outputStem = output.toLowerCase().endsWith('.glb') ? output.slice(0, -4) : output;
const uastc = `${outputStem}.uastc.glb`;
const etc1s = `${outputStem}.etc1s.glb`;
await access(input);
await mkdir(dirname(output), { recursive: true });
const run = (args) => {
  const result = spawnSync('npx', ['--yes', '@gltf-transform/cli@4.5.1', ...args], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
try {
  // Compress textures first. UASTC/ETC1S transforms decode meshopt data, so
  // geometry + animation compression must be the final glTF transform.
  run(['uastc', input, uastc, '--slots', '{normalTexture,occlusionTexture,metallicRoughnessTexture}', '--level', '4', '--rdo', '--rdo-lambda', '4', '--zstd', '18']);
  run(['etc1s', uastc, etc1s, '--quality', '255']);
  run(['meshopt', etc1s, output, '--level', 'medium']);
  const before = (await stat(input)).size;
  const after = (await stat(output)).size;
  console.log(`${output.split('/').at(-1)}: ${(before / 1048576).toFixed(2)} MiB → ${(after / 1048576).toFixed(2)} MiB (${(100 - after / before * 100).toFixed(1)}% smaller)`);
  if (after > 10 * 1048576) {
    console.error(`Optimized ${output.split('/').at(-1)} exceeds the 10 MiB initial-download budget.`);
    process.exitCode = 1;
  }
} finally {
  await Promise.all([rm(uastc, { force: true }), rm(etc1s, { force: true })]);
}
