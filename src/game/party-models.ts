import * as THREE from 'three';

export type PartyCharacterId = 'leon' | 'seria' | 'rize' | 'gran' | 'gear' | 'asha' | 'zelevan';

const mat = (color: string, roughness = 0.72, metalness = 0.04) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function part<T extends THREE.BufferGeometry>(
  parent: THREE.Object3D,
  geometry: T,
  material: THREE.Material,
  position: [number, number, number],
  scale?: [number, number, number],
  rotation?: [number, number, number]
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function capsule(parent: THREE.Object3D, radius: number, length: number, material: THREE.Material,
  position: [number, number, number], scale?: [number, number, number], rotation?: [number, number, number]) {
  return part(parent, new THREE.CapsuleGeometry(radius, length, 6, 10), material, position, scale, rotation);
}

function humanoid(id: Exclude<PartyCharacterId, 'gear'>, options: {
  width: number; height: number; depth: number; head: [number, number, number];
  legGap: number; coat: string; hair?: string; skin?: string; boot?: string;
}) {
  const root = new THREE.Group();
  root.name = `Party_${id}`;
  root.userData.characterId = id;
  const skin = mat(options.skin ?? '#e7b99b');
  const cloth = mat(options.coat);
  const boot = mat(options.boot ?? '#3c3434');
  const hair = mat(options.hair ?? '#29252b');
  const metal = mat('#9aa9b4', 0.34, 0.72);
  const gold = mat('#d5b36c', 0.38, 0.7);
  const arms: THREE.Group[] = [];
  const legs: THREE.Group[] = [];

  const torsoGeometry =
    id === 'gran' ? new THREE.BoxGeometry(0.76, 0.94, 0.52) :
    id === 'rize' ? new THREE.BoxGeometry(0.56, 0.68, 0.46) :
    id === 'zelevan' ? new THREE.CylinderGeometry(0.22, 0.38, 1.02, 7) :
    id === 'seria' ? new THREE.CapsuleGeometry(0.23, 0.88, 6, 10) :
    id === 'asha' ? new THREE.CapsuleGeometry(0.28, 0.62, 5, 8) :
    new THREE.CapsuleGeometry(0.3, 0.66, 6, 10);
  const torso = part(root, torsoGeometry, cloth, [0, 1.18, 0], [options.width, options.height, options.depth]);
  torso.name = 'Torso';
  part(root, new THREE.SphereGeometry(0.29, 12, 10), cloth, [0, 1.48, 0],
    [options.width * (id === 'gran' ? 1.3 : 1.12), id === 'zelevan' ? 0.52 : 0.68, options.depth]);
  const armRadius = id === 'gran' ? 0.15 : id === 'seria' || id === 'zelevan' ? 0.08 : id === 'rize' ? 0.09 : 0.115;
  const legRadius = id === 'gran' ? 0.17 : id === 'seria' || id === 'zelevan' ? 0.105 : id === 'rize' ? 0.11 : 0.135;
  const armLength = id === 'seria' || id === 'zelevan' ? 0.52 : id === 'rize' ? 0.34 : 0.42;
  const legLength = id === 'rize' ? 0.31 : id === 'seria' || id === 'zelevan' ? 0.5 : 0.43;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.39 * options.width, 1.48, 0);
    root.add(arm);
    capsule(arm, armRadius, armLength, cloth, [0, -armLength * 0.58, 0], [1, 1, 1], [0, 0, side * -0.1]);
    part(arm, new THREE.SphereGeometry(armRadius, 10, 8), skin, [0, -armLength - 0.1, 0.025]);
    arms.push(arm);

    const leg = new THREE.Group();
    leg.position.set(side * options.legGap, 0.57, 0);
    root.add(leg);
    capsule(leg, legRadius, legLength, boot, [0, -legLength * 0.64, 0]);
    part(leg, new THREE.BoxGeometry(legRadius * 2.15, 0.14, 0.42), boot, [0, -legLength - 0.12, 0.11]);
    legs.push(leg);
  }

  const head = part(root, new THREE.SphereGeometry(0.31, 16, 12), skin, [0, 2.02, 0],
    [options.head[0], options.head[1], options.head[2]]);
  head.name = 'Head';

  // Face planes, brows and a small nose give the cast a readable expression
  // instead of the featureless toy-like faces from the first blockout pass.
  const eyeWhite = mat('#fff1df', 0.32);
  const iris = mat(id === 'zelevan' ? '#a7a0ee' : id === 'seria' ? '#78c5c9' : '#547b9a', 0.28);
  const pupil = mat('#17212c', 0.2);
  const brow = mat(options.hair ?? '#29252b', 0.78);
  for (const side of [-1, 1]) {
    const white = part(root, new THREE.SphereGeometry(0.082, 14, 10), eyeWhite,
      [side * 0.12, 2.055, 0.274], [1.12, 0.82, 0.52]);
    white.name = 'EyeWhite';
    const eyeIris = part(root, new THREE.SphereGeometry(0.043, 12, 8), iris,
      [side * 0.12, 2.05, 0.309], [1, 1, 0.55]);
    eyeIris.name = 'Iris';
    const eyePupil = part(root, new THREE.SphereGeometry(0.021, 10, 8), pupil,
      [side * 0.12, 2.05, 0.324]);
    eyePupil.name = 'Pupil';
    part(root, new THREE.SphereGeometry(0.012, 8, 6), eyeWhite,
      [side * 0.105, 2.068, 0.334]);
    const eyebrow = part(root, new THREE.BoxGeometry(0.16, 0.035, 0.045), brow,
      [side * 0.12, 2.16, 0.27], undefined, [0, 0, side * -0.12]);
    eyebrow.name = 'Eyebrow';
  }
  part(root, new THREE.SphereGeometry(0.035, 10, 8), mat(options.skin ?? '#e7b99b'), [0, 1.99, 0.302], [0.8, 0.85, 0.8]);
  part(root, new THREE.TorusGeometry(0.055, 0.009, 5, 14, Math.PI), mat('#8d5b53'), [0, 1.91, 0.286], [1, 0.72, 0.7], [0, 0, Math.PI]);
  part(root, new THREE.CylinderGeometry(0.13, 0.15, 0.18, 10), skin, [0, 1.72, 0]);

  // Layered waist and articulated joint guards add real costume construction.
  const belt = part(root, new THREE.BoxGeometry(options.width * 0.88, 0.105, 0.56),
    mat(id === 'asha' ? '#49382b' : '#342d2b', 0.82), [0, 0.91, 0.015]);
  belt.name = 'UtilityBelt';
  part(root, new THREE.BoxGeometry(0.16, 0.13, 0.075), gold, [0, 0.91, 0.3]);
  for (const side of [-1, 1]) {
    const shoulder = part(root, id === 'gran'
      ? new THREE.BoxGeometry(0.34, 0.26, 0.36)
      : new THREE.SphereGeometry(0.16, 12, 9),
    id === 'gran' ? metal : cloth, [side * 0.38 * options.width, 1.48, 0]);
    shoulder.name = 'ShoulderJointGuard';
    part(root, new THREE.TorusGeometry(0.105, 0.025, 6, 12), gold,
      [side * 0.39 * options.width, 1.12, 0.02], [1, 1, 0.7], [Math.PI / 2, 0, 0]);
  }
  for (const side of [-1, 1]) {
    const ear = part(root, new THREE.SphereGeometry(0.075, 10, 8), skin,
      [side * 0.3, 2.0, 0]);
    ear.name = 'Ear';
  }
  part(root, new THREE.SphereGeometry(0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), hair,
    [0, 2.14, -0.025], [1.02, 0.78, 0.98]);
  root.userData.walkArms = arms;
  root.userData.walkLegs = legs;
  root.userData.walkCape = null;
  return { root, skin, cloth, boot, hair, metal, gold, arms, legs };
}

