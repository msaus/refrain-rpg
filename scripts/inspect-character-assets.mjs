import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { inspect } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const HUMANOID_IDS = ['leon', 'seria', 'rize', 'gran', 'asha', 'zelevan'];
const PARTY_IDS = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];
const REQUIRED_ANIMATIONS = ['Idle', 'Walk', 'Run', 'Attack', 'Damage', 'Victory'];

export async function inspectPartyCharacterAssets() {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions([...ALL_EXTENSIONS, EXTMeshoptCompression])
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const reports = [];

  for (const id of PARTY_IDS) {
    const path = `public/assets/characters/${id}.glb`;
    const file = await stat(path);
    const document = await io.read(path);
    const root = document.getRoot();
    const structuralReport = inspect(document);
    const animationNames = root.listAnimations().map((animation) => animation.getName());
    const rigType = HUMANOID_IDS.includes(id) ? 'humanoid' : 'static';

    if (rigType === 'humanoid') {
      const missing = REQUIRED_ANIMATIONS.filter((name) => !animationNames.includes(name));
      if (missing.length > 0) {
        throw new Error(`${id}.glb is missing animation clips: ${missing.join(', ')}`);
      }
      if (root.listSkins().length === 0) {
        throw new Error(`${id}.glb has no skin rig.`);
      }
    } else if (root.listSkins().length > 0 || animationNames.length > 0) {
      throw new Error(`${id}.glb should be a static mechanical model without a skin or animations.`);
    }

    const report = {
      id,
      path,
      fileSizeBytes: file.size,
      rigType,
      sceneCount: root.listScenes().length,
      meshCount: root.listMeshes().length,
      materialCount: root.listMaterials().length,
      textureCount: root.listTextures().length,
      animationNames,
      inspection: structuralReport
    };
    if (report.sceneCount === 0 || report.meshCount === 0) {
      throw new Error(`${id}.glb has no scene or renderable mesh.`);
    }
    reports.push(report);
  }
  return reports;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const reports = await inspectPartyCharacterAssets();
    console.log(JSON.stringify(reports, null, 2));
    console.log(`Read-only GLB inspection complete: ${reports.length}/${PARTY_IDS.length} party assets.`);
  } catch (error) {
    console.error('Character GLB inspection failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
