import * as THREE from 'three';

const material = (color: string, roughness = 0.76, metalness = 0.04) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function mesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  mat: THREE.Material,
  position: [number, number, number],
  scale?: [number, number, number],
  rotation?: [number, number, number],
  name?: string
) {
  const item = new THREE.Mesh(geometry, mat);
  item.position.set(...position);
  if (scale) item.scale.set(...scale);
  if (rotation) item.rotation.set(...rotation);
  item.name = name ?? 'MechanicPart';
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function capsule(
  parent: THREE.Object3D,
  radius: number,
  length: number,
  mat: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  rotation: [number, number, number] = [0, 0, 0],
  name?: string
) {
  return mesh(parent, new THREE.CapsuleGeometry(radius, length, 6, 10), mat, position, scale, rotation, name);
}

/**
 * Leon's first detailed 3D protagonist pass: a young steampunk mechanic
 * built from real Three.js meshes. Pivots are exposed for the existing
 * procedural locomotion system; the silhouette and equipment are authored
 * as separate named parts so they can be refined independently.
 */
export function createMechanicProtagonist(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Party_leon';
  root.userData.characterId = 'leon';
  root.userData.design = 'young-steampunk-mechanic';

  const skin = material('#e8b995');
  const hair = material('#70452e');
  const hairLight = material('#895638');
  const teal = material('#416d68');
  const tealDark = material('#294e4b');
  const cream = material('#e8ddc4');
  const leather = material('#70472f');
  const leatherLight = material('#96643e');
  const pants = material('#49352e');
  const boot = material('#65432f');
  const brass = material('#bd914c', 0.38, 0.68);
  const steel = material('#9ba8a5', 0.32, 0.72);
  const eyeWhite = material('#fff4e5', 0.3);
  const iris = material('#a66b35', 0.28);
  const pupil = material('#241b16', 0.2);

  // Legs: independent hip pivots preserve the existing walk animation contract.
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.name = side < 0 ? 'Leon_LeftLeg' : 'Leon_RightLeg';
    leg.position.set(side * 0.19, 0.86, 0);
    root.add(leg);
    capsule(leg, 0.145, 0.56, pants, [0, -0.36, 0], [1, 1.0, 0.92], [0, 0, side * -0.025], 'WorkTrouser');
    mesh(leg, new THREE.BoxGeometry(0.3, 0.17, 0.34), leather, [0, -0.66, 0.015], undefined, undefined, 'BootCuff');
    mesh(leg, new THREE.BoxGeometry(0.31, 0.18, 0.48), boot, [0, -0.79, 0.105], undefined, undefined, 'WorkBoot');
    mesh(leg, new THREE.BoxGeometry(0.32, 0.07, 0.49), material('#342720'), [0, -0.89, 0.11], undefined, undefined, 'BootSole');
    mesh(leg, new THREE.BoxGeometry(0.22, 0.055, 0.025), brass, [0, -0.66, 0.19], undefined, undefined, 'BootBuckle');
    for (let lace = 0; lace < 3; lace++) {
      mesh(leg, new THREE.BoxGeometry(0.17, 0.018, 0.018), leatherLight,
        [0, -0.72 - lace * 0.045, 0.245], undefined, [0, 0, lace % 2 ? 0.18 : -0.18], 'BootLace');
    }
    legs.push(leg);
  }

  // Jacket body and cream shirt are separate layers.
  mesh(root, new THREE.CapsuleGeometry(0.29, 0.53, 6, 12), teal, [0, 1.42, 0], [1.0, 1.0, 0.84], undefined, 'Torso');
  mesh(root, new THREE.CapsuleGeometry(0.25, 0.49, 6, 12), cream, [0, 1.42, 0.035], [1.0, 1.0, 0.84], undefined, 'CreamShirt');
  mesh(root, new THREE.BoxGeometry(0.68, 0.69, 0.42), teal, [0, 1.43, 0], undefined, undefined, 'ShortTealJacket');
  mesh(root, new THREE.BoxGeometry(0.16, 0.61, 0.035), cream, [0, 1.43, 0.224], undefined, undefined, 'OpenJacketShirtPanel');
  for (const side of [-1, 1]) {
    mesh(root, new THREE.BoxGeometry(side < 0 ? 0.29 : 0.22, side < 0 ? 0.24 : 0.15, 0.12), leather, [side * 0.27, 1.73, 0.015],
      undefined, [0, 0, side * -0.12], side < 0 ? 'Leon_AsymmetricPauldron' : 'LeatherShoulderPatch');
    mesh(root, new THREE.SphereGeometry(0.035, 8, 6), brass, [side * 0.27, 1.73, 0.065], undefined, undefined, 'ShoulderRivet');
    mesh(root, new THREE.BoxGeometry(0.055, 0.58, 0.045), tealDark, [side * 0.29, 1.42, 0.22], undefined, undefined, 'JacketSideSeam');
    mesh(root, new THREE.SphereGeometry(0.035, 8, 6), brass, [side * 0.22, 1.2, 0.24], undefined, undefined, 'JacketButton');
  }
  mesh(root, new THREE.BoxGeometry(0.7, 0.09, 0.43), leather, [0, 1.02, 0], undefined, undefined, 'WaistBelt');
  mesh(root, new THREE.BoxGeometry(0.56, 0.16, 0.08), tealDark, [0, 0.91, -0.23], undefined, undefined, 'Leon_SplitTabard');
  mesh(root, new THREE.BoxGeometry(0.15, 0.13, 0.055), brass, [0, 1.02, 0.235], undefined, undefined, 'BeltBuckle');
  mesh(root, new THREE.BoxGeometry(0.09, 0.07, 0.025), material('#e5c27b'), [0, 1.02, 0.27], undefined, undefined, 'BuckleInset');

  // Shoulder-to-wrist arms and fingerless gloves.
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.name = side < 0 ? 'Leon_LeftArm' : 'Leon_RightArm';
    arm.position.set(side * 0.36, 1.68, 0);
    root.add(arm);
    capsule(arm, 0.105, 0.43, teal, [side * 0.22, -0.025, 0], [1, 1, 1], [0, 0, side * Math.PI / 2], 'JacketSleeve');
    mesh(arm, new THREE.BoxGeometry(0.19, 0.11, 0.18), cream, [side * 0.42, -0.02, 0], undefined, undefined, 'RolledCuff');
    capsule(arm, 0.075, 0.16, skin, [side * 0.52, -0.02, 0], [1, 1, 1], [0, 0, Math.PI / 2], 'Forearm');
    mesh(arm, new THREE.BoxGeometry(0.17, 0.12, 0.17), leather, [side * 0.61, -0.02, 0], undefined, undefined, 'FingerlessGlove');
    mesh(arm, new THREE.BoxGeometry(0.12, 0.08, 0.13), skin, [side * 0.68, -0.02, 0.015], undefined, undefined, 'ExposedFingers');
    mesh(arm, new THREE.BoxGeometry(0.06, 0.12, 0.18), brass, [side * 0.59, 0.055, 0.01], undefined, undefined, 'GloveBuckle');
    arms.push(arm);
  }

  // Head, ears, expressive face and layered spiky hair.
  const head = mesh(root, new THREE.SphereGeometry(0.31, 20, 16), skin, [0, 2.08, 0], [0.94, 1.08, 0.9], undefined, 'Head');
  head.userData.rigRole = 'head';
  for (const side of [-1, 1]) {
    mesh(root, new THREE.SphereGeometry(0.075, 10, 8), skin, [side * 0.29, 2.06, 0], undefined, undefined, 'Ear');
    mesh(root, new THREE.SphereGeometry(0.082, 14, 10), eyeWhite, [side * 0.115, 2.105, 0.267], [1.0, 0.86, 0.48], undefined, 'EyeWhite');
    mesh(root, new THREE.SphereGeometry(0.045, 12, 8), iris, [side * 0.115, 2.102, 0.302], [1, 1, 0.55], undefined, 'WarmBrownIris');
    mesh(root, new THREE.SphereGeometry(0.023, 10, 8), pupil, [side * 0.115, 2.102, 0.319], undefined, undefined, 'Pupil');
    mesh(root, new THREE.SphereGeometry(0.012, 8, 6), eyeWhite, [side * 0.1, 2.12, 0.33], undefined, undefined, 'EyeHighlight');
    mesh(root, new THREE.BoxGeometry(0.15, 0.035, 0.035), hair, [side * 0.115, 2.2, 0.27],
      undefined, [0, 0, side * -0.12], 'Eyebrow');
  }
  mesh(root, new THREE.SphereGeometry(0.025, 8, 6), skin, [0, 2.04, 0.31], undefined, undefined, 'Nose');
  mesh(root, new THREE.TorusGeometry(0.065, 0.012, 6, 16, Math.PI), material('#8d4c42'), [0, 1.98, 0.285],
    [1, 0.72, 0.7], [0, 0, Math.PI], 'FriendlySmile');
  mesh(root, new THREE.SphereGeometry(0.32, 16, 12), hair, [0, 2.25, -0.045], [1.05, 0.76, 1.0], undefined, 'HairCap');
  const spikes: Array<[number, number, number, number, number, number]> = [
    [-0.25, 2.43, -0.02, -0.38, 0.12, 0.25], [-0.1, 2.48, -0.04, -0.12, 0.1, 0.28],
    [0.08, 2.5, -0.03, 0.12, 0.1, 0.3], [0.25, 2.44, -0.02, 0.42, 0.1, 0.25],
    [-0.31, 2.31, 0.08, -0.7, 0.1, 0.24], [0.31, 2.32, 0.08, 0.7, 0.1, 0.24],
    [-0.16, 2.31, 0.2, -0.25, 0.09, 0.2], [0.14, 2.32, 0.2, 0.28, 0.09, 0.2]
  ];
  for (const [x, y, z, tilt, radius, height] of spikes) {
    mesh(root, new THREE.ConeGeometry(radius, height, 6), hairLight, [x, y, z],
      undefined, [0, 0, tilt], 'SpikyBrownHair');
  }

  // Brass goggles sit on the forehead; bridge and strap wrap around the head.
  const goggle = new THREE.Group();
  goggle.name = 'ForeheadGoggles';
  goggle.position.set(0, 2.36, 0.19);
  root.add(goggle);
  for (const side of [-1, 1]) {
    mesh(goggle, new THREE.TorusGeometry(0.145, 0.035, 8, 24), brass, [side * 0.145, 0, 0.02],
      undefined, undefined, 'GoggleBrassRim');
    mesh(goggle, new THREE.CircleGeometry(0.112, 20), material('#91a7a3', 0.22, 0.35),
      [side * 0.145, 0, 0.045], undefined, undefined, 'GoggleLens');
    mesh(goggle, new THREE.BoxGeometry(0.06, 0.035, 0.035), leather, [side * 0.145, 0, -0.015],
      undefined, undefined, 'GoggleHinge');
  }
  mesh(goggle, new THREE.BoxGeometry(0.13, 0.045, 0.055), brass, [0, 0, 0.02], undefined, undefined, 'GoggleBridge');
  mesh(root, new THREE.BoxGeometry(0.68, 0.055, 0.055), leather, [0, 2.32, -0.16],
    undefined, undefined, 'GoggleHeadStrap');

  // Tool belt: distinct pouches, thigh pouch, wrench and screwdriver.
  for (const side of [-1, 1]) {
    mesh(root, new THREE.BoxGeometry(0.2, 0.25, 0.16), leather, [side * 0.34, 0.88, 0.13],
      undefined, [0, 0, side * -0.08], 'ToolPouch');
    mesh(root, new THREE.BoxGeometry(0.16, 0.045, 0.025), leatherLight, [side * 0.34, 0.98, 0.22],
      undefined, undefined, 'PouchFlap');
    mesh(root, new THREE.BoxGeometry(0.045, 0.045, 0.03), brass, [side * 0.34, 0.94, 0.24],
      undefined, undefined, 'PouchClasp');
  }
  mesh(root, new THREE.BoxGeometry(0.19, 0.27, 0.15), leather, [-0.22, 0.48, 0.12],
    undefined, undefined, 'ThighToolPouch');
  mesh(root, new THREE.BoxGeometry(0.15, 0.04, 0.025), brass, [-0.22, 0.59, 0.2],
    undefined, undefined, 'ThighPouchBuckle');
  const wrench = new THREE.Group();
  wrench.name = 'BeltWrench';
  wrench.position.set(0.47, 0.77, 0.2);
  wrench.rotation.z = 0.12;
  root.add(wrench);
  mesh(wrench, new THREE.BoxGeometry(0.055, 0.28, 0.035), steel, [0, -0.04, 0], undefined, undefined, 'WrenchHandle');
  mesh(wrench, new THREE.TorusGeometry(0.07, 0.025, 6, 12, Math.PI), steel, [0, 0.13, 0],
    undefined, undefined, 'WrenchJaw');
  mesh(root, new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), steel, [-0.47, 0.81, 0.19],
    undefined, [0, 0, -0.18], 'Screwdriver');
  mesh(root, new THREE.BoxGeometry(0.07, 0.09, 0.07), leatherLight, [-0.47, 0.96, 0.19],
    undefined, undefined, 'ScrewdriverGrip');
  // A compact cyan-edged workshop blade keeps the protagonist's legacy combat signature.
  const blade = new THREE.Group();
  blade.name = 'Leon_CyanSword';
  blade.position.set(0.56, 0.72, -0.02);
  blade.rotation.z = -0.18;
  root.add(blade);
  mesh(blade, new THREE.BoxGeometry(0.055, 0.48, 0.045), material('#a8d9d7', 0.22, 0.82), [0, 0.25, 0], undefined, undefined, 'WorkshopBlade');
  mesh(blade, new THREE.BoxGeometry(0.18, 0.045, 0.07), brass, [0, 0.015, 0], undefined, undefined, 'BladeGuard');

  root.userData.walkArms = arms;
  root.userData.walkLegs = legs;
  root.userData.walkCape = null;
  root.userData.rig = { root, head, arms, legs };
  return root;
}