function leon() {
  // Leon's swept fringe is deliberately directional; the right pauldron is
  // larger, while the split tabard and cyan seam stay visible from behind.

  const b = humanoid('leon', { width: 1.02, height: 1.02, depth: 0.95, head: [0.94, 1.08, 0.92], legGap: 0.19, coat: '#263d59', hair: '#20212b', boot: '#202a36' });
  const { root, metal, gold, hair, arms } = b;
  // Swept, angular fringe and short rear crest.
  for (let i = 0; i < 4; i++) capsule(root, 0.075, 0.28, hair, [0.18 - i * 0.1, 2.23 - i * 0.035, 0.16], [1, 1, 0.7], [0, 0, -0.45 + i * 0.16]);
  part(root, new THREE.BoxGeometry(0.18, 0.42, 0.34), mat('#172333', 0.38, 0.68), [-0.4, 1.52, 0], [1.2, 0.9, 1], [0, 0, -0.12]).name = 'Leon_AsymmetricPauldron';
  part(root, new THREE.BoxGeometry(0.58, 0.62, 0.12), mat('#172333', 0.32, 0.72), [0, 1.22, 0.25]);
  part(root, new THREE.BoxGeometry(0.09, 0.52, 0.035), metal, [0.04, 1.24, 0.322], undefined, [0, 0, 0.2]);
  part(root, new THREE.SphereGeometry(0.22, 10, 8), mat('#172333', 0.32, 0.7), [0.43, 1.56, 0], [1.2, 0.75, 1]);
  part(root, new THREE.ConeGeometry(0.48, 1.18, 7), mat('#111923'), [0, 0.82, -0.34], [1, 1, 0.42], [-0.12, 0, 0]).name = 'Leon_SplitTabard';
  part(root, new THREE.BoxGeometry(0.64, 0.1, 0.12), mat('#4b3028'), [0, 0.82, 0.08]);
  const sword = new THREE.Group();
  sword.position.set(0.14, -0.5, 0.2);
  sword.rotation.z = -0.12;
  arms[1].add(sword);
  part(sword, new THREE.BoxGeometry(0.075, 1.12, 0.055), mat('#dceeff', 0.2, 0.88), [0, 0.56, 0]).name = 'Leon_CyanSword';
  part(sword, new THREE.BoxGeometry(0.34, 0.07, 0.1), gold, [0, 0.02, 0]);
  part(sword, new THREE.CylinderGeometry(0.04, 0.04, 0.26, 8), mat('#49352d'), [0, -0.15, 0]);
  arms[1].add(sword);
  return root;
}

