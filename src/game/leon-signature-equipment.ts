import * as THREE from 'three';

/**
 * Adds Leon's two missing signature readables to the existing Mixamo-rigged
 * mesh. These are equipment attachments only; the skinned character remains
 * the source of the body, face, clothing and all animation.
 */
function matchesMixamoJoint(actualName: string, expectedName: 'RightShoulder' | 'RightHand'): boolean {
  // GLTFLoader sanitizes node names for Three.js binding safety, removing
  // punctuation such as the colon in "mixamorig:RightHand".
  const normalized = actualName.toLowerCase().replace(/[^a-z0-9]/g, '');
  return normalized === `mixamorig${expectedName.toLowerCase()}`
    || normalized === expectedName.toLowerCase();
}

export function attachLeonSignatureEquipment(model: THREE.Object3D): boolean {
  // Resolve the authored joint nodes by their stable glTF names. Do not
  // require isBone/instanceof here: exporters and loader versions can represent
  // joint nodes differently while preserving the node hierarchy and animation
  // bindings. Object3D.add keeps the equipment attached to the animated node.
  let rightShoulder: THREE.Object3D | undefined;
  let rightHand: THREE.Object3D | undefined;
  // Resolve joints from the actual skin bindings first. Some GLTF exports
  // retain joint nodes in Skeleton.bones without exposing them as descendants
  // of the cloned scene root.
  model.traverse((object) => {
    const mesh = object as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    for (const bone of mesh.skeleton.bones) {
      if (matchesMixamoJoint(bone.name, 'RightShoulder')) rightShoulder ??= bone;
      if (matchesMixamoJoint(bone.name, 'RightHand')) rightHand ??= bone;
    }
  });
  // Keep a scene-graph fallback for valid rigs whose joints are not bound to
  // the first skinned mesh or whose exporter stores the joints separately.
  if (!rightShoulder || !rightHand) {
    model.traverse((object) => {
      if (matchesMixamoJoint(object.name, 'RightShoulder')) rightShoulder ??= object;
      if (matchesMixamoJoint(object.name, 'RightHand')) rightHand ??= object;
    });
  }
  if (!rightShoulder || !rightHand) {
    const sceneNames: string[] = [];
    const skeletonNames: string[] = [];
    model.traverse((object) => {
      if (/RightShoulder|RightHand/i.test(object.name)) sceneNames.push(object.name);
      const mesh = object as THREE.SkinnedMesh;
      if (mesh.isSkinnedMesh) {
        for (const bone of mesh.skeleton.bones) {
          if (/RightShoulder|RightHand/i.test(bone.name)) skeletonNames.push(bone.name);
        }
      }
    });
    model.userData.leonRigDiagnostics = {
      sceneNames,
      skeletonNames,
      sceneNodeCount: (() => { let count = 0; model.traverse(() => count++); return count; })(),
      skinnedMeshCount: (() => { let count = 0; model.traverse((object) => { if ((object as THREE.SkinnedMesh).isSkinnedMesh) count++; }); return count; })()
    };
    return false;
  }

  const steel = new THREE.MeshStandardMaterial({
    color: '#b9c9d5', metalness: 0.78, roughness: 0.3
  });
  const steelLight = new THREE.MeshStandardMaterial({
    color: '#e5edf2', metalness: 0.82, roughness: 0.24
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: '#43596b', metalness: 0.72, roughness: 0.38
  });
  const cyan = new THREE.MeshStandardMaterial({
    color: '#8beaff', metalness: 0.58, roughness: 0.2,
    emissive: '#38c9ef', emissiveIntensity: 1.25
  });
  const leather = new THREE.MeshStandardMaterial({
    color: '#49382f', roughness: 0.82
  });

  const pauldron = new THREE.Group();
  pauldron.name = 'Leon_RightShoulderPauldron';
  pauldron.userData.excludeFromCharacterBounds = true;
  // The shell is curved and layered, not a box blockout.
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    steel
  );
  shell.name = 'Leon_PauldronShell';
  shell.scale.set(1.12, 0.72, 1.08);
  shell.rotation.z = -0.12;
  shell.castShadow = true;
  shell.receiveShadow = true;
  pauldron.add(shell);

  const crest = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    steelLight
  );
  crest.name = 'Leon_PauldronCrest';
  crest.position.set(0.015, 0.035, 0.065);
  crest.scale.set(1.05, 0.58, 0.72);
  crest.castShadow = true;
  pauldron.add(crest);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.018, 8, 28), darkSteel);
  trim.name = 'Leon_PauldronTrim';
  trim.rotation.x = Math.PI / 2;
  trim.scale.set(1.12, 0.78, 1);
  trim.position.z = 0.035;
  pauldron.add(trim);

  const powerGem = new THREE.Mesh(new THREE.SphereGeometry(0.043, 14, 10), cyan);
  powerGem.name = 'Leon_PauldronPowerGem';
  powerGem.position.set(0.07, 0.025, 0.15);
  pauldron.add(powerGem);
  pauldron.position.set(0.015, 0.015, 0.015);
  rightShoulder.add(pauldron);

  const sword = new THREE.Group();
  sword.name = 'Leon_CyanEnergySword';
  sword.userData.excludeFromCharacterBounds = true;
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0.04);
  bladeShape.lineTo(-0.052, 0.52);
  bladeShape.lineTo(0, 0.72);
  bladeShape.lineTo(0.052, 0.52);
  bladeShape.lineTo(0.045, 0.04);
  bladeShape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bladeShape, { depth: 0.025, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.008, bevelThickness: 0.008 }),
    cyan
  );
  blade.name = 'Leon_EnergyBlade';
  blade.castShadow = true;
  sword.add(blade);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.07), steelLight);
  guard.name = 'Leon_SwordGuard';
  guard.position.set(0, 0.025, 0.005);
  sword.add(guard);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.18, 10), leather);
  grip.name = 'Leon_SwordGrip';
  grip.position.set(0, -0.085, 0.005);
  sword.add(grip);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), steel);
  pommel.name = 'Leon_SwordPommel';
  pommel.position.set(0, -0.185, 0.005);
  sword.add(pommel);
  // Mixamo's right-hand local frame points the held blade down and forward.
  sword.position.set(0, -0.055, 0.035);
  sword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  rightHand.add(sword);

  model.userData.leonSignatureEquipment = true;
  return true;
}
