import * as THREE from 'three';

const mat = (color: string, roughness = 0.7, metalness = 0.05, emissive?: string) =>
  new THREE.MeshStandardMaterial({
    color, roughness, metalness,
    ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity: 1.15 } : {})
  });

function part(
  parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
  name: string, position: [number, number, number], scale?: [number, number, number],
  rotation?: [number, number, number]
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function capsule(
  parent: THREE.Object3D, name: string, radius: number, length: number,
  material: THREE.Material, position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  rotation: [number, number, number] = [0, 0, 0]
) {
  return part(parent, new THREE.CapsuleGeometry(radius, length, 8, 16),
    material, name, position, scale, rotation);
}

/**
 * Leon's future-knight design. Keep walkArms/walkLegs as stable animation pivots.
 * The silhouette is an athletic young swordfighter, not a mechanic or tinkerer.
 */
export function createLeonV2Protagonist(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Party_leon';
  root.userData.characterId = 'leon';
  root.userData.design = 'leon-future-knight';
  root.userData.assetVersion = '3.0';

  const skin = mat('#e8bd9f', .82);
  const hair = mat('#242833', .78);
  const hairLight = mat('#3b4350', .7);
  const undersuit = mat('#111e2c', .78);
  const navy = mat('#203b57', .55);
  const navyLight = mat('#345d7e', .48);
  const cloth = mat('#183e63', .9);
  const leather = mat('#49382f', .88);
  const leatherLight = mat('#725443', .78);
  const steel = mat('#aab8c5', .3, .82);
  const steelLight = mat('#e0e7ec', .24, .86);
  const darkSteel = mat('#53697c', .36, .78);
  const cyan = mat('#8beaff', .22, .68, '#48d9ff');
  const cyanGlow = mat('#53d8ff', .18, .45, '#39cfff');
  const eyeWhite = mat('#fff5e9', .3);
  const iris = mat('#527f9b', .3);
  const pupil = mat('#17202a', .22);

  // Legs: narrow, athletic silhouette with articulated knee and shin armor.
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.name = side < 0 ? 'Leon_LeftLeg' : 'Leon_RightLeg';
    leg.position.set(side * .19, .86, 0);
    root.add(leg);
    capsule(leg, 'NavyTrousers', .135, .58, undersuit, [0, -.34, 0]);
    part(leg, new THREE.SphereGeometry(.145, 16, 12), navy, 'KneeGuard',
      [0, -.57, .055], [1, .72, .55]);
    part(leg, new THREE.BoxGeometry(.22, .31, .09), steel, 'ShinPlate',
      [0, -.73, .105], undefined, [side * -.04, 0, side * -.025]);
    part(leg, new THREE.BoxGeometry(.24, .035, .025), cyanGlow, 'ShinLight',
      [0, -.66, .158]);
    part(leg, new THREE.BoxGeometry(.29, .13, .34), leather, 'BootUpper', [0, -.78, .055]);
    part(leg, new THREE.BoxGeometry(.31, .065, .39), undersuit, 'BootSole', [0, -.88, .09]);
    part(leg, new THREE.BoxGeometry(.16, .035, .025), steel, 'BootFastener', [0, -.76, .23]);
    legs.push(leg);
  }

  // Core suit and layered navy chest silhouette.
  capsule(root, 'Torso', .29, .56, undersuit, [0, 1.43, 0], [1.04, 1, .88]);
  part(root, new THREE.BoxGeometry(.64, .66, .37), navy, 'FutureKnightBreastplate',
    [0, 1.46, .005]);
  part(root, new THREE.BoxGeometry(.48, .11, .39), navyLight, 'CollarArmor',
    [0, 1.79, .015], undefined, [.08, 0, 0]);
  part(root, new THREE.BoxGeometry(.16, .48, .025), undersuit, 'CenterTorsoSeam',
    [-.02, 1.45, .205]);

  // Diagonal silver chest plate: unmistakable signature line across the torso.
  const chestPlate = part(root, new THREE.BoxGeometry(.53, .17, .075), steelLight,
    'Leon_DiagonalChestPlate', [-.015, 1.55, .235], undefined, [0, 0, -.36]);
  chestPlate.scale.x = 1.08;
  part(root, new THREE.BoxGeometry(.45, .035, .025), darkSteel,
    'ChestPlateLowerEdge', [-.005, 1.435, .25], undefined, [0, 0, -.36]);
  part(root, new THREE.BoxGeometry(.07, .22, .025), cyanGlow,
    'ChestPowerSeam', [.19, 1.53, .277], undefined, [0, 0, -.36]);

  // Shoulder armor is deliberately asymmetric: one large silver pauldron.
  part(root, new THREE.SphereGeometry(.235, 20, 14), steel,
    'Leon_AsymmetricPauldron', [.365, 1.76, .015], [1.16, .82, 1.05]);
  part(root, new THREE.SphereGeometry(.17, 18, 12), steelLight,
    'PauldronCrest', [.39, 1.80, .13], [1.05, .48, .55]);
  part(root, new THREE.BoxGeometry(.25, .035, .035), darkSteel,
    'PauldronTrim', [.37, 1.67, .18], undefined, [0, 0, -.2]);
  for (let i = 0; i < 3; i++) {
    part(root, new THREE.SphereGeometry(.022, 10, 8), darkSteel,
      'PauldronRivet', [.29 + i * .075, 1.73 + i * .025, .205]);
  }
  part(root, new THREE.SphereGeometry(.14, 16, 12), navyLight,
    'LeftShoulderGuard', [-.365, 1.72, .005], [1.0, .72, .9]);
  part(root, new THREE.BoxGeometry(.17, .08, .045), steel,
    'LeftShoulderEdge', [-.38, 1.68, .105]);

  // Arms retain independent pivots for locomotion and combat animation.
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.name = side < 0 ? 'Leon_LeftArm' : 'Leon_RightArm';
    arm.position.set(side * .39, 1.66, 0);
    root.add(arm);
    capsule(arm, 'ArmUndersuit', .105, .34, navy, [side * .015, -.19, 0],
      [1, 1, 1], [0, 0, side * -.12]);
    part(arm, new THREE.BoxGeometry(.19, .25, .20), side < 0 ? navyLight : steel,
      side < 0 ? 'LeftForearmGuard' : 'RightForearmGuard',
      [side * .025, -.39, .055], undefined, [0, 0, side * .08]);
    part(arm, new THREE.BoxGeometry(.18, .055, .19), darkSteel,
      'WristArmorBand', [side * .025, -.51, .055]);
    part(arm, new THREE.SphereGeometry(.085, 14, 10), skin,
      'Hand', [side * .025, -.61, .045], [1, .85, .82]);
    arms.push(arm);
  }

  // Waist, functional leather straps and two separate split cloth tails.
  part(root, new THREE.BoxGeometry(.67, .12, .39), leather, 'UtilityBelt', [0, 1.06, 0]);
  part(root, new THREE.BoxGeometry(.14, .13, .035), steel, 'BeltBuckle', [0, 1.06, .215]);
  part(root, new THREE.BoxGeometry(.30, .27, .06), leatherLight,
    'LeftBeltPouch', [-.34, .96, .09], undefined, [0, 0, -.08]);
  part(root, new THREE.BoxGeometry(.25, .22, .06), leather,
    'RightBeltPouch', [.34, .98, .09], undefined, [0, 0, .08]);
  part(root, new THREE.BoxGeometry(.30, .48, .07), cloth,
    'Leon_SplitTabard_Left', [-.20, .76, -.13], undefined, [0, 0, -.08]);
  part(root, new THREE.BoxGeometry(.30, .48, .07), navyLight,
    'Leon_SplitTabard_Right', [.20, .76, -.13], undefined, [0, 0, .08]);
  // A small back-mounted fabric panel gives the rear silhouette a readable shape.
  part(root, new THREE.BoxGeometry(.42, .34, .055), cloth, 'RearSplitMantle',
    [0, 1.02, -.245]);

  // Neck and head pivot; facial features are individually modeled, not a flat mask.
  capsule(root, 'Neck', .105, .12, skin, [0, 1.91, 0]);
  const head = new THREE.Group();
  head.name = 'Leon_HeadPivot';
  head.position.set(0, 2.12, .005);
  root.add(head);
  part(head, new THREE.SphereGeometry(.30, 28, 22), skin, 'Head',
    [0, 0, 0], [.91, 1.10, .90]);
  for (const side of [-1, 1]) {
    part(head, new THREE.SphereGeometry(.065, 14, 12), skin, 'Ear',
      [side * .275, -.015, -.005]);
    part(head, new THREE.SphereGeometry(.073, 18, 14), eyeWhite, 'EyeWhite',
      [side * .108, .025, .247], [1, .84, .52]);
    part(head, new THREE.SphereGeometry(.041, 14, 10), iris, 'Iris',
      [side * .108, .022, .281], [1, 1, .55]);
    part(head, new THREE.SphereGeometry(.021, 12, 8), pupil, 'Pupil',
      [side * .108, .022, .297]);
    part(head, new THREE.SphereGeometry(.010, 8, 6), eyeWhite, 'EyeHighlight',
      [side * .095, .04, .307]);
    part(head, new THREE.BoxGeometry(.14, .027, .026), hair, 'Eyebrow',
      [side * .108, .12, .252], undefined, [0, 0, side * -.10]);
  }
  part(head, new THREE.SphereGeometry(.027, 12, 10), skin, 'Nose', [0, -.035, .275]);
  part(head, new THREE.TorusGeometry(.052, .008, 6, 18, Math.PI), mat('#965d55'),
    'Mouth', [0, -.112, .258], [1, .65, .7], [0, 0, Math.PI]);

  // Short charcoal hair swept to Leon's right; layered locks replace spiky brown hair.
  part(head, new THREE.SphereGeometry(.315, 22, 16), hair,
    'HairBase', [0, .145, -.035], [1.04, .78, .98]);
  const locks: Array<[number, number, number, number, number]> = [
    [-.23, .27, .10, -.30, .82], [-.10, .34, .12, -.16, .78],
    [.06, .36, .12, .10, .82], [.22, .31, .08, .34, .88],
    [.30, .20, .04, .62, .72], [.10, .20, .20, .25, .62],
    [-.17, .18, .20, -.28, .62]
  ];
  locks.forEach(([x, y, z, tilt, length], i) => {
    part(head, new THREE.ConeGeometry(.075, .20 * length / .82, 9),
      i % 2 ? hair : hairLight, 'Leon_HairLock_' + i,
      [x, y, z], [1, 1, .82], [0, 0, tilt]);
  });
  // Swept fringe sits over the right forehead without covering both eyes.
  part(head, new THREE.SphereGeometry(.16, 16, 12), hair,
    'Leon_SweptFringe', [.105, .205, .205], [1.25, .42, .55], [0, 0, -.28]);

  // One-handed cyan-white energy blade; emissive edge remains visible at gameplay scale.
  const sword = new THREE.Group();
  sword.name = 'Leon_CyanSword';
  sword.position.set(.02, -.58, .12);
  sword.rotation.z = -.18;
  arms[1].add(sword);
  part(sword, new THREE.BoxGeometry(.075, .50, .045), cyan,
    'SwordEnergyCore', [0, .31, 0]);
  part(sword, new THREE.BoxGeometry(.025, .48, .055), cyanGlow,
    'SwordLuminousEdge', [.052, .31, .012]);
  part(sword, new THREE.ConeGeometry(.052, .16, 4), steelLight,
    'SwordPoint', [0, .64, 0], undefined, [0, 0, Math.PI]);
  part(sword, new THREE.BoxGeometry(.23, .045, .075), steel,
    'SwordGuard', [0, .045, 0]);
  part(sword, new THREE.CylinderGeometry(.026, .03, .19, 10), leather,
    'SwordGrip', [0, -.075, 0]);
  part(sword, new THREE.SphereGeometry(.045, 10, 8), steel,
    'SwordPommel', [0, -.18, 0]);

  root.userData.walkArms = arms;
  root.userData.walkLegs = legs;
  root.userData.walkCape = null;
  root.userData.rig = { root, head, arms, legs };
  root.userData.animationSupport = ['idle', 'walk', 'run', 'attack', 'hit', 'victory'];
  return root;
}