function seria() {
  // Seria has two long ash-rose braids and two separate trailing mantle panels.

  const b = humanoid('seria', { width: 0.78, height: 1.16, depth: 0.84, head: [0.92, 1.04, 0.88], legGap: 0.15, coat: '#477f91', hair: '#d9b7a2', skin: '#f0c9b6', boot: '#43565b' });
  const { root, gold, arms } = b;
  // Long ash-rose hair with two independently readable front braids.
  const rose = mat('#d9b7a2');
  capsule(root, 0.12, 0.78, rose, [0, 1.78, -0.25], [1.05, 1, 1.2]);
  // Long rear hair reaches the waist; front braids are built from separate
  // tapered links so they read as braids in profile rather than flat tubes.
  capsule(root, 0.105, 1.12, rose, [-0.29, 1.36, -0.25], [1, 1, 0.9], [-0.08, 0, -0.06]);
  capsule(root, 0.105, 1.12, rose, [0.29, 1.36, -0.25], [1, 1, 0.9], [-0.08, 0, 0.06]);
  for (const side of [-1, 1]) {
    for (let link = 0; link < 5; link++) {
      const braid = part(root, new THREE.SphereGeometry(0.072, 10, 8), rose,
        [side * (0.23 + (link % 2) * 0.025), 1.76 - link * 0.19, 0.13],
        [0.92, 1.3, 0.92], [0, 0, side * (link % 2 ? 0.28 : -0.28)]);
      braid.name = 'BraidLink';
    }
  }
  for (const side of [-1, 1]) {
    capsule(root, 0.065, 0.82, rose, [side * 0.23, 1.47, 0.12], [1, 1, 0.9], [0, 0, side * -0.12]);
    part(root, new THREE.SphereGeometry(0.075, 8, 6), gold, [side * 0.23, 1.0, 0.12]);
    part(root, new THREE.BoxGeometry(0.23, 0.9, 0.06), mat('#d9e8e5'), [side * 0.28, 0.86, -0.22], undefined, [0, 0, side * -0.08]);
  }
  part(root, new THREE.ConeGeometry(0.35, 0.72, 5), mat('#d9e8e5'), [0, 0.96, -0.2], [0.85, 1, 0.25], [Math.PI, 0, 0]);
  part(root, new THREE.OctahedronGeometry(0.11), gold, [0, 1.48, 0.3]);
  const staff = new THREE.Group();
  staff.position.set(0.64, 0.12, 0.12);
  root.add(staff);
  part(staff, new THREE.CylinderGeometry(0.035, 0.05, 1.85, 8), mat('#8a7255'), [0, 0.9, 0]).name = 'Seria_ResonanceStaff';
  part(staff, new THREE.TorusGeometry(0.19, 0.035, 7, 18), gold, [0, 1.85, 0]);
  part(staff, new THREE.OctahedronGeometry(0.16), mat('#8bd3d4', 0.24, 0.38), [0, 2.03, 0]);
  arms[0].add(staff);
  return root;
}

