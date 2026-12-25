import { readFile, stat } from 'node:fs/promises';
const path = 'public/assets/characters/leon.glb';
try {
  const info = await stat(path);
  if (info.size === 0) throw new Error('Leon GLB is empty.');
  if (info.size > 10 * 1048576) throw new Error(`Leon GLB is ${(info.size / 1048576).toFixed(2)} MiB; maximum is 10 MiB.`);
  const bytes = await readFile(path);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error('Leon asset is not a binary glTF (GLB).');
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
  const animationNames = new Set((json.animations ?? []).map((animation) => animation.name));
  const requiredAnimations = ['Idle', 'Walk', 'Attack', 'Damage', 'Victory'];
  for (const name of requiredAnimations) {
    if (!animationNames.has(name)) throw new Error(`Leon GLB is missing animation "${name}".`);
  }
  if (!Array.isArray(json.skins) || json.skins.length === 0) {
    throw new Error('Leon GLB does not contain a skinned rig.');
  }
  const used = new Set(json.extensionsUsed ?? []);
  if (!used.has('EXT_meshopt_compression')) throw new Error('Leon GLB is missing EXT_meshopt_compression.');
  if (!used.has('KHR_texture_basisu')) throw new Error('Leon GLB is missing KHR_texture_basisu (KTX2/Basis).');
  console.log(`Validated compressed Leon GLB: ${(info.size / 1048576).toFixed(2)} MiB.`);
} catch (error) {
  if (error.code === 'ENOENT') {
    console.warn('Leon GLB not bundled yet; local fallback remains active. Asset-specific validation skipped.');
  } else {
    console.error(error.message);
    process.exit(1);
  }
}
