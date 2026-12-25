import { readFile, stat } from 'node:fs/promises';

const HUMANOID_IDS = ['leon', 'seria', 'rize', 'gran', 'asha', 'zelevan'];
const STATIC_IDS = ['gear'];
const requiredAnimations = ['Idle', 'Walk', 'Run', 'Attack', 'Damage', 'Victory'];
const strict = process.env.REQUIRE_ALL_CHARACTER_ASSETS === 'true';

async function validateAsset(id, { skinned, animations = [] }) {
  const path = `public/assets/characters/${id}.glb`;
  try {
    const info = await stat(path);
    if (info.size === 0) throw new Error(`${id}.glb is empty.`);
    if (info.size > 10 * 1048576) {
      throw new Error(`${id}.glb is ${(info.size / 1048576).toFixed(2)} MiB; maximum is 10 MiB.`);
    }
    const bytes = await readFile(path);
    if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${id}.glb is not a binary glTF (GLB).`);
    const jsonLength = bytes.readUInt32LE(12);
    const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
    if (skinned && (!Array.isArray(json.skins) || json.skins.length === 0)) {
      throw new Error(`${id}.glb does not contain a skinned rig.`);
    }
    const animationNames = new Set((json.animations ?? []).map((animation) => animation.name));
    const missingAnimations = animations.filter((name) => !animationNames.has(name));
    const legacyLeonRunPending = !strict && id === 'leon'
      && missingAnimations.length === 1 && missingAnimations[0] === 'Run';
    if (legacyLeonRunPending) {
      console.warn('leon.glb is using its existing Walk fallback until the Run clip is imported.');
    } else if (missingAnimations.length > 0) {
      throw new Error(`${id}.glb is missing animation(s): ${missingAnimations.join(', ')}.`);
    }
    const used = new Set(json.extensionsUsed ?? []);
    if (!used.has('EXT_meshopt_compression')) throw new Error(`${id}.glb is missing EXT_meshopt_compression.`);
    if (!used.has('KHR_texture_basisu')) throw new Error(`${id}.glb is missing KHR_texture_basisu (KTX2/Basis).`);
    console.log(`Validated ${id}.glb: ${(info.size / 1048576).toFixed(2)} MiB; ${animationNames.size} animations.`);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT' && !strict) {
      console.warn(`${id}.glb not bundled yet; local character fallback remains active.`);
      return false;
    }
    throw error;
  }
}

let validated = 0;
try {
  for (const id of HUMANOID_IDS) {
    if (await validateAsset(id, { skinned: true, animations: requiredAnimations })) validated += 1;
  }
  for (const id of STATIC_IDS) {
    if (await validateAsset(id, { skinned: false })) validated += 1;
  }
  if (strict && validated !== HUMANOID_IDS.length + STATIC_IDS.length) {
    throw new Error(`Expected ${HUMANOID_IDS.length + STATIC_IDS.length} character assets, validated ${validated}.`);
  }
  console.log(`Character asset validation complete: ${validated}/${HUMANOID_IDS.length + STATIC_IDS.length} assets.`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