function rize() {
  // Rize is visibly shorter and forward-leaning, with a single oversized goggle.

  const b = humanoid('rize', { width: 0.88, height: 0.83, depth: 0.88, head: [1.12, 1.08, 1.0], legGap: 0.2, coat: '#8b6b9e', hair: '#c9e6e6', skin: '#f0c6aa', boot: '#35404b' });
  const { root, arms } = b;
  // Cropped bob, one oversized goggle, square tool pack and one heat gauntlet.
  part(root, new THREE.SphereGeometry(0.38, 12, 10), mat('#c9e6e6'), [0, 2.18, -0.03], [1.08, 0.78, 1]);
  capsule(root, 0.09, 0.3, mat('#c9e6e6'), [-0.18, 2.25, 0.18], [1, 1, 0.7], [0, 0, 0.48]);
  part(root, new THREE.BoxGeometry(0.12, 0.16, 0.12), mat('#d9b36d', 0.4, 0.55), [-0.3, 2.1, 0.25]);
  capsule(root, 0.09, 0.34, mat('#c9e6e6'), [0.25, 2.02, 0.12], [1, 1, 0.8], [0, 0, -0.35]);
  part(root, new THREE.TorusGeometry(0.19, 0.055, 8, 18), mat('#d9b36d', 0.35, 0.65), [0.14, 2.04, 0.29]).name = 'Rize_OversizedGoggle';
  part(root, new THREE.CircleGeometry(0.13, 16), mat('#78cbd0', 0.25, 0.25), [0.14, 2.04, 0.34]);
  part(root, new THREE.BoxGeometry(0.62, 0.72, 0.42), mat('#35404b'), [0, 1.2, -0.38]).name = 'Rize_ToolPack';
  part(root, new THREE.CylinderGeometry(0.19, 0.19, 0.62, 8), mat('#d9b36d', 0.4, 0.5), [0, 1.58, -0.62], undefined, [Math.PI / 2, 0, 0]);
  part(root, new THREE.BoxGeometry(0.28, 0.48, 0.24), mat('#c17d49', 0.68), [-0.44, 1.18, 0.02]);
  part(root, new THREE.BoxGeometry(0.2, 0.34, 0.2), mat('#e0a34f', 0.4, 0.45), [-0.44, 1.18, 0.16]).name = 'Rize_HeatGauntlet';
  const tool = new THREE.Group();
  tool.position.set(0.12, -0.5, 0.18);
  arms[1].add(tool);
  part(tool, new THREE.BoxGeometry(0.12, 0.68, 0.12), mat('#8a7255'), [0, 0.25, 0]);
  part(tool, new THREE.BoxGeometry(0.34, 0.16, 0.2), mat('#d9b36d', 0.4, 0.65), [0, 0.55, 0]);
  arms[1].add(tool);
  return root;
}

