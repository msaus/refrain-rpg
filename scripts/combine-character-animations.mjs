import { NodeIO } from '@gltf-transform/core';
import { dedup, mergeDocuments, prune, unpartition } from '@gltf-transform/functions';
import { mkdir, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const characterId = process.argv[2] ?? 'leon';
const root = resolve('public/assets/characters/source', characterId);
const output = resolve(process.argv[3] ?? `public/assets/characters/${characterId}-source.glb`);
const inputs = [
  ['idle', 'Idle'],
  ['walk', 'Walk'],
  ['run', 'Run'],
  ['attack', 'Attack'],
  ['damage', 'Damage'],
  ['victory', 'Victory'],
];

const io = new NodeIO();
const rigPath = resolve(process.argv[4] ?? resolve(root, 'rig.glb'));
const document = await io.read(rigPath);
const rootNodeByName = new Map();
for (const node of document.getRoot().listNodes()) {
  if (node.getName()) rootNodeByName.set(node.getName(), node);
}
const rig = document.getRoot().listSkins()[0];
if (!rig) throw new Error('Rig GLB has no skin.');
const rigJointNames = new Set(rig.listJoints().map((joint) => joint.getName()));

for (const [file, expectedName] of inputs) {
  const source = await io.read(resolve(root, `${file}.glb`));
  const sourceRoot = source.getRoot();
  const sourceAnimations = sourceRoot.listAnimations();
  if (sourceAnimations.length !== 1) {
    throw new Error(`${file}.glb: expected exactly one animation, got ${sourceAnimations.length}.`);
  }

  // Merge first so channels and samplers belong to the same glTF property graph. (KTX CLI installed by workflow.)
  // All imported animation channels are rebound to the canonical rig by joint name.
  const propertyMap = mergeDocuments(document, source);
  const animation = sourceAnimations[0];
  const importedAnimation = propertyMap.get(animation);
  if (!importedAnimation) throw new Error(`${file}: animation was not imported.`);
  importedAnimation.setName(expectedName);

  for (const channel of importedAnimation.listChannels()) {
    const sourceTarget = channel.getTargetNode();
    const targetName = sourceTarget?.getName();
    if (!targetName || !rigJointNames.has(targetName)) {
      throw new Error(`${file}: animation targets unknown rig joint "${targetName ?? '(unnamed)'}".`);
    }
    const rigTarget = rootNodeByName.get(targetName);
    if (!rigTarget) throw new Error(`${file}: rig node "${targetName}" was not found.`);
    channel.setTargetNode(rigTarget);
  }

  // Drop the imported animation model's scene; its channels now point to the
  // original rig. prune() below removes the duplicated mesh, materials and skin.
  const importedScenes = sourceRoot.listScenes()
    .map((scene) => propertyMap.get(scene))
    .filter(Boolean);
  for (const scene of importedScenes) scene.dispose();

  const actualChannels = importedAnimation.listChannels().length;
  if (actualChannels === 0) throw new Error(`${file}: animation contains no channels.`);
  console.log(`Attached ${expectedName}: ${actualChannels} channels`);
}

await document.transform(dedup(), prune(), unpartition());
await mkdir(dirname(output), { recursive: true });
await io.write(output, document);

const info = await stat(output);
console.log(`Combined ${characterId} GLB: ${(info.size / 1048576).toFixed(2)} MiB`);
console.log(`Animations: ${document.getRoot().listAnimations().map((a) => a.getName()).join(', ')}`);
if (document.getRoot().listAnimations().length !== inputs.length) {
  throw new Error(`Combined GLB for ${characterId} does not contain all six expected animations.`);
}
