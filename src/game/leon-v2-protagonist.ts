import * as THREE from 'three';

const mat = (color: string, roughness = 0.76, metalness = 0.04) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
  name: string, position: [number, number, number], scale?: [number, number, number],
  rotation?: [number, number, number]) {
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

function capsule(parent: THREE.Object3D, name: string, radius: number, length: number,
  material: THREE.Material, position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0]) {
  return part(parent, new THREE.CapsuleGeometry(radius, length, 6, 12), material, name, position,
    [1, 1, 1], rotation);
}

/** Detailed Leon model v2. Keeps the existing walkArms/walkLegs pivot contract. */
export function createLeonV2Protagonist(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Party_leon';
  root.userData.characterId = 'leon';
  root.userData.design = 'leon-v2-steampunk-mechanic';

  const skin = mat('#e8b995'), hair = mat('#70452e'), hairHi = mat('#895638');
  const teal = mat('#174f4f'), tealHi = mat('#397d79'), cream = mat('#e8ddc4');
  const leather = mat('#70472f'), leatherHi = mat('#96643e');
  const pants = mat('#49352e'), boot = mat('#65432f');
  const brass = mat('#bd914c', .38, .68), steel = mat('#9ba8a5', .32, .72);
  const cyan = mat('#43cbd0', .24, .78), white = mat('#fff4e5', .3);
  const iris = mat('#a66b35', .28), pupil = mat('#241b16', .2);

  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.name = side < 0 ? 'Leon_LeftLeg' : 'Leon_RightLeg';
    leg.position.set(side * .19, .86, 0);
    root.add(leg);
    capsule(leg, 'TailoredTrouser', .145, .56, pants, [0, -.34, 0]);
    part(leg, new THREE.SphereGeometry(.16, 12, 10), pants, 'KneeFold', [0, -.54, .015], [1, .7, 1]);
    part(leg, new THREE.BoxGeometry(.31, .16, .34), leatherHi, 'BootCuff', [0, -.66, 0]);
    part(leg, new THREE.BoxGeometry(.31, .18, .46), boot, 'LeatherBoot', [0, -.79, .10]);
    part(leg, new THREE.BoxGeometry(.33, .065, .48), mat('#342720'), 'BootSole', [0, -.89, .11]);
    part(leg, new THREE.BoxGeometry(.23, .07, .035), brass, 'BootBuckle', [0, -.66, .19]);
    for (let i = 0; i < 4; i++) {
      part(leg, new THREE.BoxGeometry(.17, .018, .02), cream, 'BootLace_' + i,
        [0, -.70 - i * .045, .235], undefined, [0, 0, i % 2 ? .16 : -.16]);
    }
    legs.push(leg);
  }

  // Layered shirt, short jacket, asymmetric shoulder armor and crossing harness.
  capsule(root, 'Torso', .29, .53, teal, [0, 1.43, 0]);
  capsule(root, 'CreamShirt', .25, .49, cream, [0, 1.43, 0]);
  part(root, new THREE.BoxGeometry(.68, .69, .42), teal, 'ShortTealJacket', [0, 1.43, 0]);
  part(root, new THREE.BoxGeometry(.17, .60, .035), cream, 'OpenShirtPanel', [0, 1.43, .224]);
  for (const side of [-1, 1]) {
    part(root, new THREE.BoxGeometry(.29, .22, .30), leather, side < 0 ? 'Leon_AsymmetricPauldron' : 'ShoulderPatch',
      [side * .34, 1.74, 0], undefined, [0, 0, side * -.12]);
    for (let i = 0; i < 3; i++) {
      part(root, new THREE.SphereGeometry(.025, 8, 6), brass, 'PauldronRivet',
        [side * .34, 1.68 + i * .055, .16]);
    }
    capsule(root, 'JacketSleeve', .105, .35, tealHi, [side * .43, 1.57, 0], [0, 0, side * Math.PI / 2]);
    part(root, new THREE.BoxGeometry(.20, .11, .19), cream, 'RolledCuff', [side * .55, 1.38, 0]);
  }
  // Independent arm pivots for locomotion and weapon posing.
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.name = side < 0 ? 'Leon_LeftArm' : 'Leon_RightArm';
    arm.position.set(side * .36, 1.68, 0);
    root.add(arm);
    capsule(arm, 'Forearm', .078, .20, skin, [side * .18, -.27, .015], [0, 0, side * Math.PI / 2]);
    part(arm, new THREE.BoxGeometry(.17, .13, .17), leather, 'FingerlessGlove', [side * .29, -.39, .04]);
    for (let f = 0; f < 3; f++) {
      part(arm, new THREE.SphereGeometry(.025, 8, 6), skin, 'Finger_' + f,
        [side * (.25 + f * .045), -.47, .10]);
    }
    part(arm, new THREE.BoxGeometry(.06, .11, .18), brass, 'GloveBuckle', [side * .28, -.34, .13]);
    arms.push(arm);
  }
  // Belt, pouches and back-mounted tool pack.
  part(root, new THREE.BoxGeometry(.72, .10, .43), leather, 'UtilityBelt', [0, 1.04, 0]);
  part(root, new THREE.BoxGeometry(.16, .14, .04), brass, 'BeltBuckle', [0, 1.04, .235]);
  part(root, new THREE.BoxGeometry(.56, .16, .08), teal, 'Leon_SplitTabard', [0, .91, -.23]);
  for (const side of [-1, 1]) {
    part(root, new THREE.BoxGeometry(.19, .24, .16), leather, 'ToolPouch', [side * .35, .89, .13]);
    part(root, new THREE.BoxGeometry(.18, .06, .03), leatherHi, 'PouchFlap', [side * .35, .99, .22]);
    part(root, new THREE.SphereGeometry(.025, 8, 6), brass, 'PouchClasp', [side * .35, .97, .245]);
    part(root, new THREE.CylinderGeometry(.025, .025, .76, 8), leatherHi, 'BackHarness',
      [side * -.01, 1.47, -.22], undefined, [0, 0, side * .40]);
  }
  part(root, new THREE.BoxGeometry(.34, .38, .16), leather, 'BackToolPack', [0, 1.42, -.25]);

  // Face with layered eyes, brows and a friendly expression.
  const head = new THREE.Group();
  head.name = 'Leon_HeadPivot';
  head.position.set(0, 2.08, 0);
  root.add(head);
  part(head, new THREE.SphereGeometry(.31, 24, 18), skin, 'Head', [0, 0, 0], [.94, 1.08, .9]);
  for (const side of [-1, 1]) {
    part(head, new THREE.SphereGeometry(.07, 12, 10), skin, 'Ear', [side * .29, -.02, 0]);
    part(head, new THREE.SphereGeometry(.078, 16, 12), white, 'EyeWhite', [side * .115, .025, .267], [1, .86, .48]);
    part(head, new THREE.SphereGeometry(.044, 14, 10), iris, 'Iris', [side * .115, .022, .302], [1, 1, .55]);
    part(head, new THREE.SphereGeometry(.023, 12, 8), pupil, 'Pupil', [side * .115, .022, .319]);
    part(head, new THREE.SphereGeometry(.012, 8, 6), white, 'EyeHighlight', [side * .10, .04, .33]);
    part(head, new THREE.BoxGeometry(.15, .035, .035), hair, 'Eyebrow',
      [side * .115, .12, .27], undefined, [0, 0, side * -.12]);
  }
  part(head, new THREE.SphereGeometry(.025, 10, 8), skin, 'Nose', [0, -.04, .31]);
  part(head, new THREE.TorusGeometry(.06, .009, 6, 18, Math.PI), mat('#8d4c42'), 'Smile',
    [0, -.105, .285], [1, .72, .7], [0, 0, Math.PI]);

  // Tousled hair silhouette and brass goggles.
  part(head, new THREE.SphereGeometry(.32, 18, 14), hair, 'HairCap', [0, .17, -.045], [1.05, .76, 1]);
  const spikes: Array<[number, number, number, number]> = [
    [-.25,.35,-.02,-.38],[-.10,.43,-.04,-.12],[.08,.45,-.03,.12],[.25,.36,-.02,.42],
    [-.30,.22,.08,-.7],[.30,.23,.08,.7],[-.16,.25,.20,-.25],[.14,.26,.20,.28]
  ];
  spikes.forEach(([x,y,z,tilt],i) => part(head, new THREE.ConeGeometry(.095,.24,7), i % 3 ? hair : hairHi,
    'HairLock_' + i, [x,y,z], undefined, [0,0,tilt]));
  const goggles = new THREE.Group();
  goggles.name = 'ForeheadGoggles';
  goggles.position.set(0, .31, .19);
  head.add(goggles);
  for (const side of [-1, 1]) {
    part(goggles, new THREE.TorusGeometry(.14,.032,10,28), brass, 'GoggleRim', [side * .145,0,.02]);
    part(goggles, new THREE.CircleGeometry(.108,24), mat('#91a7c5',.22,.48), 'GoggleLens', [side * .145,0,.045]);
  }
  part(goggles, new THREE.BoxGeometry(.12,.04,.05), brass, 'GoggleBridge', [0,0,.02]);

  // Wrench, screwdriver and compact cyan-edged workshop blade.
  const wrench = new THREE.Group();
  wrench.name = 'BeltWrench';
  wrench.position.set(.47,.77,.20);
  root.add(wrench);
  part(wrench,new THREE.CylinderGeometry(.025,.025,.27,10),steel,'WrenchHandle',[0,-.02,0]);
  part(wrench,new THREE.TorusGeometry(.055,.018,6,14,Math.PI),steel,'WrenchJaw',[0,.13,0]);
  part(root,new THREE.CylinderGeometry(.018,.018,.23,8),steel,'ScrewdriverShaft',[-.47,.81,.19]);
  part(root,new THREE.SphereGeometry(.045,10,8),leatherHi,'ScrewdriverGrip',[-.47,.94,.19]);
  const blade = new THREE.Group();
  blade.name = 'Leon_CyanSword';
  blade.position.set(.56,.72,-.02);
  blade.rotation.z = -.18;
  root.add(blade);
  part(blade,new THREE.BoxGeometry(.055,.45,.045),cyan,'CyanBlade',[0,.25,0]);
  part(blade,new THREE.BoxGeometry(.18,.045,.07),brass,'BladeGuard',[0,.015,0]);

  root.userData.walkArms = arms;
  root.userData.walkLegs = legs;
  root.userData.walkCape = null;
  root.userData.rig = { root, head, arms, legs };
  root.userData.assetVersion = '2.0';
  root.userData.animationSupport = ['idle', 'walk', 'run', 'attack', 'hit', 'victory'];
  return root;
}