function gran() {
  // Gran's broad chest, squared shoulders and low stance remain the widest silhouette.

  const b = humanoid('gran', { width: 1.42, height: 1.08, depth: 1.2, head: [1.1, 0.98, 1.04], legGap: 0.25, coat: '#435b69', hair: '#292d32', skin: '#c99579', boot: '#29343d' });
  const { root, metal, gold } = b;
  part(root, new THREE.BoxGeometry(0.82, 0.76, 0.22), mat('#687b88', 0.34, 0.68), [0, 1.22, 0.23]);
  part(root, new THREE.BoxGeometry(0.72, 0.12, 0.1), gold, [0, 1.5, 0.31]);
  for (const side of [-1, 1]) {
    part(root, new THREE.BoxGeometry(0.28, 0.3, 0.08), metal, [side * 0.24, 0.62, 0.25]);
    part(root, new THREE.BoxGeometry(0.18, 0.2, 0.08), gold, [side * 0.24, 0.62, 0.31]);
  }
  for (const side of [-1, 1]) {
    part(root, new THREE.BoxGeometry(0.38, 0.3, 0.34), metal, [side * 0.58, 1.55, 0], undefined, [0, 0, side * -0.12]);
    part(root, new THREE.BoxGeometry(0.32, 0.45, 0.1), mat('#29343d', 0.5, 0.6), [side * 0.23, 0.79, 0.2]);
  }
  // Beard and close-cropped hair give him a different face profile.
  part(root, new THREE.ConeGeometry(0.2, 0.42, 7), mat('#292d32'), [0, 1.78, 0.24], [1.1, 1, 0.6], [Math.PI, 0, 0]);
  part(root, new THREE.BoxGeometry(0.44, 0.1, 0.12), gold, [0, 0.82, 0.33]);
  const shield = new THREE.Group();
  shield.position.set(-0.78, 1.0, 0.22);
  root.add(shield);
  part(shield, new THREE.CylinderGeometry(0.48, 0.42, 0.13, 6), mat('#7e8d95', 0.3, 0.75), [0, 0, 0], [1, 1.2, 0.55], [Math.PI / 2, 0, 0]).name = 'Gran_TowerShield';
  part(shield, new THREE.BoxGeometry(0.08, 0.8, 0.04), gold, [0, 0, 0.08]);
  const greatsword = new THREE.Group();
  greatsword.position.set(0.14, -0.42, 0.2);
  b.arms[1].add(greatsword);
  part(greatsword, new THREE.BoxGeometry(0.14, 1.25, 0.07), metal, [0, 0.65, 0]).name = 'Gran_Greatsword';
  part(greatsword, new THREE.BoxGeometry(0.42, 0.09, 0.12), gold, [0, 0.05, 0]);
  return root;
}

function asha() {
  // Asha's raised auburn ponytail and one-sided fur guard define her outline.

  const b = humanoid('asha', { width: 1.0, height: 0.92, depth: 0.9, head: [0.92, 1.0, 0.9], legGap: 0.21, coat: '#a65f3d', hair: '#8d452f', skin: '#dca98b', boot: '#4a4935' });
  const { root, arms } = b;
  const hair = mat('#8d452f');
  capsule(root, 0.105, 0.72, hair, [0.02, 2.39, -0.22], [1, 1, 1], [-0.72, 0, -0.18]);
  part(root, new THREE.SphereGeometry(0.14, 12, 10), mat('#d5b16b'), [0.02, 2.18, -0.19]);
  capsule(root, 0.07, 0.46, hair, [0.06, 2.55, -0.47], [1, 1, 0.85], [-0.85, 0, -0.12]);
  part(root, new THREE.SphereGeometry(0.14, 10, 8), mat('#d5b16b'), [0, 2.2, -0.2]);
  // Layered hunter kit: a compact hide mantle, bone charms and a back quiver
  // make Asha read as a field hunter rather than a recoloured generic fighter.
  part(root, new THREE.SphereGeometry(0.28, 10, 8), mat('#6e513a'), [-0.42, 1.55, 0], [1.3, 0.7, 1.1]);
  part(root, new THREE.BoxGeometry(0.2, 0.56, 0.18), mat('#4a4935'), [-0.22, 0.38, 0.08]);
  part(root, new THREE.BoxGeometry(0.14, 0.48, 0.14), mat('#a65f3d'), [0.24, 0.42, 0.08]);
  const hide = mat('#6b5039', 0.94);
  const bone = mat('#dfd0ad', 0.88);
  // One-sided layered shoulder mantle with visible hide fringe.
  part(root, new THREE.BoxGeometry(0.42, 0.18, 0.34), hide, [-0.42, 1.69, -0.02], undefined, [0, 0, -0.18]);
  for (let fringe = 0; fringe < 5; fringe++) {
    const x = -0.59 + fringe * 0.085;
    part(root, new THREE.ConeGeometry(0.045, 0.2 + (fringe % 2) * 0.05, 5), bone,
      [x, 1.56, 0.04], undefined, [0, 0, Math.PI]);
  }
  // Small carved bone talismans hang from the belt and move with her hips.
  const charmCord = part(root, new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5),
    mat('#3c3025'), [0.34, 0.79, 0.23], undefined, [0, 0, -0.35]);
  charmCord.name = 'BoneCharmCord';
  for (let charm = 0; charm < 3; charm++) {
    const tooth = part(root, new THREE.ConeGeometry(0.045, 0.16, 5), bone,
      [0.31 + charm * 0.075, 0.67 - (charm % 2) * 0.04, 0.24], undefined, [Math.PI, 0, 0]);
    tooth.name = 'HunterTalisman';
  }
  // Compact diagonal quiver and exposed arrow fletching break the rear outline.
  const quiver = new THREE.Group();
  quiver.position.set(-0.43, 1.13, -0.36);
  quiver.rotation.z = -0.24;
  root.add(quiver);
  part(quiver, new THREE.CylinderGeometry(0.105, 0.13, 0.72, 7), hide, [0, 0, 0]).name = 'Asha_Quiver';
  for (let arrow = 0; arrow < 3; arrow++) {
    const shaft = part(quiver, new THREE.CylinderGeometry(0.012, 0.012, 0.48, 5),
      mat('#b99a6b'), [(arrow - 1) * 0.055, 0.43, 0.015]);
    shaft.rotation.z = (arrow - 1) * 0.08;
    part(quiver, new THREE.ConeGeometry(0.035, 0.1, 5), bone,
      [(arrow - 1) * 0.055, 0.69, 0.015]);
    part(quiver, new THREE.BoxGeometry(0.07, 0.11, 0.025), mat('#a65f3d'),
      [(arrow - 1) * 0.055, 0.2, 0.015], undefined, [0, 0, (arrow - 1) * 0.35]);
  }
  for (const side of [-1, 1]) {
    const dagger = new THREE.Group();
    dagger.position.set(0, -0.62, 0.22);
    dagger.rotation.z = side * -0.18;
    arms[side === -1 ? 0 : 1].add(dagger);
    part(dagger, new THREE.CylinderGeometry(0.035, 0.035, 0.24, 6), mat('#4a4935'), [0, 0, 0]).name = 'Asha_DaggerHandle';
    part(dagger, new THREE.ConeGeometry(0.075, 0.48, 5), mat('#d8d0b8', 0.3, 0.68), [0, 0.34, 0], undefined, [Math.PI, 0, 0]);
    arms[side === -1 ? 0 : 1].add(dagger);
  }
  return root;
}

function zelevan() {
  // Zelevan's narrow, high silhouette is framed by a long asymmetric mantle.

  const b = humanoid('zelevan', { width: 0.72, height: 1.3, depth: 0.8, head: [0.9, 1.1, 0.88], legGap: 0.14, coat: '#3d315b', hair: '#b7bfd8', skin: '#e5d4cb', boot: '#171b31' });
  const { root } = b;
  const paleHair = mat('#b7bfd8');
  capsule(root, 0.09, 1.0, paleHair, [0, 1.58, -0.28], [1, 1, 1], [-0.4, 0, 0]);
  capsule(root, 0.1, 0.58, paleHair, [0.22, 2.04, 0.16], [1, 1, 0.7], [0, 0, -0.24]);
  part(root, new THREE.ConeGeometry(0.56, 1.52, 7), mat('#171b31'), [0, 0.82, -0.1], [1, 1, 0.55]);
  part(root, new THREE.BoxGeometry(0.56, 0.26, 0.2), mat('#3d315b'), [0, 1.55, 0]);
  part(root, new THREE.BoxGeometry(0.34, 0.42, 0.18), mat('#3d315b'), [0, 1.68, 0.2]);
  for (let star = 0; star < 7; star++) {
    const angle = star * Math.PI * 2 / 7;
    const stitch = part(root, new THREE.SphereGeometry(0.025, 7, 6), mat('#b9b1ef', 0.35, 0.45),
      [Math.cos(angle) * 0.22, 0.98 + (star % 3) * 0.12, 0.19]);
    stitch.name = 'ConstellationStitch';
  }
  const staff = new THREE.Group();
  staff.position.set(0.6, 0.1, 0.1);
  root.add(staff);
  part(staff, new THREE.CylinderGeometry(0.035, 0.045, 1.9, 8), mat('#8e83d8', 0.35, 0.48), [0, 0.95, 0]).name = 'Zelevan_TimeStaff';
  part(staff, new THREE.TorusGeometry(0.22, 0.035, 8, 20), mat('#8e83d8', 0.35, 0.48), [0, 1.95, 0]);
  for (let i = 0; i < 3; i++) {
    const crystal = part(root, new THREE.OctahedronGeometry(0.14), mat('#9c91e8', 0.25, 0.32),
      [(i - 1) * 0.42, 2.2 + Math.abs(i - 1) * 0.12, -0.35]);
    crystal.rotation.z = i * 0.62;
    crystal.name = 'Zelevan_FloatingCrystal';
  }
  return root;
}

function gear() {
  const root = new THREE.Group();
  root.name = 'Party_gear';
  root.userData.characterId = 'gear';
  const shell = mat('#647985', 0.36, 0.62);
  const dark = mat('#26333a', 0.42, 0.58);
  const glow = new THREE.MeshStandardMaterial({ color: '#77d7ce', emissive: '#77d7ce', emissiveIntensity: 1.8, metalness: 0.3, roughness: 0.24 });
  // A compact, non-humanoid chassis with a single offset clamp and a low sensor bar.
  part(root, new THREE.BoxGeometry(0.9, 0.78, 0.66), shell, [0, 1.1, 0]);
  part(root, new THREE.BoxGeometry(0.66, 0.14, 0.12), dark, [0, 1.76, 0.08]);
  part(root, new THREE.BoxGeometry(0.48, 0.055, 0.04), glow, [0, 1.76, 0.15]).name = 'Gear_SensorBar';
  part(root, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), glow, [0, 1.1, 0.36], undefined, [Math.PI / 2, 0, 0]).name = 'Gear_ExposedCore';
  part(root, new THREE.TorusGeometry(0.31, 0.045, 8, 24), mat('#d4b06b', 0.3, 0.78),
    [0, 1.1, 0.41], undefined, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    for (let bolt = 0; bolt < 3; bolt++) {
      part(root, new THREE.SphereGeometry(0.035, 8, 6), mat('#d6dce0', 0.28, 0.82),
        [side * 0.35, 1.42 - bolt * 0.28, 0.34]);
    }
  }
  for (const side of [-1, 1]) {
    part(root, new THREE.SphereGeometry(0.19, 10, 8), dark, [side * 0.54, 1.08, 0]);
    part(root, new THREE.CylinderGeometry(0.15, 0.17, 0.72, 8), dark, [side * 0.62, 0.58, 0]);
    part(root, new THREE.BoxGeometry(0.16, 0.12, 0.36), shell, [side * 0.62, 0.17, 0.12]);
    const fin = part(root, new THREE.BoxGeometry(0.12, 0.58, 0.22), dark, [side * 0.34, 1.55, -0.44]);
    fin.rotation.z = side * 0.18;
  }
  const clamp = new THREE.Group();
  clamp.position.set(0.66, 1.12, 0.12);
  root.add(clamp);
  part(clamp, new THREE.BoxGeometry(0.28, 0.42, 0.24), shell, [0, 0, 0]).name = 'Gear_ClampBase';
  part(clamp, new THREE.BoxGeometry(0.12, 0.42, 0.16), dark, [0, -0.36, 0]);
  for (const side of [-1, 1]) part(clamp, new THREE.BoxGeometry(0.12, 0.34, 0.16), shell, [side * 0.18, -0.68, 0]);
  root.userData.clamp = clamp;
  return root;
}

export function createPartyModel(id: PartyCharacterId): THREE.Group {
  const model = (() => {
    switch (id) {
      case 'leon': return leon();
      case 'seria': return seria();
      case 'rize': return rize();
      case 'gran': return gran();
      case 'gear': return gear();
      case 'asha': return asha();
      case 'zelevan': return zelevan();
    }
  })();

  // The authored design bible is the source of truth for the full-body
  // proportions; applying it here prevents the seven meshes drifting toward
  // one shared default scale as their detail work evolves.
  const proportions: Record<PartyCharacterId, [number, number, number]> = {
    leon: [0.96, 1.04, 0.94],
    seria: [0.88, 1.08, 0.9],
    rize: [0.82, 0.88, 0.86],
    gran: [1.22, 1.02, 1.14],
    gear: [1.16, 1.08, 1.12],
    asha: [0.94, 0.96, 0.88],
    zelevan: [0.9, 1.2, 0.88]
  };
  model.scale.set(...proportions[id]);
  return model;
}
