import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import { addEpicWorldBackdrop } from './game/epic-world';
import { CHARACTER_DESIGNS, type CharacterDesignId } from './game/character-designs';
import { createPartyModel } from './game/party-models';
import { CHARACTER_ASSETS_CONFIGURED, configureCharacterAssetLoaders, disposeCharacter, loadCharacterIntoGroup, type CharacterAnimationController, type PartyCharacterId } from './game/external-character-runtime';
import { getFollowerTarget } from './game/companion-follow';
import { updateCharacterLocomotion } from './game/character-motion';
import { VILLAGER_APPEARANCES } from './game/villager-appearances';
import { INITIAL_STATE, movePlayer, healPlayer, useSkill, serializeState, deserializeState, type Direction, type GameState, type MapId } from './game/state';
import { beginDialogue, advanceDialogue, type DialogueLine, type DialogueSession } from './game/dialogue';
import { getEnemyIntent, resolveEnemyIntent, type EnemyIntent } from './game/battle-ai';
import { advanceRuinPuzzle, RUIN_SEAL_SEQUENCE, type RuinSeal } from './game/ruin-puzzle';
import { activateWaterRune } from './game/water-runes';
import { activateArchiveRelay } from './game/archive-relays';
import { activatePowerCell } from './game/power-cells';
import { activateRiftAnchor } from './game/rift-anchors';
import { activateFutureData } from './game/future-data';
import { activateQueenSeal } from './game/queen-seals';
import { activateConvergenceFragment } from './game/convergence-fragments';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const boot = $('boot');
const app = $('app');
let state: GameState = { ...INITIAL_STATE };
declare global { interface Window { __gameDebug?: () => Readonly<GameState> } }
window.__gameDebug = () => ({ ...state });

let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  boot.textContent = `3D表示を開始できませんでした。SafariのWebGL設定を確認してください。 ${String(error)}`;
  throw error;
}
const isCompactScreen = window.matchMedia('(max-width: 760px)').matches;
const renderPixelRatio = Math.min(window.devicePixelRatio || 1, isCompactScreen ? 1.2 : 1.5);
renderer.setPixelRatio(renderPixelRatio);
configureCharacterAssetLoaders(renderer);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
app.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9cbd2');
scene.fog = new THREE.FogExp2('#a9cbd2', 0.011);
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
let cameraZoom = 1;
const MIN_CAMERA_ZOOM = 0.68;
const MAX_CAMERA_ZOOM = 1.65;
function setCameraZoom(value: number) {
  cameraZoom = THREE.MathUtils.clamp(value, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM);
  const readout = $('zoom-level');
  if (readout) readout.textContent = `${Math.round(cameraZoom * 100)}%`;
}
function changeCameraZoom(amount: number) {
  setCameraZoom(cameraZoom + amount);
}
const zoomPointers = new Map<number, THREE.Vector2>();
let pinchStartDistance = 0;
let pinchStartZoom = cameraZoom;
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch') return;
  zoomPointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
  if (zoomPointers.size === 2) {
    const points = [...zoomPointers.values()];
    pinchStartDistance = points[0].distanceTo(points[1]);
    pinchStartZoom = cameraZoom;
  }
});
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!zoomPointers.has(event.pointerId)) return;
  zoomPointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
  if (zoomPointers.size < 2 || pinchStartDistance <= 0) return;
  const points = [...zoomPointers.values()];
  const distance = points[0].distanceTo(points[1]);
  setCameraZoom(pinchStartZoom * distance / pinchStartDistance);
});
const releaseZoomPointer = (event: PointerEvent) => {
  zoomPointers.delete(event.pointerId);
  if (zoomPointers.size < 2) pinchStartDistance = 0;
};
renderer.domElement.addEventListener('pointerup', releaseZoomPointer);
renderer.domElement.addEventListener('pointercancel', releaseZoomPointer);
renderer.domElement.addEventListener('lostpointercapture', releaseZoomPointer);
renderer.domElement.addEventListener('wheel', (event) => {
  event.preventDefault();
  changeCameraZoom(event.deltaY < 0 ? 0.08 : -0.08);
}, { passive: false });
scene.add(new THREE.HemisphereLight(0xdff5ff, 0x46513c, 1.8));
const sun = new THREE.DirectionalLight(0xffdfb4, 2.8);
sun.position.set(-18, 28, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(isCompactScreen ? 1024 : 1536, isCompactScreen ? 1024 : 1536);
sun.shadow.camera.left = -35;
sun.shadow.camera.right = 35;
sun.shadow.camera.top = 35;
sun.shadow.camera.bottom = -35;
scene.add(sun);
const fillLight = new THREE.DirectionalLight(0x91c9ff, 0.55);
fillLight.position.set(14, 9, -18);
scene.add(fillLight);
addEpicWorldBackdrop(scene);

const material = (color: string, roughness = 0.86, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function addMesh(geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function addBox(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, parent: THREE.Object3D = scene) {
  return addMesh(new THREE.BoxGeometry(sx, sy, sz), material(color), x, y, z, parent);
}

function makeRoofMaterial(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#78665a';
    context.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 10; row += 1) {
      const offset = row % 2 === 0 ? 0 : -16;
      for (let column = -1; column < 9; column += 1) {
        const x = column * 32 + offset;
        const y = row * 26;
        context.fillStyle = row % 2 === 0 ? '#a69a89' : '#8d8174';
        context.fillRect(x + 1, y + 1, 30, 24);
        context.fillStyle = 'rgba(255,255,255,0.15)';
        context.fillRect(x + 2, y + 2, 27, 2);
        context.fillStyle = 'rgba(35,25,20,0.28)';
        context.fillRect(x + 1, y + 22, 30, 3);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 3);
  return new THREE.MeshStandardMaterial({ color, map: texture, roughness: 0.9 });
}

// Gently rolling terrain with a procedural, tileable soil-and-grass surface.
const terrainGeometry = new THREE.PlaneGeometry(140, 140, 112, 112);
const terrainPositions = terrainGeometry.attributes.position as THREE.BufferAttribute;
const terrainColors: number[] = [];
const terrainColor = new THREE.Color();
for (let i = 0; i < terrainPositions.count; i += 1) {
  const x = terrainPositions.getX(i);
  const z = terrainPositions.getY(i);
  const broad = Math.sin(x * 0.105 + Math.cos(z * 0.08)) * 0.11 + Math.cos(z * 0.13 - x * 0.04) * 0.07;
  const detail = Math.sin(x * 0.48 + z * 0.31) * Math.cos(z * 0.39 - x * 0.22) * 0.025;
  terrainPositions.setZ(i, broad + detail);
  const shade = THREE.MathUtils.clamp(0.88 + broad * 0.65 + detail * 1.8, 0.72, 1.02);
  terrainColor.set('#81966b').multiplyScalar(shade);
  terrainColors.push(terrainColor.r, terrainColor.g, terrainColor.b);
}
terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
terrainGeometry.computeVertexNormals();
const terrainCanvas = document.createElement('canvas');
terrainCanvas.width = terrainCanvas.height = 512;
const terrainContext = terrainCanvas.getContext('2d');
if (terrainContext) {
  const image = terrainContext.createImageData(512, 512);
  for (let i = 0; i < image.data.length; i += 4) {
    const grain = Math.random() * 34;
    const moss = Math.random() * 18;
    image.data[i] = 104 + grain;
    image.data[i + 1] = 119 + grain + moss;
    image.data[i + 2] = 76 + grain * 0.45;
    image.data[i + 3] = 255;
  }
  terrainContext.putImageData(image, 0, 0);
}
const terrainTexture = new THREE.CanvasTexture(terrainCanvas);
terrainTexture.wrapS = terrainTexture.wrapT = THREE.RepeatWrapping;
terrainTexture.repeat.set(18, 18);
terrainTexture.colorSpace = THREE.SRGBColorSpace;
const terrainMaterial = new THREE.MeshStandardMaterial({
  color: '#ffffff', map: terrainTexture, vertexColors: true, roughness: 1
});
const ground = addMesh(terrainGeometry, terrainMaterial, 0, -0.13, 0);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

// Thousands of instanced grass blades add readable foreground texture at low draw-call cost.
const grassGeometry = new THREE.ConeGeometry(0.055, 0.42, 3);
grassGeometry.translate(0, 0.21, 0);
const grassMaterial = new THREE.MeshStandardMaterial({ color: '#78945d', roughness: 0.94 });
const grassInstances = new THREE.InstancedMesh(grassGeometry, grassMaterial, 1250);
const grassDummy = new THREE.Object3D();
let grassCount = 0;
for (let i = 0; i < 1250; i += 1) {
  const x = (Math.sin(i * 127.1) * 0.5 + 0.5) * 66 - 33;
  const z = (Math.cos(i * 311.7) * 0.5 + 0.5) * 66 - 33;
  // Keep the plaza, road, and house entrances readable and unobstructed.
  if ((Math.abs(x) < 5.2 && z > -11 && z < 20) ||
      (Math.abs(x + 10) < 5 && Math.abs(z + 2) < 5) ||
      (Math.abs(x - 10) < 5 && Math.abs(z + 5) < 5) ||
      (Math.abs(x + 11) < 5 && Math.abs(z - 9) < 5) ||
      (Math.abs(x - 12) < 5 && Math.abs(z - 10) < 5)) continue;
  grassDummy.position.set(x, -0.02, z);
  grassDummy.rotation.set(0, (i * 2.399) % (Math.PI * 2), (Math.sin(i * 9.7) * 0.5) * 0.22);
  const scale = 0.55 + (i % 7) * 0.11;
  grassDummy.scale.set(scale, scale, scale);
  grassDummy.updateMatrix();
  grassInstances.setMatrixAt(grassCount++, grassDummy.matrix);
}
grassInstances.count = grassCount;
grassInstances.castShadow = false;
grassInstances.receiveShadow = true;
scene.add(grassInstances);

const roadCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 20), new THREE.Vector3(1, 0, 10),
  new THREE.Vector3(0, 0, 2), new THREE.Vector3(-2, 0, -5),
  new THREE.Vector3(-8, 0, -12), new THREE.Vector3(-4, 0, -20),
  new THREE.Vector3(0, 0, -29)
]);
const roadPoints = roadCurve.getPoints(90);
const roadShape = new THREE.Shape();
const roadLeft: THREE.Vector2[] = [];
const roadRight: THREE.Vector2[] = [];
roadPoints.forEach((point, index) => {
  const before = roadPoints[Math.max(0, index - 1)];
  const after = roadPoints[Math.min(roadPoints.length - 1, index + 1)];
  const dx = after.x - before.x;
  const dz = after.z - before.z;
  const length = Math.hypot(dx, dz) || 1;
  roadLeft.push(new THREE.Vector2(point.x - dz / length * 1.65, -point.z - dx / length * 1.65));
  roadRight.push(new THREE.Vector2(point.x + dz / length * 1.65, -point.z + dx / length * 1.65));
});
roadShape.moveTo(roadLeft[0].x, roadLeft[0].y);
roadLeft.slice(1).forEach(p => roadShape.lineTo(p.x, p.y));
roadRight.reverse().forEach(p => roadShape.lineTo(p.x, p.y));
roadShape.closePath();
const flatRoad = addMesh(new THREE.ShapeGeometry(roadShape), material('#c9b58e'), 0, -0.105, 0);
flatRoad.rotation.x = -Math.PI / 2;
flatRoad.castShadow = false;
flatRoad.receiveShadow = true;

const collisionCircles: Array<{ x: number; z: number; radius: number }> = [];
const houses: THREE.Group[] = [];
function addTree(x: number, z: number, scale = 1) {
  collisionCircles.push({ x, z, radius: 0.9 * scale });
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  scene.add(group);

  const bark = new THREE.MeshStandardMaterial({ color: '#59402e', roughness: 0.96 });
  const barkLight = new THREE.MeshStandardMaterial({ color: '#79563a', roughness: 0.92 });
  const leafMaterials = ['#315b43', '#3e704e', '#4c8057', '#5b8b5c'].map(
    color => new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
  );
  const trunk = addMesh(new THREE.CylinderGeometry(0.22, 0.38, 3.25, 12, 4), bark, 0, 1.62, 0, group);
  trunk.rotation.z = 0.035;
  // Instanced roots, branches and foliage keep the forest affordable on iPhone.
  const rootGeometry = new THREE.CylinderGeometry(0.035, 0.16, 1.05, 7);
  const roots = new THREE.InstancedMesh(rootGeometry, bark, 5);
  const branchGeometry = new THREE.CylinderGeometry(0.035, 0.13, 1, 8);
  const branches = new THREE.InstancedMesh(branchGeometry, barkLight, 8);
  const leafGeometry = new THREE.SphereGeometry(0.78, 14, 12);
  const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterials[0], 13);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 5; i += 1) {
    const angle = i * Math.PI * 2 / 5;
    dummy.position.set(Math.cos(angle) * 0.36, 0.34, Math.sin(angle) * 0.36);
    dummy.rotation.set(Math.sin(angle) * 0.7, 0, Math.cos(angle) * 0.7);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    roots.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 8; i += 1) {
    const angle = i * Math.PI * 2 / 8;
    const length = 1.0 + (i % 2) * 0.34;
    dummy.position.set(Math.cos(angle) * length * 0.34, 2.0 + (i % 3) * 0.38, Math.sin(angle) * length * 0.34);
    dummy.rotation.set(Math.sin(angle) * 0.72, 0, Math.cos(angle) * 0.72);
    dummy.scale.set(1, length, 1);
    dummy.updateMatrix();
    branches.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 13; i += 1) {
    const angle = i * 2.399;
    const ring = i < 8 ? 0 : 1;
    const radius = ring === 0 ? 0.78 : 0.38;
    const y = ring === 0 ? 3.05 + (i % 3) * 0.32 : 4.05 + (i % 3) * 0.24;
    const size = 0.72 + (i % 4) * 0.09;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(size * 1.12, size * 0.92, size);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    leaves.setColorAt(i, new THREE.Color(['#315b43', '#3e704e', '#4c8057', '#5b8b5c'][i % 4]));
  }
  group.add(roots, branches, leaves);
  roots.castShadow = branches.castShadow = leaves.castShadow = true;
  roots.receiveShadow = branches.receiveShadow = leaves.receiveShadow = true;
}
for (let i = 0; i < 42; i += 1) {
  const angle = i * 2.399;
  const radius = 18 + (i % 6) * 1.4;
  addTree(Math.cos(angle) * radius, Math.sin(angle) * radius - 4, 0.82 + (i % 3) * 0.13);
}
[[-16, -15], [15, -13], [-18, 5], [18, 7], [-13, 18], [13, 19]].forEach(([x, z]) => addTree(x, z, 1.18));

function addHouse(x: number, z: number, wallColor: string, roofColor: string, rotation: number) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rotation;
  house.scale.set(1.55, 1.25, 1.55);
  scene.add(house);
  houses.push(house);
  // Block the outer walls while leaving a real doorway open. Transform local wall
  // positions so collision remains aligned with each house's rotation.
  const addHouseBlocker = (lx: number, lz: number, radius: number) => {
    const p = new THREE.Vector3(lx * house.scale.x, 0, lz * house.scale.z).applyEuler(house.rotation).add(house.position);
    collisionCircles.push({ x: p.x, z: p.z, radius: radius * house.scale.x });
  };
  const houseBlockers: Array<[number, number, number]> = [[-2.15, -1.75, 0.72], [2.15, -1.75, 0.72], [-2.15, 1.75, 0.72], [2.15, 1.75, 0.72], [-2.35, 0, 0.72], [2.35, 0, 0.72], [0, -2.05, 0.75], [-1.45, 2.05, 0.62], [1.45, 2.05, 0.62]];
  houseBlockers.forEach(([bx, bz, radius]) => addHouseBlocker(bx, bz, radius));

  const stone = material('#827d70');
  const warmGlass = new THREE.MeshStandardMaterial({ color: '#ffd58a', emissive: '#e99b42', emissiveIntensity: 0.55 });
  const trim = material('#d8c49c');
  const roofMaterial = makeRoofMaterial(roofColor);
  const stoneBase = addMesh(new THREE.BoxGeometry(5.5, 0.48, 4.7), stone, 0, 0.24, 0, house);
  stoneBase.castShadow = false;

  // Split wall meshes leave a walkable entrance instead of sealing the whole house.
  addBox(-2.3, 1.55, 0, 0.4, 2.25, 4.2, wallColor, house);
  addBox(2.3, 1.55, 0, 0.4, 2.25, 4.2, wallColor, house);
  addBox(0, 1.55, -1.9, 4.2, 2.25, 0.4, wallColor, house);
  addBox(-1.75, 1.55, 1.9, 1.1, 2.25, 0.4, wallColor, house);
  addBox(1.75, 1.55, 1.9, 1.1, 2.25, 0.4, wallColor, house);
  addBox(0, 2.48, 1.9, 2.4, 0.38, 0.4, wallColor, house);
  addBox(0, 0.53, 0, 4.45, 0.1, 3.7, '#95866f', house);
  // Furnished, human-scale interior visible from the open entrance.
  addBox(-0.95, 0.9, -0.65, 1.45, 0.72, 0.82, '#76533d', house);
  addBox(-0.95, 1.29, -0.65, 1.5, 0.12, 0.88, '#b88a5b', house);
  addBox(1.0, 0.78, -0.7, 0.95, 0.5, 0.82, '#6c4938', house);
  addBox(1.0, 1.08, -0.7, 1.0, 0.12, 0.86, '#c39a69', house);
  addBox(0, 0.78, -1.35, 0.75, 0.5, 0.55, '#8d684a', house);
  addMesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd88e', emissive: '#ffad45', emissiveIntensity: 1.1 }), 0, 2.0, -0.8, house);
  // Timber-framed facade: corner posts, floor beam and diagonal braces.
  for (const side of [-1, 1]) {
    addBox(side * 2.36, 1.62, 2.14, 0.18, 2.35, 0.16, '#49372f', house);
    addBox(side * 2.36, 1.62, -2.14, 0.18, 2.35, 0.16, '#49372f', house);
    const brace = addBox(side * 1.72, 0.98, 2.17, 1.35, 0.13, 0.13, '#49372f', house);
    brace.rotation.z = side * -0.55;
  }
  addBox(-1.75, 0.55, 2.17, 1.35, 0.17, 0.16, '#49372f', house);
  addBox(1.75, 0.55, 2.17, 1.35, 0.17, 0.16, '#49372f', house);
  addBox(0, 2.55, 2.17, 4.85, 0.18, 0.16, '#49372f', house);

  // Steep gabled roof with visible eaves and ridge.
  const leftRoof = addMesh(new THREE.BoxGeometry(3.05, 0.22, 5.0), roofMaterial, -1.27, 3.03, 0, house);
  leftRoof.rotation.z = 0.58;
  const rightRoof = addMesh(new THREE.BoxGeometry(3.05, 0.22, 5.0), roofMaterial, 1.27, 3.03, 0, house);
  rightRoof.rotation.z = -0.58;
  addBox(0, 3.92, 0, 0.22, 0.22, 5.05, '#49372f', house);
  addBox(-2.42, 2.2, 0, 0.18, 0.18, 5.25, '#d4bd91', house);
  addBox(2.42, 2.2, 0, 0.18, 0.18, 5.25, '#d4bd91', house);

  // The door is hinged open so the entrance is visually obvious and passable.
  const openDoor = new THREE.Group();
  openDoor.position.set(-0.55, 0, 2.08);
  openDoor.rotation.y = -Math.PI / 2;
  house.add(openDoor);
  addBox(0.42, 1.2, 0, 0.84, 1.75, 0.1, '#392b28', openDoor);
  addBox(0.42, 1.2, 0.07, 0.7, 1.56, 0.06, '#805338', openDoor);
  addBox(0.42, 1.2, 0.11, 0.07, 1.5, 0.025, '#c59a60', openDoor);
  addMesh(new THREE.SphereGeometry(0.065, 10, 8), material('#f2d28b', 0.28, 0.72), 0.72, 1.18, 0.15, openDoor);
  addBox(0, 0.16, 2.58, 1.5, 0.28, 0.85, '#a99a82', house);
  addMesh(new THREE.TorusGeometry(0.62, 0.12, 8, 24, Math.PI), trim, 0, 2.08, 2.2, house);

  // Deep-set windows, mullions, shutters and flower boxes.
  for (const wx of [-1.58, 1.58]) {
    addBox(wx, 1.68, 2.2, 0.96, 0.94, 0.14, '#4b3b32', house);
    addBox(wx, 1.68, 2.29, 0.78, 0.76, 0.06, '#8bd8e8', house);
    addBox(wx, 1.68, 2.34, 0.075, 0.82, 0.07, '#ead8b4', house);
    addBox(wx, 1.68, 2.34, 0.82, 0.075, 0.07, '#ead8b4', house);
    for (const side of [-1, 1]) addBox(wx + side * 0.56, 1.68, 2.22, 0.22, 0.88, 0.12, '#69483a', house);
    addBox(wx, 1.14, 2.38, 1.12, 0.12, 0.34, '#654536', house);
    for (let flower = 0; flower < 3; flower += 1) {
      addMesh(new THREE.SphereGeometry(0.09, 8, 7), material(['#e98f91', '#e8c66e', '#a8d6a2'][flower]), wx - 0.28 + flower * 0.28, 1.3, 2.48, house);
    }
  }

  // Chimney, dormer and roof ornaments create a readable skyline.
  addBox(1.72, 3.75, -1.05, 0.62, 2.1, 0.68, '#8b7563', house);
  addBox(1.72, 4.84, -1.05, 0.82, 0.16, 0.86, '#5b4b43', house);
  const dormer = new THREE.Group();
  dormer.position.set(-1.0, 3.35, 1.35);
  house.add(dormer);
  addBox(0, 0.35, 0, 1.0, 0.8, 0.7, wallColor, dormer);
  const dormerRoof = addMesh(new THREE.ConeGeometry(0.82, 0.9, 4), roofMaterial, 0, 1.15, 0, dormer);
  dormerRoof.rotation.y = Math.PI / 4;
  addMesh(new THREE.BoxGeometry(0.42, 0.48, 0.06), warmGlass, 0, 0.42, 0.37, dormer);
  addMesh(new THREE.SphereGeometry(0.16, 10, 8), material('#e6c98e', 0.45, 0.25), 0, 4.16, 2.2, house);

  // Side-wall braces and small glowing windows.
  for (const side of [-1, 1]) {
    addBox(side * 2.53, 1.45, -0.55, 0.08, 1.7, 0.12, '#49372f', house);
    addMesh(new THREE.BoxGeometry(0.1, 0.62, 0.72), warmGlass, side * 2.53, 1.55, -0.5, house);
  }
  return house;
}
addHouse(-10, -2, '#d7bc94', '#765047', -0.12);
addHouse(10, -5, '#b8c4ad', '#526d65', 0.18);
addHouse(-11, 9, '#c99f7d', '#76534b', 0.1);
addHouse(12, 10, '#d8c8a6', '#8a6848', -0.2);

type HouseInterior = { x: number; z: number; rotation: number; radius: number; group: THREE.Group; roofParts: THREE.Object3D[] };
const houseInteriors: HouseInterior[] = [];
function registerInterior(x: number, z: number, rotation: number) {
  const group = new THREE.Group();
  group.position.set(x, 0.9, z);
  group.rotation.y = rotation;
  scene.add(group);
  // Warm timber floor, rug, bed, table, chairs, shelves and fireplace.
  addBox(0, 0.02, 0, 6.5, 0.08, 5.9, '#9a7654', group);
  const addFurnitureBlocker = (lx: number, lz: number, radius: number) => {
    const p = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation).add(new THREE.Vector3(x, 0, z));
    collisionCircles.push({ x: p.x, z: p.z, radius });
  };
  // Keep the doorway clear while preventing the player from walking through furniture.
  addFurnitureBlocker(-1.65, -1.55, 0.92);
  addFurnitureBlocker(1.25, -0.35, 0.78);
  addFurnitureBlocker(2.45, -1.7, 0.48);
  addFurnitureBlocker(-2.55, 1.5, 0.52);
  addFurnitureBlocker(2.55, 1.55, 0.35);
  addBox(0, 0.09, 0.35, 3.1, 0.035, 2.2, '#9b5650', group);
  addBox(-1.65, 0.55, -1.55, 1.65, 0.85, 2.0, '#76523e', group);
  addBox(-1.65, 1.02, -1.55, 1.7, 0.16, 2.05, '#e5d7b9', group);
  addBox(1.25, 0.62, -0.35, 1.2, 0.16, 1.0, '#68452f', group);
  addBox(1.25, 0.32, -0.35, 0.12, 0.55, 0.12, '#68452f', group);
  for (const side of [-1, 1]) addBox(1.25 + side * 0.42, 0.35, -0.35, 0.1, 0.62, 0.1, '#68452f', group);
  addBox(2.45, 0.8, -1.7, 0.55, 1.5, 0.5, '#8b6848', group);
  addBox(2.45, 1.62, -1.7, 0.7, 0.12, 0.65, '#5d4538', group);
  addBox(-2.55, 0.7, 1.5, 0.8, 1.25, 0.35, '#634c3a', group);
  addBox(-2.55, 1.38, 1.5, 0.9, 0.12, 0.42, '#ad865d', group);
  addMesh(new THREE.CylinderGeometry(0.18, 0.24, 0.9, 10), material('#756050'), 2.55, 0.48, 1.55, group);
  addMesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd58a', emissive: '#e99b42', emissiveIntensity: 0.9 }), 2.55, 1.12, 1.55, group);
  group.visible = false;
  houseInteriors.push({ x, z, rotation, radius: 5.2, group, roofParts: [] });
}
registerInterior(-10, -2, -0.12);
registerInterior(10, -5, 0.18);
registerInterior(-11, 9, 0.1);
registerInterior(12, 10, -0.2);
let activeInterior: HouseInterior | null = null;
function updateInterior() {
  if (activeInterior) {
    const local = new THREE.Vector3(hero.position.x - activeInterior.x, 0, hero.position.z - activeInterior.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -activeInterior.rotation);
    if (Math.abs(local.x) > 5.4 || Math.abs(local.z) > 5.0) {
      activeInterior.group.visible = false;
      activeInterior = null;
      showMessage('家の外に出ました');
    }
  } else {
    const found = houseInteriors.find(h => {
      const local = new THREE.Vector3(hero.position.x - h.x, 0, hero.position.z - h.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -h.rotation);
      return Math.abs(local.x) < 2.4 && local.z > 1.2 && local.z < 4.4;
    });
    if (found) {
      activeInterior = found;
      found.group.visible = true;
      showMessage('家の中に入りました。家具や室内を近くで見られます。');
    }
  }
}


// The central raised fountain was removed: it obscured the plaza and had no story or gameplay purpose.
for (let i = 0; i < 8; i += 1) {
  const angle = i * Math.PI / 4;
  const lantern = new THREE.Group();
  lantern.position.set(Math.cos(angle) * 7, 0, -2 + Math.sin(angle) * 5);
  scene.add(lantern);
  addBox(0, 1.45, 0, 0.16, 2.9, 0.16, '#574635', lantern);
  addMesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd78a', emissive: '#ffb64d', emissiveIntensity: 1.2 }), 0, 2.72, 0, lantern);
}
for (let i = 0; i < 64; i += 1) {
  const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * 42 - 21;
  const z = (Math.cos(i * 37.1) * 0.5 + 0.5) * 48 - 25;
  if (Math.abs(x) < 4 && z > -10 && z < 18) continue;
  addMesh(new THREE.SphereGeometry(0.07, 8, 7), material(['#f2d5a0', '#e8a8a0', '#d5c3e8', '#f0e6c8'][i % 4]), x, 0.12, z).scale.y = 1.4;
}

function makeCharacter(coat: string, hairColor: string, kind: 'hero' | 'elder' | 'girl' | 'villager' | 'custom', variant = 0, designId?: CharacterDesignId) {
  const group = new THREE.Group();
  const skinTone = kind === 'villager' ? ['#f0c6a4', '#d99e78', '#f5d5b5', '#ad765c', '#e8b18e', '#c98f70', '#f2cdb0', '#98684f'][variant % 8] : '#f3c6a5';
  const skin = material(skinTone, 0.72);
  const dark = material('#332b32');
  const eyeWhite = new THREE.MeshStandardMaterial({ color: '#fff8e9', roughness: 0.32 });
  const iris = material(kind === 'girl' ? '#65b9c4' : kind === 'villager' ? ['#527ba5', '#6b8a55', '#805b42', '#4f777d', '#8a684c', '#536b9a', '#6b7951', '#76546f'][variant % 8] : '#527ba5', 0.3, 0.05);
  const gold = material('#e6bd72', 0.35, 0.65);
  const cloth = material(coat);
  const hair = material(hairColor);
  const boot = material('#493a39');
  const front = 0.285;
  const walkArms: THREE.Group[] = [];
  const walkLegs: THREE.Group[] = [];

  // Rounded torso and connected shoulder/hip pivots create a continuous human silhouette.
  addMesh(new THREE.CapsuleGeometry(0.34, 0.76, 8, 20), cloth, 0, 1.13, 0, group);
  addMesh(new THREE.SphereGeometry(0.34, 20, 14), material('#d7c49c'), 0, 1.48, 0.015, group);
  addMesh(new THREE.TorusGeometry(0.32, 0.045, 10, 32), gold, 0, 0.92, 0, group).rotation.x = Math.PI / 2;
  addMesh(new THREE.BoxGeometry(0.16, 0.13, 0.07), gold, 0, 0.92, 0.34, group);
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.42, 1.52, 0);
    group.add(armPivot);
    const upperArm = addMesh(new THREE.CapsuleGeometry(0.115, 0.43, 8, 14), cloth, 0, -0.27, 0, armPivot);
    upperArm.rotation.z = side * -0.08;
    addMesh(new THREE.SphereGeometry(0.125, 16, 12), skin, 0, -0.62, 0.025, armPivot);
    walkArms.push(armPivot);

    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.18, 0.58, 0.015);
    group.add(legPivot);
    addMesh(new THREE.CapsuleGeometry(0.145, 0.42, 8, 14), boot, 0, -0.30, 0, legPivot);
    const shoe = addMesh(new THREE.SphereGeometry(0.19, 16, 12), boot, 0, -0.56, 0.105, legPivot);
    shoe.scale.set(0.82, 0.48, 1.35);
    walkLegs.push(legPivot);
    addMesh(new THREE.SphereGeometry(0.14, 16, 12), skin, side * 0.31, 1.98, 0, group);
  }

  // Head and ears.
  const head = addMesh(new THREE.SphereGeometry(0.34, 24, 20), skin, 0, 1.99, 0, group);
  if (kind === 'villager') head.scale.set([0.96, 1.04, 0.92, 1.08, 0.98, 1.02, 0.94, 1.06][variant % 8], [1.04, 0.96, 1.08, 0.94, 1.02, 0.98, 1.06, 0.92][variant % 8], 0.96);
  for (const side of [-1, 1]) {
    addMesh(new THREE.SphereGeometry(0.085, 12, 10), skin, side * 0.33, 1.98, 0, group);
    addMesh(new THREE.SphereGeometry(0.035, 10, 8), material('#c98778'), side * 0.365, 1.98, 0.025, group);
  }

  // Expressive eyes: whites, irises, pupils, highlights and eyebrows.
  for (const side of [-1, 1]) {
    addMesh(new THREE.SphereGeometry(0.092, 16, 12), eyeWhite, side * 0.135, 2.025, front - 0.006, group);
    addMesh(new THREE.SphereGeometry(0.054, 14, 10), iris, side * 0.135, 2.02, front + 0.067, group);
    addMesh(new THREE.SphereGeometry(0.027, 12, 8), dark, side * 0.135, 2.018, front + 0.11, group);
    addMesh(new THREE.SphereGeometry(0.018, 8, 8), eyeWhite, side * 0.115, 2.045, front + 0.132, group);
    const brow = addBox(side * 0.14, 2.145, front - 0.005, 0.16, 0.035, 0.045, hairColor, group);
    brow.rotation.z = side * 0.08;
  }
  // Nose and a curved, visible smile.
  addMesh(new THREE.SphereGeometry(0.035, 10, 8), material('#d99f82'), 0, 1.94, 0.345, group);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 18, Math.PI), material('#9e5e58'));
  smile.position.set(0, 1.865, 0.326);
  smile.rotation.z = Math.PI;
  group.add(smile);

  // Hair cap, fringe locks and rear hair silhouette.
  addMesh(new THREE.SphereGeometry(0.355, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 2.12, -0.015, group);
  for (let i = 0; i < 5; i += 1) {
    const x = (i - 2) * 0.115;
    const bang = addMesh(new THREE.SphereGeometry(0.13, 12, 10), hair, x, 2.12 - Math.abs(i - 2) * 0.025, 0.255, group);
    bang.scale.set(0.78, 1.18, 0.72);
    bang.rotation.z = (i - 2) * -0.13;
  }
  addMesh(new THREE.SphereGeometry(0.27, 16, 12), hair, 0, 2.0, -0.23, group);

  if (kind === 'villager') {
    // Eight distinct grooming profiles: buns, ponytails, curls, braids, beards and headwear.
    const style = variant % 8;
    if (style === 0) {
      addMesh(new THREE.SphereGeometry(0.19, 14, 10), hair, 0.23, 2.22, -0.2, group);
      addMesh(new THREE.CapsuleGeometry(0.055, 0.34, 5, 8), hair, 0.29, 1.91, -0.18, group).rotation.z = -0.18;
    } else if (style === 1) {
      const pony = addMesh(new THREE.CapsuleGeometry(0.09, 0.48, 5, 8), hair, -0.22, 1.91, -0.29, group);
      pony.rotation.x = -0.35;
      addMesh(new THREE.SphereGeometry(0.13, 12, 10), material('#d7b36d'), -0.22, 2.1, -0.27, group);
    } else if (style === 2) {
      for (let curl = 0; curl < 5; curl += 1) addMesh(new THREE.SphereGeometry(0.13, 10, 8), hair, (curl - 2) * 0.13, 2.27, -0.02, group);
    } else if (style === 3) {
      for (const side of [-1, 1]) {
        const braid = addMesh(new THREE.CapsuleGeometry(0.07, 0.42, 5, 8), hair, side * 0.29, 1.83, -0.08, group);
        braid.rotation.z = side * -0.12;
        addMesh(new THREE.SphereGeometry(0.075, 10, 8), material('#d7b36d'), side * 0.29, 1.59, -0.08, group);
      }
    } else if (style === 4 || style === 6) {
      addMesh(new THREE.ConeGeometry(0.22, 0.48, 8), hair, 0, 1.72, 0.18, group).rotation.x = -0.18;
      if (style === 6) addMesh(new THREE.TorusGeometry(0.34, 0.045, 6, 20), material('#c69b5d'), 0, 2.17, 0, group).rotation.x = Math.PI / 2;
    } else if (style === 5) {
      addMesh(new THREE.TorusGeometry(0.35, 0.065, 8, 24), material('#c69b5d'), 0, 2.18, 0, group).rotation.x = Math.PI / 2;
    } else {
      addMesh(new THREE.SphereGeometry(0.16, 12, 10), hair, 0, 2.23, -0.19, group);
      addMesh(new THREE.CapsuleGeometry(0.13, 0.25, 5, 8), hair, 0, 1.76, 0.2, group);
    }
    if ([1, 3, 4, 7].includes(style)) {
      const beard = addMesh(new THREE.SphereGeometry(0.19, 14, 10), hair, 0, 1.81, 0.22, group);
      beard.scale.set(1.0, 0.72, 0.55);
    }
    const trimColor = ['#d5b06c', '#b9d5d0', '#c77b62', '#d5c4a1'][style % 4];
    if (style % 2 === 0) {
      addMesh(new THREE.TorusGeometry(0.2, 0.055, 7, 18), material(trimColor), 0, 1.65, 0.02, group).rotation.x = Math.PI / 2;
    } else {
      const mantle = addMesh(new THREE.BoxGeometry(0.78, 0.18, 0.42), material(trimColor), 0, 1.52, -0.03, group);
      mantle.rotation.z = (style - 3) * 0.035;
    }
  }

  if (kind === 'hero') {
    // Human-shaped dark fantasy knight: layered armor, flowing raven-black mantle and a clear sword silhouette.
    const armor = material('#172333', 0.34, 0.62);
    const edge = material('#9bb4c8', 0.26, 0.78);
    const leather = material('#4b3028', 0.72, 0.08);
    const cape = addMesh(new THREE.ConeGeometry(0.62, 1.38, 16), material('#111923', 0.62, 0.12), 0, 0.78, -0.37, group);
    cape.rotation.x = -0.18;
    cape.scale.set(1.0, 1.0, 0.48);
    group.userData.walkCape = cape;
    const coatTail = new THREE.Group();
    coatTail.position.set(0, 0.83, -0.19);
    group.add(coatTail);
    for (const side of [-1, 1]) {
      const panel = addMesh(new THREE.CapsuleGeometry(0.16, 0.62, 8, 12), material('#202d40', 0.7, 0.08), side * 0.19, -0.39, -0.02, coatTail);
      panel.rotation.z = side * -0.12;
      panel.scale.set(0.8, 1.0, 0.42);
    }
    group.userData.walkCoatTail = coatTail;
    // Breastplate and raised central ridge keep the torso unmistakably human.
    addMesh(new THREE.BoxGeometry(0.58, 0.68, 0.18), armor, 0, 1.22, 0.27, group);
    addMesh(new THREE.BoxGeometry(0.1, 0.55, 0.045), edge, 0, 1.24, 0.375, group);
    addMesh(new THREE.SphereGeometry(0.105, 12, 10), gold, 0, 1.48, 0.39, group);
    for (const side of [-1, 1]) {
      const pauldron = addMesh(new THREE.SphereGeometry(0.22, 14, 10), armor, side * 0.43, 1.55, 0.02, group);
      pauldron.scale.set(1.25, 0.72, 1.05);
      addMesh(new THREE.BoxGeometry(0.18, 0.36, 0.13), leather, side * 0.43, 0.96, 0.12, group);
      addMesh(new THREE.BoxGeometry(0.22, 0.16, 0.25), armor, side * 0.18, 0.43, 0.06, group);
    }
    addMesh(new THREE.BoxGeometry(0.72, 0.12, 0.28), leather, 0, 0.83, 0.04, group);
    addMesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), gold, 0, 0.83, 0.205, group);
    // Distinctive swept-back hair and a narrow circlet; no animal beak or bird head.
    addMesh(new THREE.ConeGeometry(0.12, 0.34, 6), armor, 0, 2.43, -0.04, group);
    addMesh(new THREE.TorusGeometry(0.29, 0.035, 6, 20), gold, 0, 2.16, 0, group).rotation.x = Math.PI / 2;
    // Long steel blade, crossguard and leather grip.
    const swordGrip = new THREE.Group();
    swordGrip.position.set(0.02, -0.63, 0.12);
    walkArms[1].add(swordGrip);
    const blade = addMesh(new THREE.BoxGeometry(0.085, 1.05, 0.07), material('#dceeff', 0.16, 0.9), 0, 0.58, 0, swordGrip);
    blade.rotation.z = -0.12;
    addMesh(new THREE.BoxGeometry(0.34, 0.075, 0.12), gold, 0, 0.02, 0, swordGrip);
    addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), leather, 0, -0.16, 0, swordGrip);
    addMesh(new THREE.SphereGeometry(0.075, 10, 8), gold, 0, -0.32, 0, swordGrip);
  } else if (kind === 'elder') {
    addMesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 12), material('#8a6546'), 0, 2.37, 0, group);
    addMesh(new THREE.CylinderGeometry(0.045, 0.06, 1.4, 8), material('#72563d'), 0.48, 0.7, 0.12, group);
    addMesh(new THREE.SphereGeometry(0.13, 12, 10), material('#e2d0b4'), 0, 1.78, 0.27, group);
  } else if (kind === 'girl') {
    addMesh(new THREE.TorusGeometry(0.37, 0.09, 8, 18), material('#75c7d0'), 0, 1.7, 0, group).rotation.x = Math.PI / 2;
    addMesh(new THREE.ConeGeometry(0.13, 0.3, 8), material('#d9b36d'), 0, 2.35, -0.03, group);
    const sideLock = addMesh(new THREE.CapsuleGeometry(0.09, 0.42, 4, 8), hair, 0.29, 1.84, -0.02, group);
    sideLock.rotation.z = -0.2;
  } else {
    // Each resident receives a trade-specific silhouette and wearable details.
    const accent = material(['#d8b36d', '#b9d5d0', '#c77b62', '#d5c4a1'][variant % 4], 0.48, 0.18);
    const leather = material('#49352c', 0.82);
    addMesh(new THREE.TorusGeometry(0.29, 0.055, 8, 24), accent, 0, 1.13, 0, group).rotation.x = Math.PI / 2;
    if (variant % 4 === 0) {
      // Market keeper: broad cloth cap and a cross-body satchel.
      const cap = addMesh(new THREE.SphereGeometry(0.39, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), accent, 0, 2.17, -0.015, group);
      cap.scale.y = 0.62;
      addMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.055, 20), accent, 0, 2.12, 0, group);
      addMesh(new THREE.BoxGeometry(0.18, 0.58, 0.13), leather, -0.32, 1.16, 0.19, group).rotation.z = -0.45;
      addMesh(new THREE.BoxGeometry(0.34, 0.3, 0.18), accent, -0.42, 0.86, 0.22, group);
    } else if (variant % 4 === 1) {
      // Village craftsperson: tied hair, leather apron and tool belt.
      addMesh(new THREE.SphereGeometry(0.16, 12, 10), hair, 0, 2.18, -0.29, group);
      addMesh(new THREE.BoxGeometry(0.48, 0.62, 0.055), leather, 0, 1.08, 0.31, group);
      addMesh(new THREE.BoxGeometry(0.54, 0.09, 0.08), accent, 0, 0.84, 0.34, group);
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), accent, 0.38, 1.08, 0.16, group).rotation.z = -0.25;
    } else if (variant % 4 === 2) {
      // Young courier: hood, shoulder wrap and a small travel pack.
      const hood = addMesh(new THREE.SphereGeometry(0.4, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), cloth, 0, 2.12, -0.075, group);
      hood.scale.set(1.08, 1.05, 0.95);
      addMesh(new THREE.BoxGeometry(0.5, 0.22, 0.24), accent, 0, 1.58, -0.02, group);
      addMesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), leather, 0, 1.12, -0.34, group);
    } else {
      // Herbalist: head scarf, layered shoulder shawl and a herb pouch.
      addMesh(new THREE.TorusGeometry(0.34, 0.075, 8, 24), accent, 0, 2.18, 0, group).rotation.x = Math.PI / 2;
      addMesh(new THREE.BoxGeometry(0.72, 0.2, 0.36), accent, 0, 1.54, -0.015, group);
      addMesh(new THREE.BoxGeometry(0.28, 0.28, 0.18), leather, 0.34, 0.92, 0.2, group);
      for (let leaf = 0; leaf < 3; leaf += 1) {
        const sprig = addMesh(new THREE.ConeGeometry(0.045, 0.24, 5), material('#78965d'), 0.28 + leaf * 0.07, 1.12, 0.2, group);
        sprig.rotation.z = -0.35 + leaf * 0.28;
      }
    }
    // Four additional trade signatures complete the eight-person cast.
    if (variant === 1) {
      // Blacksmith: heavy shoulder guard and a visible hammer.
      addMesh(new THREE.SphereGeometry(0.25, 12, 8), leather, -0.31, 1.62, 0, group).scale.set(1.25, 0.55, 1);
      const hammer = new THREE.Group();
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 8), leather, 0, 0, 0, hammer);
      addMesh(new THREE.BoxGeometry(0.28, 0.13, 0.16), accent, 0, 0.24, 0, hammer);
      hammer.position.set(0.43, 1.18, 0.22);
      hammer.rotation.z = -0.3;
      group.add(hammer);
    } else if (variant === 3) {
      // Herbalist: vial belt and a leaf clasp.
      for (let vial = 0; vial < 3; vial += 1) {
        addMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 8), material(['#8eaf8a', '#b7a2cf', '#d2b66f'][vial]), -0.22 + vial * 0.22, 0.91, 0.32, group);
      }
      addMesh(new THREE.SphereGeometry(0.075, 8, 6), material('#8ea96a'), 0.12, 1.57, 0.22, group);
    } else if (variant === 4) {
      // Carpenter: crossed timber straps and a carpenter's square.
      addMesh(new THREE.BoxGeometry(0.1, 0.65, 0.09), accent, -0.22, 1.18, 0.34, group).rotation.z = -0.28;
      addMesh(new THREE.BoxGeometry(0.1, 0.42, 0.09), accent, 0.22, 1.18, 0.34, group).rotation.z = 0.28;
      addMesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI / 2), gold, 0.4, 0.93, 0.24, group);
    } else if (variant === 5) {
      // Baker: flour-dusted apron and a basket of fresh loaves.
      addMesh(new THREE.BoxGeometry(0.5, 0.58, 0.06), material('#e6d7b7'), 0, 1.08, 0.33, group);
      addMesh(new THREE.TorusGeometry(0.2, 0.035, 6, 16), leather, 0.34, 0.83, 0.28, group).rotation.x = Math.PI / 2;
      for (let loaf = 0; loaf < 2; loaf += 1) {
        addMesh(new THREE.SphereGeometry(0.09, 10, 8), material('#c99554'), 0.28 + loaf * 0.12, 0.89, 0.29, group).scale.set(1.3, 0.7, 0.8);
      }
    } else if (variant === 6) {
      // Scholar: high collar, shoulder cape and a leather-bound book.
      addMesh(new THREE.BoxGeometry(0.64, 0.22, 0.38), material('#667b91'), 0, 1.57, -0.02, group);
      addMesh(new THREE.BoxGeometry(0.24, 0.31, 0.07), leather, 0.34, 1.06, 0.28, group).rotation.z = -0.18;
      addMesh(new THREE.BoxGeometry(0.2, 0.26, 0.025), material('#d9c49a'), 0.34, 1.06, 0.325, group);
    } else if (variant === 7) {
      // Guard: metal-trimmed cuirass, shield and sword hilt.
      addMesh(new THREE.BoxGeometry(0.55, 0.55, 0.1), material('#687b88', 0.38, 0.55), 0, 1.22, 0.31, group);
      addMesh(new THREE.BoxGeometry(0.38, 0.52, 0.12), accent, -0.46, 1.17, 0.18, group);
      addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), gold, 0.4, 0.9, 0.2, group).rotation.z = Math.PI / 2;
    }

    // Strong, readable silhouettes: each profession gets a distinct outer layer
    // and a large prop, rather than relying on coat colour and small trinkets.
    if (variant === 0) {
      // Merchant: broad travelling mantle, layered collar and market canopy hat.
      const mantle = addMesh(new THREE.ConeGeometry(0.68, 0.72, 8), material('#713c36'), 0, 1.28, -0.02, group);
      mantle.scale.set(1.0, 0.72, 0.58);
      addMesh(new THREE.CylinderGeometry(0.48, 0.38, 0.09, 12), accent, 0, 2.29, 0, group);
      addMesh(new THREE.BoxGeometry(0.25, 0.32, 0.22), leather, -0.48, 0.92, 0.08, group);
      addMesh(new THREE.BoxGeometry(0.25, 0.32, 0.22), leather, 0.48, 0.92, 0.08, group);
    } else if (variant === 1) {
      // Blacksmith: heavy leather apron, asymmetric pauldron and glowing-hot hammer head.
      addMesh(new THREE.BoxGeometry(0.62, 0.76, 0.12), material('#382d2b'), 0, 1.08, 0.37, group);
      addMesh(new THREE.SphereGeometry(0.29, 12, 8), material('#7c8589', 0.32, 0.7), -0.46, 1.57, 0, group);
      addMesh(new THREE.BoxGeometry(0.34, 0.18, 0.2), material('#d47748', 0.35, 0.4), 0.44, 1.5, 0.02, group);
    } else if (variant === 2) {
      // Courier: long hooded travel cloak and tall backpack with rolled bedroll.
      const cloak = addMesh(new THREE.ConeGeometry(0.52, 1.22, 8), material('#344c55'), 0, 0.93, -0.28, group);
      cloak.scale.set(1.0, 1.0, 0.55);
      addMesh(new THREE.BoxGeometry(0.52, 0.7, 0.34), material('#674b35'), 0, 1.22, -0.43, group);
      addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 8), material('#b69a6d'), 0, 1.67, -0.5, group).rotation.z = Math.PI / 2;
    } else if (variant === 3) {
      // Herbalist: layered shawl, herb satchel and a bundle of tall gathered stems.
      const shawl = addMesh(new THREE.ConeGeometry(0.58, 0.9, 7), material('#586b4b'), 0, 1.18, -0.12, group);
      shawl.scale.set(1.0, 0.9, 0.56);
      addMesh(new THREE.BoxGeometry(0.32, 0.3, 0.2), material('#78533c'), 0.48, 0.88, 0.12, group);
      for (let stem = 0; stem < 4; stem += 1) {
        const sprig = addMesh(new THREE.ConeGeometry(0.055, 0.62, 5), material('#83a76c'), 0.46 + stem * 0.07, 1.55, -0.1, group);
        sprig.rotation.z = -0.18 + stem * 0.12;
      }
    } else if (variant === 4) {
      // Carpenter: workman's leather vest, timber tool roll and a broad hand saw.
      addMesh(new THREE.BoxGeometry(0.64, 0.68, 0.13), material('#765039'), 0, 1.2, -0.12, group);
      addMesh(new THREE.BoxGeometry(0.18, 0.72, 0.13), material('#c49a62'), -0.4, 1.12, -0.03, group);
      const saw = addMesh(new THREE.BoxGeometry(0.38, 0.72, 0.035), material('#aab8bc', 0.3, 0.72), 0.48, 1.2, 0.23, group);
      saw.rotation.z = -0.24;
      addMesh(new THREE.BoxGeometry(0.18, 0.2, 0.13), leather, 0.48, 0.79, 0.22, group);
    } else if (variant === 5) {
      // Baker: tall baker's toque, oversized flour apron and bread basket.
      addMesh(new THREE.CylinderGeometry(0.19, 0.23, 0.38, 12), material('#f1e9d7'), 0, 2.38, 0, group);
      addMesh(new THREE.SphereGeometry(0.22, 12, 10), material('#fff8e9'), 0, 2.57, 0, group);
      addMesh(new THREE.BoxGeometry(0.64, 0.82, 0.12), material('#eee0c7'), 0, 1.08, 0.37, group);
      addMesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), material('#8b5d38'), 0.45, 0.83, 0.2, group).rotation.x = Math.PI / 2;
    } else if (variant === 6) {
      // Scholar: long academic mantle, raised collar and oversized tome.
      const mantle = addMesh(new THREE.ConeGeometry(0.56, 1.05, 8), material('#394a68'), 0, 1.0, -0.17, group);
      mantle.scale.set(1.0, 1.0, 0.52);
      addMesh(new THREE.BoxGeometry(0.34, 0.42, 0.12), material('#6c4a35'), 0.49, 1.08, 0.16, group);
      addMesh(new THREE.BoxGeometry(0.28, 0.36, 0.045), material('#e3d2a6'), 0.49, 1.08, 0.235, group);
      addMesh(new THREE.TorusGeometry(0.18, 0.035, 6, 18), gold, 0, 1.62, 0.25, group);
    } else if (variant === 7) {
      // Guard: closed helm, reinforced chest, broad shield and a long spear.
      const helm = addMesh(new THREE.SphereGeometry(0.39, 16, 12), material('#697c8c', 0.32, 0.72), 0, 2.15, -0.015, group);
      helm.scale.set(1.0, 0.78, 0.92);
      addMesh(new THREE.BoxGeometry(0.44, 0.12, 0.08), material('#1b2733'), 0, 2.02, 0.31, group);
      addMesh(new THREE.ConeGeometry(0.07, 0.38, 6), gold, 0, 2.53, -0.02, group);
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8), material('#78583d'), -0.62, 1.14, 0.08, group).rotation.z = -0.08;
      addMesh(new THREE.ConeGeometry(0.12, 0.42, 6), material('#c3d0d6', 0.28, 0.75), -0.62, 1.91, 0.08, group);
    }
  }
  if (kind === 'villager') {
    // Individual proportions make residents read as different people, not palette swaps.
    const builds = [
      [1.13, 0.94, 1.04], // stocky merchant
      [0.91, 1.13, 0.91], // tall craftswoman
      [0.84, 0.88, 0.86], // short courier
      [0.94, 0.91, 0.96], // petite herbalist
      [1.2, 1.02, 1.12], // broad carpenter
      [1.02, 1.04, 0.92], // athletic baker
      [0.9, 1.08, 0.9], // thin scholar
      [0.96, 1.18, 0.94] // tall guard
    ][variant % 8];
    group.scale.set(builds[0], builds[1], builds[2]);
    group.userData.build = variant % 8;
  }
  if (designId) {
    const design = CHARACTER_DESIGNS[designId];
    group.scale.set(...design.bodyScale);
    group.userData.characterDesign = design;
    const accent = material(design.palette.accent, 0.42, 0.42);
    const secondary = material(design.palette.secondary, 0.72, 0.08);
    // Large geometry cues make each silhouette readable beyond palette changes.
    if (designId === 'seria') {
      for (const side of [-1, 1]) {
        const braid = addMesh(new THREE.CapsuleGeometry(0.075, 0.88, 6, 10), hair, side * 0.25, 1.35, -0.18, group);
        braid.rotation.z = side * 0.12;
        addMesh(new THREE.SphereGeometry(0.09, 10, 8), accent, side * 0.25, 0.86, -0.18, group);
        const mantle = addMesh(new THREE.ConeGeometry(0.31, 0.98, 5), secondary, side * 0.22, 0.91, -0.28, group);
        mantle.scale.set(0.68, 1, 0.22);
        mantle.rotation.z = side * -0.08;
      }
      addMesh(new THREE.OctahedronGeometry(0.12), accent, 0, 1.48, 0.38, group);
      const staff = new THREE.Group();
      staff.position.set(-0.54, 0.2, 0.16);
      group.add(staff);
      addMesh(new THREE.CylinderGeometry(0.025, 0.035, 1.42, 8), secondary, 0, 0.72, 0, staff);
      addMesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20), accent, 0, 1.48, 0, staff);
    } else if (designId === 'rize') {
      addMesh(new THREE.BoxGeometry(0.72, 0.82, 0.42), secondary, 0, 1.12, -0.42, group);
      for (const side of [-1, 1]) addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.58, 8), accent, side * 0.43, 1.2, -0.38, group);
      const lens = addMesh(new THREE.TorusGeometry(0.18, 0.055, 8, 20), accent, 0.22, 2.1, 0.27, group);
      lens.rotation.y = 0.18;
      addMesh(new THREE.BoxGeometry(0.38, 0.13, 0.08), secondary, 0, 1.63, 0.32, group);
      const gadget = addMesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), accent, 0.48, 1.12, 0.14, group);
      gadget.rotation.z = -0.24;
    } else if (designId === 'gran') {
      const shield = addMesh(new THREE.CylinderGeometry(0.42, 0.34, 0.12, 8), secondary, -0.62, 1.12, 0.12, group);
      shield.rotation.z = Math.PI / 2;
      addMesh(new THREE.ConeGeometry(0.12, 0.28, 6), accent, -0.62, 1.12, 0.2, group);
      const pauldron = addMesh(new THREE.BoxGeometry(0.48, 0.3, 0.4), secondary, 0.42, 1.63, 0, group);
      pauldron.rotation.z = -0.12;
      addMesh(new THREE.BoxGeometry(0.68, 0.38, 0.12), secondary, 0, 0.62, 0.2, group);
    } else if (designId === 'leon') {
      const shoulder = addMesh(new THREE.BoxGeometry(0.5, 0.28, 0.42), secondary, -0.43, 1.58, 0, group);
      shoulder.rotation.z = -0.16;
      const chestLine = addMesh(new THREE.BoxGeometry(0.12, 0.68, 0.045), accent, -0.12, 1.23, 0.39, group);
      chestLine.rotation.z = -0.34;
    }
  }
  group.userData.walkArms = walkArms;
  group.userData.walkLegs = walkLegs;
  return group;
}
const hero = createPartyModel('leon');
hero.position.set(state.x, 0, state.z);
scene.add(hero);
const seria = createPartyModel('seria');
seria.position.set(state.x + 1.25, 0, state.z + 1.15);
seria.visible = false;
scene.add(seria);

// Keep the bespoke humanoid dark-fantasy hero as the actual player model.
// The previous remote KayKit GLB silently replaced this model after loading,
// which made the designed character appear unchanged and depended on third-party CORS.
const elder = makeCharacter('#9c805d', '#e2d0a9', 'elder');
elder.position.set(4, 0, -1);
scene.add(elder);
const gear = createPartyModel('gear');
gear.position.set(34, 0, -34);
gear.visible = false;
scene.add(gear);
const asha = createPartyModel('asha');
asha.position.set(-34, 0, -34);
asha.visible = false;
scene.add(asha);
const zelevan = createPartyModel('zelevan');
zelevan.position.set(0, 0, -48);
zelevan.visible = false;
scene.add(zelevan);
const rize = createPartyModel('rize');
rize.position.set(-1, 0, -26);
rize.visible = false;
scene.add(rize);


// A compact royal audience terrace on the eastern edge of the knight-era village.
// The king is a distinct NPC; his reaction to Seria raises a question, not an answer.
const kingCourt = new THREE.Group();
kingCourt.position.set(14, 0, -23);
scene.add(kingCourt);
addBox(0, 0.18, 0, 10, 0.36, 5.2, '#777d82', kingCourt);
addBox(0, 0.42, -1.15, 4.8, 0.42, 2.3, '#a9a39a', kingCourt);
addBox(0, 0.72, -1.45, 2.8, 0.18, 1.3, '#6d4a42', kingCourt);
for (const side of [-1, 1]) {
  addBox(side * 4.1, 2.35, -1.8, 0.62, 4.7, 0.62, '#8b8276', kingCourt);
  addBox(side * 4.1, 4.82, -1.8, 1.05, 0.3, 1.05, '#c4a56d', kingCourt);
}
addBox(0, 4.1, -2.05, 7.9, 0.32, 0.42, '#6c4850', kingCourt);
const king = makeCharacter('#68404c', '#d8bd91', 'elder', 6);
king.position.set(14, 0, -21.3);
king.rotation.y = Math.PI;
scene.add(king);
addMesh(new THREE.ConeGeometry(0.34, 0.38, 5), material('#d7b65f', 0.34, 0.62), 0, 2.42, 0, king);
addMesh(new THREE.BoxGeometry(0.52, 0.13, 0.08), material('#d7b65f', 0.34, 0.62), 0, 2.2, 0.3, king);

// Royal town: a compact market lane leads from the audience terrace toward the
// blacksmith's workshop. The low-poly stalls are deliberately lightweight.
const royalTown = new THREE.Group();
royalTown.position.set(14, 0, -13);
scene.add(royalTown);
addBox(-3.8, 0.55, 0, 2.8, 1.1, 1.9, '#9a7656', royalTown);
addBox(-3.8, 1.18, 0, 3.05, 0.18, 2.1, '#a94f46', royalTown);
addBox(0, 0.48, -0.1, 2.4, 0.96, 1.8, '#8c6b50', royalTown);
addBox(0, 1.08, -0.1, 2.65, 0.18, 2.0, '#547d78', royalTown);
addBox(3.6, 0.62, 0, 3.1, 1.24, 2.1, '#76604d', royalTown);
addBox(3.6, 1.35, 0, 3.35, 0.2, 2.35, '#6e4850', royalTown);
for (const x of [-5.2, -2.4, 2.3, 4.9]) {
  addBox(x, 1.95, -0.15, 0.16, 1.35, 0.16, '#624b3b', royalTown);
}
addBox(0, 2.62, -0.15, 10.5, 0.16, 0.18, '#624b3b', royalTown);
const gran = createPartyModel('gran');
gran.position.set(18, 0, -12.2);
// Preserve Gran's deliberately broad, heavy silhouette from the design bible.
scene.add(gran);
const partyAssetActors: ReadonlyArray<readonly [PartyCharacterId, THREE.Group]> = [
  ['leon', hero], ['seria', seria], ['rize', rize], ['gran', gran],
  ['gear', gear], ['asha', asha], ['zelevan', zelevan]
];
const partyAssetLoading = new Set<THREE.Group>();
const partyAssetAttempted = new Set<THREE.Group>();
let partyAssetFailureMessageShown = false;
function ensurePartyAsset(actor: THREE.Group): void {
  if (!CHARACTER_ASSETS_CONFIGURED || actor.userData.animator || partyAssetLoading.has(actor) || partyAssetAttempted.has(actor)) return;
  const entry = partyAssetActors.find(([, group]) => group === actor);
  if (!entry) return;
  const [id] = entry;
  // External production is intentionally limited to Leon until his asset is approved.
  if (id !== 'leon') return;
  partyAssetAttempted.add(actor);
  partyAssetLoading.add(actor);
  // Load only when a party member becomes visible to avoid downloading all
  // seven full-resolution rigs into iPhone memory at the opening scene.
  void loadCharacterIntoGroup(id, actor).catch((error: unknown) => {
    console.error(`Failed to load external character asset: ${id}`, error);
    if (!partyAssetFailureMessageShown) {
      partyAssetFailureMessageShown = true;
      showMessage('外部キャラクターを読み込めませんでした。ローカルモデルで続行します。同梱GLBファイルを確認してください。');
    }
  }).finally(() => partyAssetLoading.delete(actor));
}
addMesh(new THREE.BoxGeometry(0.16, 0.78, 0.12), material('#b1bbc0', 0.32, 0.72), 0.48, 1.12, 0.2, gran).rotation.z = -0.2;
addMesh(new THREE.BoxGeometry(0.32, 0.1, 0.12), material('#c5a45f', 0.38, 0.65), 0.48, 0.78, 0.2, gran);
const smithAnvil = new THREE.Group();
smithAnvil.position.set(17, 0, -15.5);
scene.add(smithAnvil);
addBox(0, 0.42, 0, 0.9, 0.8, 0.62, '#584b46', smithAnvil);
addBox(0, 0.88, 0, 1.2, 0.18, 0.82, '#aab3b5', smithAnvil);
addBox(0.48, 1.02, 0, 0.34, 0.14, 0.34, '#aab3b5', smithAnvil);
collisionCircles.push({ x: 10.2, z: -13, radius: 1.4 }, { x: 17, z: -15.5, radius: 0.9 }, { x: 8.8, z: -13, radius: 1.1 });


// The village is populated from the first frame: residents stand around the square,
// talk around the plaza and work beside their homes instead of appearing only in cutscenes.
const villagers = [
  { x: -5.8, z: 1.4, coat: '#a64f42', hair: '#382b2a', kind: 'villager' as const, turn: 0.8 },
  { x: 5.6, z: 2.1, coat: '#477b68', hair: '#4a3027', kind: 'villager' as const, turn: -0.8 },
  { x: -5.4, z: -6.2, coat: '#c18a42', hair: '#302b35', kind: 'villager' as const, turn: 0.3 },
  { x: 6.2, z: -7.2, coat: '#526b9a', hair: '#b28a55', kind: 'villager' as const, turn: 2.4 },
  { x: -7.0, z: 7.0, coat: '#8b5b86', hair: '#302b35', kind: 'villager' as const, turn: -1.8 },
  { x: 7.2, z: 7.3, coat: '#b5a06b', hair: '#513a2b', kind: 'villager' as const, turn: 1.7 },
  { x: 2.6, z: 5.8, coat: '#527d91', hair: '#3b302a', kind: 'villager' as const, turn: 3.0 },
  { x: -2.8, z: -8.2, coat: '#9a6c4d', hair: '#d0b58a', kind: 'villager' as const, turn: -2.7 }
].map((person, index) => {
  const npc = makeCharacter(person.coat, person.hair, person.kind, index);
  npc.position.set(person.x, 0, person.z);
  scene.add(npc);
  npc.rotation.y = person.turn;
  if (person.kind !== 'villager') npc.scale.setScalar(index % 3 === 0 ? 0.94 : index % 3 === 1 ? 0.86 : 1);
  return {
    group: npc,
    homeX: person.x,
    homeZ: person.z,
    phase: index * 1.7,
    idleArms: npc.userData.walkArms as THREE.Group[],
    idleLegs: npc.userData.walkLegs as THREE.Group[]
  };
});

// Load the CC0 Quaternius humanoid models locally. Keep the procedural characters
// as a safe fallback until both GLBs have loaded; no third-party runtime requests.
const characterLoader = new GLTFLoader();
characterLoader.setMeshoptDecoder(MeshoptDecoder);
const characterModelCache: { male?: THREE.Group; female?: THREE.Group } = {};
const buildDressedCharacter = (
  headSource: THREE.Object3D,
  outfitSource: THREE.Object3D,
  outfitPrefix: 'Peasant' | 'Ranger',
  bodyScale: readonly [number, number, number],
  name: string
) => {
  const character = cloneSkinnedModel(outfitSource);
  character.name = name;
  let bodySkeleton: THREE.Skeleton | undefined;
  let bodyBindMatrix = new THREE.Matrix4();
  character.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh && !bodySkeleton) {
      bodySkeleton = object.skeleton;
      bodyBindMatrix = object.bindMatrix.clone();
    }
    if (object instanceof THREE.SkinnedMesh) {
      object.visible = object.name.startsWith(outfitPrefix + '_');
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  if (!bodySkeleton) throw new Error(`No skinned body found for ${name}`);
  // The head and outfit packs share the same 65-bone Quaternius humanoid rig.
  // Rebind the head, eyes and brows to the outfit skeleton to make one animated character.
  const head = cloneSkinnedModel(headSource);
  head.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    object.bind(bodySkeleton!, bodyBindMatrix);
    object.castShadow = true;
    object.receiveShadow = true;
    character.add(object);
  });
  character.scale.set(...bodyScale);
  character.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.frustumCulled = true;
      object.material = Array.isArray(object.material)
        ? object.material.map((entry) => entry.clone())
        : object.material.clone();
    }
  });
  return character;
};

const attachRiggedAccessories = (
  character: THREE.Object3D,
  source: THREE.Object3D,
  selectedNames: readonly string[],
  tint: string
) => {
  let skeleton: THREE.Skeleton | undefined;
  let bindMatrix = new THREE.Matrix4();
  character.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh && !skeleton) {
      skeleton = object.skeleton;
      bindMatrix = object.bindMatrix.clone();
    }
  });
  if (!skeleton) return;
  const selected = new Set(selectedNames);
  const accessories = cloneSkinnedModel(source);
  accessories.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh) || !selected.has(object.name)) return;
    object.bind(skeleton!, bindMatrix);
    object.material = Array.isArray(object.material)
      ? object.material.map((entry) => {
          const copy = entry.clone();
          if (copy instanceof THREE.MeshStandardMaterial) copy.color.multiply(new THREE.Color(tint));
          return copy;
        })
      : object.material.clone();
    object.castShadow = true;
    object.receiveShadow = true;
    character.add(object);
  });
};

const loadCharacterModels = async () => {
  try {
    // Leon is the only externally hosted character until the user approves his asset.
    // Keep all NPCs on bundled local GLBs; character assets are served from the same Worker origin.
    const loadNpcAssets = () => {
      const npcAsset = (name: string) => `/assets/characters/${name}.glb`;
      return Promise.all([
        characterLoader.loadAsync(npcAsset('villager-male')),
        characterLoader.loadAsync(npcAsset('villager-female')),
        characterLoader.loadAsync(npcAsset('man-ranger')),
        characterLoader.loadAsync(npcAsset('man-peasant')),
        characterLoader.loadAsync(npcAsset('woman-ranger')),
        characterLoader.loadAsync(npcAsset('woman-peasant')),
        characterLoader.loadAsync(npcAsset('hair-male')),
        characterLoader.loadAsync(npcAsset('hair-female')),
        characterLoader.loadAsync(npcAsset('headgear-male')),
        characterLoader.loadAsync(npcAsset('animation-source'))
      ]);
    };
    const loadedAssets = await loadNpcAssets();
    const [
      maleHead, femaleHead, maleRanger, malePeasant, femaleRanger, femalePeasant,
      maleHair, femaleHair, headgear, animationAsset
    ] = loadedAssets;
    const idleClip = animationAsset.animations.find((clip) => /idle/i.test(clip.name));
    characterModelCache.male = maleHead.scene;
    characterModelCache.female = femaleHead.scene;

    // Named story NPCs use the same authored rigged assets, not generated meshes.
    elder.clear();
    elder.add(buildDressedCharacter(maleHead.scene, malePeasant.scene, 'Peasant', [1, 1, 1], 'VillageElder'));
    king.clear();
    king.add(buildDressedCharacter(maleHead.scene, malePeasant.scene, 'Peasant', [1.12, 1.12, 1.12], 'RoyalKing'));

    villagers.forEach((person, index) => {
      const appearance = VILLAGER_APPEARANCES[index];
      if (!appearance) return;
      const outfitPrefix = appearance.isGuard ? 'Ranger' : 'Peasant';
      const headSource = appearance.isFemale ? femaleHead.scene : maleHead.scene;
      const outfitSource = appearance.isGuard
        ? (appearance.isFemale ? femaleRanger.scene : maleRanger.scene)
        : (appearance.isFemale ? femalePeasant.scene : malePeasant.scene);
      const resident = buildDressedCharacter(
        headSource,
        outfitSource,
        outfitPrefix,
        appearance.bodyScale,
        `QuaterniusResident${index + 1}`
      );
      resident.scale.multiplyScalar(appearance.scale);
      const outfitTint = new THREE.Color(appearance.outfitTint);
      resident.traverse((object) => {
        if (!(object instanceof THREE.SkinnedMesh) || !object.name.startsWith(outfitPrefix + '_')) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((entry) => {
          if (entry instanceof THREE.MeshStandardMaterial) entry.color.multiply(outfitTint);
        });
      });
      person.group.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose();
      });
      person.group.clear();
      person.group.add(resident);
      attachRiggedAccessories(
        resident,
        appearance.isFemale ? femaleHair.scene : maleHair.scene,
        appearance.hairStyles,
        appearance.hairTint
      );
      if (appearance.headgear) {
        attachRiggedAccessories(resident, headgear.scene, [appearance.headgear.name], appearance.headgear.tint);
      }
      if (idleClip) {
        const residentMixer = new THREE.AnimationMixer(resident);
        residentMixer.clipAction(idleClip).play();
        residentMixers.push(residentMixer);
      }

      // Profession silhouettes: readable props layered over real cloth and armour meshes.
      const leather = material('#65432f', 0.78, 0.04);
      const brass = material('#c79b52', 0.34, 0.72);
      switch (appearance.prop) {
        case 'satchel': {
          const satchel = addMesh(new THREE.BoxGeometry(0.3, 0.34, 0.16), leather, -0.43, 0.9, 0.14, resident);
          satchel.rotation.z = -0.18;
          addMesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16), brass, 0, 1.7, 0, resident);
          break;
        }
        case 'staff': {
          const staff = addMesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), leather, 0.48, 0.82, 0.16, resident);
          staff.rotation.z = -0.08;
          addMesh(new THREE.OctahedronGeometry(0.12), brass, 0.48, 1.62, 0.16, resident);
          break;
        }
        case 'tool-pack':
          addMesh(new THREE.BoxGeometry(0.42, 0.52, 0.25), leather, 0, 1.0, -0.3, resident);
          addMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 8), brass, -0.25, 1.0, -0.34, resident);
          break;
        case 'apothecary': {
          const vial = addMesh(new THREE.CylinderGeometry(0.055, 0.07, 0.22, 8), material('#789b76', 0.22, 0.12), 0.43, 0.86, 0.2, resident);
          vial.rotation.z = -0.12;
          addMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.18, 8), material('#b7d6a0', 0.22, 0.12), 0.32, 0.72, 0.22, resident);
          break;
        }
        case 'smith':
          addMesh(new THREE.BoxGeometry(0.08, 0.62, 0.05), brass, 0.46, 0.98, 0.2, resident);
          addMesh(new THREE.BoxGeometry(0.28, 0.1, 0.08), leather, 0.46, 0.68, 0.2, resident);
          addMesh(new THREE.BoxGeometry(0.32, 0.18, 0.2), material('#59636a', 0.45, 0.62), -0.42, 1.0, 0.16, resident);
          break;
        case 'basket': {
          const basket = addMesh(new THREE.TorusGeometry(0.2, 0.035, 6, 16), leather, 0.42, 0.72, 0.18, resident);
          basket.rotation.x = Math.PI / 2;
          addMesh(new THREE.SphereGeometry(0.09, 10, 8), material('#c99a55'), 0.42, 0.78, 0.18, resident);
          break;
        }
        case 'scholar':
          addMesh(new THREE.BoxGeometry(0.28, 0.34, 0.05), leather, 0.44, 0.98, 0.2, resident);
          addMesh(new THREE.BoxGeometry(0.24, 0.3, 0.025), material('#b58c56'), 0.44, 0.98, 0.24, resident);
          break;
        case 'guard': {
          addMesh(new THREE.BoxGeometry(0.42, 0.54, 0.1), material('#6c8793', 0.5, 0.48), -0.46, 0.98, 0.12, resident);
          const spear = addMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), leather, 0.52, 0.9, 0.12, resident);
          spear.rotation.z = -0.04;
          addMesh(new THREE.ConeGeometry(0.08, 0.28, 6), brass, 0.52, 1.86, 0.12, resident);
          break;
        }
      }
      person.idleArms = [];
      person.idleLegs = [];
    });
  } catch (error) {
    console.error('External NPC GLB assets could not be loaded. Local resident models remain active.', error);
    showMessage('村人の外部モデルを読み込めませんでした。ローカルモデルで続行します。');
  }
};
const residentMixers: THREE.AnimationMixer[] = [];
void loadCharacterModels();

// A small flock of birds circles above the rooftops to make the village feel alive.
const birds: THREE.Group[] = [];
for (let i = 0; i < 5; i += 1) {
  const bird = new THREE.Group();
  const body = addMesh(new THREE.SphereGeometry(0.16, 10, 8), material('#e8dfcf'), 0, 0, 0, bird);
  body.scale.set(1.25, 0.7, 0.7);
  const wingMat = material('#6b7180');
  for (const side of [-1, 1]) {
    const wing = addMesh(new THREE.BoxGeometry(0.38, 0.045, 0.22), wingMat, side * 0.23, 0.08, 0, bird);
    wing.rotation.z = side * -0.25;
  }
  const beak = addMesh(new THREE.ConeGeometry(0.055, 0.18, 5), material('#d8a45c'), 0, -0.015, 0.2, bird);
  beak.rotation.x = Math.PI / 2;
  bird.position.set(-7 + i * 3.4, 8 + (i % 2) * 1.2, -4 - (i % 3) * 2);
  scene.add(bird);
  birds.push(bird);
}

function makeMarker(x: number, z: number, color: string) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const ring = addMesh(new THREE.TorusGeometry(0.72, 0.07, 10, 36), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 }), 0, 0.18, 0, group);
  ring.rotation.x = -Math.PI / 2;
  addMesh(new THREE.CylinderGeometry(0.035, 0.16, 2.2, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, side: THREE.DoubleSide }), 0, 1.2, 0, group);
  const crystal = addMesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshStandardMaterial({ color: '#e4fbff', emissive: color, emissiveIntensity: 1.5, metalness: 0.3 }), 0, 1.65, 0, group);
  return { group, ring, crystal };
}
const forestMarker = makeMarker(-9, -13, '#8de6b9');
let forestBattle = false;
let enemyHp = 80;
let enemyMaxHp = 80;
let battlePurpose: 'forest' | 'party-trial' | 'underground-guardian' | 'spring-guardian' | 'archive-guardian' | 'collapsed-guardian' | 'rift-warden' | 'orbital-sentinel' | 'oath-guardian' | 'conductor-herald' = 'forest';
let battleTurn = 0;
function getActiveEnemy(): THREE.Group {
  return battlePurpose === 'underground-guardian' ? ruinGuardian : battlePurpose === 'spring-guardian' ? springGuardian : battlePurpose === 'archive-guardian' ? archiveGuardian : battlePurpose === 'collapsed-guardian' ? collapsedGuardian : battlePurpose === 'rift-warden' ? riftWarden : battlePurpose === 'orbital-sentinel' ? orbitalSentinel : battlePurpose === 'oath-guardian' ? oathGuardian : battlePurpose === 'conductor-herald' ? conductorHerald : forestBeast;
}
type BattleMotion = { actor: THREE.Group; action: 'slash' | 'heal' | 'guard' | 'combo' | 'hurt'; elapsed: number; duration: number; origin: THREE.Vector3 };
let battleMotions: BattleMotion[] = [];
let enemyLunge = 0;
let enemyLungeOrigin: THREE.Vector3 | null = null;

type HitEffect = { group: THREE.Group; age: number; duration: number; materials: THREE.Material[] };
const hitEffects: HitEffect[] = [];
function spawnHitEffect() {
  const group = new THREE.Group();
  group.position.copy(getActiveEnemy().position).add(new THREE.Vector3(0, 1.25, 0.65));
  group.rotation.y = -0.45 + battleTurn * 0.31;
  const slashMaterial = new THREE.MeshBasicMaterial({ color: '#d9fbff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const slash = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.075, 8, 32, Math.PI * 1.45), slashMaterial);
  slash.rotation.z = -0.35;
  group.add(slash);
  const materials: THREE.Material[] = [slashMaterial];
  for (let i = 0; i < 9; i += 1) {
    const angle = i / 9 * Math.PI * 2;
    const sparkMaterial = new THREE.MeshBasicMaterial({ color: i % 2 ? '#8feaff' : '#fff0b2', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 3) * 0.018, 7, 6), sparkMaterial);
    spark.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.62, (i % 3 - 1) * 0.12);
    group.add(spark);
    materials.push(sparkMaterial);
  }
  scene.add(group);
  hitEffects.push({ group, age: 0, duration: 0.34, materials });
}
const forestBeast = new THREE.Group();
forestBeast.position.set(-9, 0, -13);
scene.add(forestBeast);
const beastHide = new THREE.MeshStandardMaterial({ color: '#263d3a', roughness: 0.82, metalness: 0.04 });
const beastFur = new THREE.MeshStandardMaterial({ color: '#40594d', roughness: 0.94 });
const beastBone = new THREE.MeshStandardMaterial({ color: '#b9c7ad', roughness: 0.48 });
const beastGlow = new THREE.MeshStandardMaterial({ color: '#9cf5d2', emissive: '#35d8a2', emissiveIntensity: 2.1, roughness: 0.2 });
const beastBody = addMesh(new THREE.SphereGeometry(0.9, 32, 24), beastHide, 0, 1.25, 0, forestBeast);
beastBody.scale.set(1.25, 0.78, 1.68);
const beastChest = addMesh(new THREE.SphereGeometry(0.72, 24, 18), beastFur, 0, 1.35, 0.86, forestBeast);
beastChest.scale.set(0.94, 1.05, 0.78);
const beastHead = new THREE.Group();
beastHead.position.set(0, 1.78, 1.28);
forestBeast.add(beastHead);
const skull = addMesh(new THREE.SphereGeometry(0.56, 28, 20), beastHide, 0, 0, 0.22, beastHead);
skull.scale.set(0.9, 0.88, 1.15);
const muzzle = addMesh(new THREE.SphereGeometry(0.32, 20, 16), beastFur, 0, -0.16, 0.67, beastHead);
muzzle.scale.set(0.9, 0.7, 1.18);
addMesh(new THREE.SphereGeometry(0.14, 16, 12), material('#111b1b', 0.32), 0, -0.08, 0.96, beastHead);
for (const side of [-1, 1]) {
  const horn = addMesh(new THREE.ConeGeometry(0.17, 0.9, 12), beastBone, side * 0.38, 0.62, 0.06, beastHead);
  horn.rotation.z = side * -0.52;
  const eyeSocket = addMesh(new THREE.SphereGeometry(0.17, 16, 12), material('#101c1a', 0.3), side * 0.34, 0.12, 0.58, beastHead);
  eyeSocket.scale.set(1, 0.8, 0.5);
  addMesh(new THREE.SphereGeometry(0.09, 14, 10), beastGlow, side * 0.34, 0.12, 0.65, beastHead);
  const ear = addMesh(new THREE.ConeGeometry(0.19, 0.58, 8), beastHide, side * 0.4, 0.55, -0.08, beastHead);
  ear.rotation.z = side * -0.25;
  // Layered mane plates run from the crown down the spine.
  for (let i = 0; i < 4; i += 1) {
    const mane = addMesh(new THREE.ConeGeometry(0.2, 0.62, 7), beastFur,
      side * (0.42 - i * 0.035), 1.8 - i * 0.13, 0.68 - i * 0.48, forestBeast);
    mane.rotation.z = side * -0.38;
  }
}
// Four articulated-looking legs with broad paws ground the creature's silhouette.
for (const side of [-1, 1]) {
  for (const frontLeg of [true, false]) {
    const z = frontLeg ? 0.92 : -1.05;
    const leg = addMesh(new THREE.CapsuleGeometry(0.19, 0.62, 8, 14), beastHide,
      side * 0.68, 0.58, z, forestBeast);
    leg.rotation.x = frontLeg ? -0.08 : 0.12;
    const paw = addMesh(new THREE.SphereGeometry(0.25, 16, 12), beastFur,
      side * 0.68, 0.17, z + (frontLeg ? 0.12 : -0.12), forestBeast);
    paw.scale.set(1.05, 0.55, 1.35);
    for (let claw = 0; claw < 3; claw += 1) {
      addMesh(new THREE.ConeGeometry(0.045, 0.18, 7), beastBone,
        side * 0.68 + (claw - 1) * 0.12, 0.09, z + (frontLeg ? 0.32 : 0.08), forestBeast);
    }
  }
}
const tail = addMesh(new THREE.CapsuleGeometry(0.12, 0.9, 8, 12), beastFur, 0, 1.25, -1.65, forestBeast);
tail.rotation.x = -0.8;
addMesh(new THREE.SphereGeometry(0.22, 14, 10), beastGlow, 0, 1.65, -2.12, forestBeast);
forestBeast.visible = false;

// A distinct stone-and-bronze sentinel guards the Queen's sealed archive.
const ruinGuardian = new THREE.Group();
ruinGuardian.position.set(106, 0, -24);
scene.add(ruinGuardian);
const guardianStone = material('#555b68', 0.94, 0.12);
const guardianDarkStone = material('#303746', 0.9, 0.18);
const guardianBronze = material('#9c7544', 0.42, 0.62);
const guardianCore = new THREE.MeshStandardMaterial({ color: '#8bd9ff', emissive: '#318bce', emissiveIntensity: 2.2, metalness: 0.45, roughness: 0.24 });
const guardianTorso = addMesh(new THREE.BoxGeometry(1.55, 1.9, 0.9), guardianStone, 0, 1.75, 0, ruinGuardian);
guardianTorso.rotation.z = -0.035;
addMesh(new THREE.BoxGeometry(1.12, 0.8, 0.8), guardianDarkStone, 0, 3.05, 0.04, ruinGuardian);
addMesh(new THREE.OctahedronGeometry(0.48, 1), guardianCore, 0, 2.02, 0.53, ruinGuardian);
for (const side of [-1, 1]) {
  const shoulder = addMesh(new THREE.DodecahedronGeometry(0.72, 0), guardianBronze, side * 1.02, 2.62, 0, ruinGuardian);
  shoulder.scale.set(1.18, 0.92, 1.12);
  const arm = addMesh(new THREE.CapsuleGeometry(0.28, 0.92, 6, 10), guardianDarkStone, side * 1.22, 1.62, 0.08, ruinGuardian);
  arm.rotation.z = side * -0.12;
  addMesh(new THREE.BoxGeometry(0.72, 0.42, 0.7), guardianBronze, side * 1.26, 0.92, 0.12, ruinGuardian);
  const leg = addMesh(new THREE.CapsuleGeometry(0.32, 0.72, 6, 10), guardianStone, side * 0.48, 0.48, 0, ruinGuardian);
  leg.rotation.z = side * -0.06;
  addMesh(new THREE.BoxGeometry(0.72, 0.32, 0.92), guardianDarkStone, side * 0.48, 0.16, 0.12, ruinGuardian);
  addMesh(new THREE.ConeGeometry(0.15, 0.65, 8), guardianBronze, side * 0.42, 3.6, -0.05, ruinGuardian).rotation.z = side * -0.18;
}
ruinGuardian.visible = false;

const ruinMarker = makeMarker(9, -19, '#a9a0ff');
const portal = new THREE.Group();
portal.position.set(0, 0, -29);
scene.add(portal);
for (let i = 0; i < 3; i += 1) {
  const ring = addMesh(new THREE.TorusGeometry(2.15 + i * 0.42, 0.085, 12, 64), new THREE.MeshStandardMaterial({ color: ['#65dff0', '#9a9bff', '#d3f7ff'][i], emissive: '#267caa', emissiveIntensity: 1.1, metalness: 0.5 }), 0, 3 + i * 0.12, 0, portal);
  ring.rotation.y = i * 0.4;
}
addMesh(new THREE.CircleGeometry(1.85, 48), new THREE.MeshBasicMaterial({ color: '#286e9a', transparent: true, opacity: 0.22, side: THREE.DoubleSide }), 0, 3, 0, portal).rotation.y = Math.PI;
const portalParticles: THREE.Mesh[] = [];
for (let i = 0; i < 24; i += 1) {
  const angle = i * Math.PI * 2 / 24;
  const particle = addMesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: '#c8faff' }), Math.cos(angle) * 2.1, 3 + Math.sin(angle) * 2.1, 0, portal);
  portalParticles.push(particle);
}

const forestPosition = new THREE.Vector3(-9, 0, -13);
const ruinPosition = new THREE.Vector3(9, 0, -19);
const portalPosition = new THREE.Vector3(0, 0, -29);

// Chapter 2 is a separate underground map offset from the village world.
// World-space coordinates keep camera following, collision, and save positions consistent.
const royalRuinsWorld = new THREE.Group();
royalRuinsWorld.position.set(100, 0, 0);
scene.add(royalRuinsWorld);
addBox(6, -0.32, -5, 24, 0.64, 52, '#34343d', royalRuinsWorld);
addBox(-6.2, 2.5, -5, 0.8, 5, 52, '#4a4650', royalRuinsWorld);
addBox(18.2, 2.5, -5, 0.8, 5, 52, '#4a4650', royalRuinsWorld);
addBox(6, 2.5, -31.2, 24, 5, 0.8, '#4a4650', royalRuinsWorld);
addBox(-1.5, 2.5, 21.2, 9, 5, 0.8, '#4a4650', royalRuinsWorld);
addBox(13.5, 2.5, 21.2, 9, 5, 0.8, '#4a4650', royalRuinsWorld);
for (const z of [-3, -11, -19, -27]) {
  for (const x of [-3.7, 15.7]) {
    addBox(x, 2.2, z, 0.95, 4.4, 0.95, '#625b60', royalRuinsWorld);
    collisionCircles.push({ x: 100 + x, z, radius: 0.82 });
  }
}
const ruinsAltar = new THREE.Group();
ruinsAltar.position.set(106, 0, -7);
scene.add(ruinsAltar);
addBox(0, 0.38, 0, 3.6, 0.76, 2.7, '#716b70', ruinsAltar);
addBox(0, 0.82, 0, 2.5, 0.16, 1.8, '#b49b73', ruinsAltar);
addMesh(new THREE.CylinderGeometry(0.82, 0.96, 0.28, 8), guardianBronze, 0, 1.02, 0, ruinsAltar);
const altarCrystal = addMesh(new THREE.OctahedronGeometry(0.55, 1), guardianCore, 0, 1.78, 0, ruinsAltar);
altarCrystal.rotation.y = Math.PI / 4;

const ruinSealDefinitions: ReadonlyArray<{ id: RuinSeal; x: number; z: number; color: string }> = [
  { id: 'moon', x: 100, z: -15, color: '#79d8ff' },
  { id: 'sun', x: 106, z: -19, color: '#ffc76b' },
  { id: 'star', x: 112, z: -15, color: '#b99aff' }
];
const ruinSealActors = ruinSealDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addBox(0, 0.38, 0, 1.8, 0.76, 1.8, '#59545e', group);
  addBox(0, 0.82, 0, 1.35, 0.12, 1.35, '#9d8b78', group);
  const glow = new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.24 });
  const crystal = addMesh(definition.id === 'moon' ? new THREE.TorusGeometry(0.42, 0.13, 10, 28, Math.PI * 1.55) : definition.id === 'sun' ? new THREE.SphereGeometry(0.43, 18, 14) : new THREE.OctahedronGeometry(0.58, 0), glow, 0, 1.45, 0, group);
  if (definition.id === 'moon') crystal.rotation.z = -0.5;
  if (definition.id === 'sun') {
    for (let ray = 0; ray < 8; ray += 1) {
      const angle = ray * Math.PI / 4;
      const spike = addMesh(new THREE.ConeGeometry(0.075, 0.32, 6), glow, Math.cos(angle) * 0.62, 1.45 + Math.sin(angle) * 0.62, 0, group);
      spike.rotation.z = -angle;
    }
  }
  return { ...definition, group, crystal };
});
const ruinDoor = new THREE.Group();
ruinDoor.position.set(106, 0, -22);
scene.add(ruinDoor);
addBox(-3.2, 2.3, 0, 1.1, 4.6, 0.9, '#57505b', ruinDoor);
addBox(3.2, 2.3, 0, 1.1, 4.6, 0.9, '#57505b', ruinDoor);
addBox(0, 4.35, 0, 7.5, 0.7, 0.9, '#85735f', ruinDoor);
const recordingCrystal = new THREE.Group();
recordingCrystal.position.set(106, 0, -27.2);
scene.add(recordingCrystal);
addMesh(new THREE.CylinderGeometry(0.72, 0.9, 0.32, 8), guardianBronze, 0, 0.16, 0, recordingCrystal);
const recordingCore = addMesh(new THREE.OctahedronGeometry(0.72, 1), guardianCore, 0, 1.18, 0, recordingCrystal);
recordingCore.rotation.y = 0.3;
const ruinExitPortal = new THREE.Group();
ruinExitPortal.position.set(106, 0, 1.5);
scene.add(ruinExitPortal);
for (let ring = 0; ring < 2; ring += 1) {
  const mesh = addMesh(new THREE.TorusGeometry(1.6 + ring * 0.32, 0.075, 10, 40), new THREE.MeshStandardMaterial({ color: ring ? '#c7a9ff' : '#78d9ef', emissive: '#5a9fcf', emissiveIntensity: 1.1, metalness: 0.55 }), 0, 2.2 + ring * 0.12, 0, ruinExitPortal);
  mesh.rotation.y = ring * 0.3;
}
const ruinsLights = [
  new THREE.PointLight(0x8bbcff, 7, 18),
  new THREE.PointLight(0xffbd72, 6, 16),
  new THREE.PointLight(0x8bbcff, 7, 18)
];
ruinsLights[0].position.set(106, 3.2, -7);
ruinsLights[1].position.set(100, 3, -17);
ruinsLights[2].position.set(106, 3.2, -25);
ruinsLights.forEach((light) => scene.add(light));
const ruinsAltarPosition = new THREE.Vector3(106, 0, -7);
const ruinGuardianPosition = new THREE.Vector3(106, 0, -24);
const recordingCrystalPosition = new THREE.Vector3(106, 0, -27.2);
const ruinExitPosition = new THREE.Vector3(106, 0, 1.5);
const ruinSequenceLabel = RUIN_SEAL_SEQUENCE.map((seal) => seal === 'moon' ? '月' : seal === 'sun' ? '太陽' : '星').join(' → ');

// Chapter 3: the primitive era is a separate, lush valley with its own visual language.
const primitiveWorld = new THREE.Group();
primitiveWorld.position.set(200, 0, 0);
scene.add(primitiveWorld);
addBox(9, -0.34, -7, 30, 0.68, 54, '#345642', primitiveWorld);
addBox(8, -0.16, 2, 5.2, 0.12, 34, '#b69a67', primitiveWorld);
addBox(8, -0.08, -19, 3.2, 0.1, 16, '#c5aa73', primitiveWorld);
const primitiveWater = new THREE.MeshStandardMaterial({ color: '#3daaa4', roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.82, emissive: '#145f61', emissiveIntensity: 0.24 });
addMesh(new THREE.BoxGeometry(24, 0.12, 3.4), primitiveWater, 9, -0.05, -22, primitiveWorld);
addMesh(new THREE.BoxGeometry(3.8, 0.14, 6.2), material('#c4a879'), 8, 0.02, -22, primitiveWorld);
for (const tree of [{x:-4,z:-4,s:1.1},{x:2,z:-17,s:1.25},{x:22,z:-4,s:1.05},{x:23,z:-17,s:1.3},{x:-3,z:-28,s:1.2},{x:16,z:-31,s:1.1}]) {
  collisionCircles.push({ x: 200 + tree.x, z: tree.z, radius: 1.05 * tree.s });
  const trunk = addMesh(new THREE.CylinderGeometry(0.32 * tree.s, 0.52 * tree.s, 4.6 * tree.s, 7), material('#76513a'), tree.x, 2.3 * tree.s, tree.z, primitiveWorld);
  trunk.rotation.z = (tree.x % 2 ? 1 : -1) * 0.08;
  for (let crown = 0; crown < 3; crown += 1) {
    const canopy = addMesh(new THREE.IcosahedronGeometry(2.15 * tree.s, 1), material(['#245c43','#2e704b','#397a52'][crown]), tree.x + (crown - 1) * 0.72, 4.1 * tree.s + crown * 0.48, tree.z + (crown % 2 ? 0.55 : -0.45), primitiveWorld);
    canopy.scale.set(1.15, 0.78, 1.08);
  }
}
const tribalHuts = [{x:2,z:-2},{x:14,z:-4},{x:18,z:-10}];
for (const hut of tribalHuts) {
  const shelter = new THREE.Group();
  shelter.position.set(hut.x, 0, hut.z);
  primitiveWorld.add(shelter);
  for (const side of [-1, 1]) {
    addBox(side * 1.55, 1.25, 0, 0.22, 2.5, 0.22, '#79543a', shelter);
    addBox(side * 1.55, 1.25, -2.4, 0.22, 2.5, 0.22, '#79543a', shelter);
  }
  addBox(0, 0.2, -1.2, 3.3, 0.38, 3.1, '#9c8159', shelter);
  const roof = addMesh(new THREE.ConeGeometry(2.55, 1.65, 5), material('#8a633d'), 0, 3.1, -1.2, shelter);
  roof.rotation.y = Math.PI / 5;
  addBox(0, 1.25, 0.45, 1.15, 2.2, 0.16, '#5a3d2d', shelter);
}
const primitivePortal = new THREE.Group();
primitivePortal.position.set(206, 0, 14);
scene.add(primitivePortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), new THREE.MeshStandardMaterial({ color: ring === 1 ? '#b3e8bb' : '#6ed6c5', emissive: '#277d70', emissiveIntensity: 1.15, metalness: 0.5 }), 0, 2.2 + ring * 0.16, 0, primitivePortal);
  portalRing.rotation.y = ring * 0.38;
}
const tribalElder = makeCharacter('#7b5738', '#30251d', 'elder', 4);
tribalElder.position.set(206, 0, -3);
scene.add(tribalElder);
const elderHeadband = addMesh(new THREE.TorusGeometry(0.34, 0.075, 8, 20), material('#d1a64d'), 0, 2.58, 0, tribalElder);
elderHeadband.rotation.x = Math.PI / 2;
for (let feather = 0; feather < 3; feather += 1) {
  const plume = addMesh(new THREE.ConeGeometry(0.12, 0.72 + feather * 0.12, 5), material(['#d45b43','#e0b34f','#4b9d87'][feather]), (feather - 1) * 0.22, 3.12 + feather * 0.04, -0.02, tribalElder);
  plume.rotation.z = (feather - 1) * -0.22;
}
asha.position.set(200, 0, -9);
asha.rotation.y = Math.PI / 2;
const waterRuneDefinitions = [
  { id: 'river', x: 198, z: -16, color: '#62d9d0', label: '川の石' },
  { id: 'rain', x: 211, z: -13, color: '#8ab8f4', label: '雨の石' },
  { id: 'spring', x: 218, z: -24, color: '#a6e68c', label: '泉の石' }
] as const;
const waterRunestones = waterRuneDefinitions.map((definition, index) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.82, 1.02, 0.48, 7), material('#87775a'), 0, 0.24, 0, group);
  addMesh(new THREE.BoxGeometry(0.82, 1.45, 0.42), material('#a99a75'), 0, 1.08, 0, group).rotation.z = (index - 1) * 0.08;
  const crystal = addMesh(new THREE.OctahedronGeometry(0.46, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.45, metalness: 0.24, roughness: 0.3 }), 0, 1.98, 0, group);
  addMesh(new THREE.TorusGeometry(0.62, 0.055, 8, 28), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.35 }), 0, 1.1, 0.02, group).rotation.x = Math.PI / 2;
  return { ...definition, bit: 1 << index, group, crystal };
});
const springCorePosition = new THREE.Vector3(212, 0, -30);
const springCore = new THREE.Group();
springCore.position.copy(springCorePosition);
scene.add(springCore);
addMesh(new THREE.CylinderGeometry(2.0, 2.35, 0.58, 10), material('#8e8062'), 0, 0.29, 0, springCore);
const springCrystalMaterial = new THREE.MeshStandardMaterial({ color: '#8ce7d0', emissive: '#3aa98f', emissiveIntensity: 0.45, metalness: 0.28, roughness: 0.18 });
addMesh(new THREE.OctahedronGeometry(1.05, 1), springCrystalMaterial, 0, 1.75, 0, springCore);
const springGuardian = new THREE.Group();
springGuardian.position.set(212, 0, -25);
scene.add(springGuardian);
const springHide = material('#426b5d', 0.92, 0.08);
const springScale = material('#8c9d68', 0.74, 0.18);
const springFin = material('#57b8a6', 0.38, 0.42);
const guardianBody = addMesh(new THREE.SphereGeometry(1, 18, 14), springHide, 0, 1.15, 0, springGuardian);
guardianBody.scale.set(1.55, 0.92, 1.9);
addMesh(new THREE.SphereGeometry(0.68, 14, 12), springScale, 0, 1.72, 1.35, springGuardian).scale.set(1.12, 0.82, 1.2);
for (const side of [-1, 1]) {
  addMesh(new THREE.ConeGeometry(0.34, 1.05, 7), springFin, side * 1.15, 1.45, -0.55, springGuardian).rotation.z = side * -0.75;
  addMesh(new THREE.CapsuleGeometry(0.22, 0.75, 5, 8), springHide, side * 0.92, 0.62, 0.8, springGuardian).rotation.z = side * 0.45;
  const eye = addMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#d48d32', emissiveIntensity: 1.5 }), side * 0.38, 1.95, 1.82, springGuardian);
  eye.scale.set(1, 0.72, 0.6);
}
addMesh(new THREE.ConeGeometry(0.3, 1.4, 7), springScale, 0, 1.05, -2.15, springGuardian).rotation.x = Math.PI / 2;
springGuardian.visible = false;
const primitiveLights = [new THREE.PointLight(0x73d7b4, 4.5, 26), new THREE.PointLight(0x6fc6df, 5, 18)];
primitiveLights[0].position.set(206, 6, -5);
primitiveLights[1].position.set(212, 3.5, -29);
primitiveLights.forEach((light) => scene.add(light));
const tribalElderPosition = new THREE.Vector3(206, 0, -3);
const ashaPosition = new THREE.Vector3(200, 0, -9);
const primitivePortalPosition = new THREE.Vector3(206, 0, 14);
const springGuardianPosition = new THREE.Vector3(212, 0, -25);

// Chapter 4: a canal city where early engineers studied the same time-energy signature.
const civilizationWorld = new THREE.Group();
civilizationWorld.position.set(300, 0, 0);
scene.add(civilizationWorld);
addBox(10, -0.34, -7, 32, 0.68, 54, '#9b9d8c', civilizationWorld);
addBox(10, -0.08, 3, 7.2, 0.12, 30, '#c7bda2', civilizationWorld);
const canalWater = new THREE.MeshStandardMaterial({ color: '#328f9b', roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.86, emissive: '#155b70', emissiveIntensity: 0.28 });
addMesh(new THREE.BoxGeometry(25, 0.14, 4.4), canalWater, 10, -0.03, -13, civilizationWorld);
addMesh(new THREE.BoxGeometry(4.8, 0.22, 6.4), material('#d0c6ad'), 10, 0.04, -13, civilizationWorld);
addMesh(new THREE.BoxGeometry(25, 0.14, 3.2), canalWater, 10, -0.03, -25, civilizationWorld);
addMesh(new THREE.BoxGeometry(4.8, 0.22, 5.2), material('#d0c6ad'), 10, 0.04, -25, civilizationWorld);
const cityBuildings = [{x:1,z:-3,s:1.0},{x:20,z:-4,s:1.1},{x:2,z:-29,s:1.2},{x:21,z:-31,s:1.15}];
for (const building of cityBuildings) {
  const block = new THREE.Group();
  block.position.set(building.x, 0, building.z);
  civilizationWorld.add(block);
  addBox(0, 2.0 * building.s, 0, 5.2 * building.s, 4.0 * building.s, 5.2 * building.s, '#c5c2b2', block);
  addBox(0, 4.1 * building.s, 0, 5.7 * building.s, 0.36, 5.7 * building.s, '#8c9b9a', block);
  for (const side of [-1,1]) {
    addBox(side * 1.35 * building.s, 2.1 * building.s, 2.64 * building.s, 0.72, 1.35 * building.s, 0.12, '#4b7d85', block);
    addBox(side * 1.35 * building.s, 2.1 * building.s, -2.64 * building.s, 0.72, 1.35 * building.s, 0.12, '#4b7d85', block);
  }
  collisionCircles.push({ x: 300 + building.x, z: building.z, radius: 2.6 * building.s });
}
const waterwheel = new THREE.Group();
waterwheel.position.set(303, 1.65, -13);
scene.add(waterwheel);
addMesh(new THREE.TorusGeometry(1.45, 0.16, 10, 28), material('#a96f43', 0.48, 0.5), 0, 0, 0, waterwheel);
for (let blade = 0; blade < 10; blade += 1) {
  const angle = blade * Math.PI * 2 / 10;
  const paddle = addMesh(new THREE.BoxGeometry(0.18, 0.68, 0.22), material('#bd8a55'), Math.cos(angle) * 1.35, Math.sin(angle) * 1.35, 0, waterwheel);
  paddle.rotation.z = -angle;
}
const observatory = new THREE.Group();
observatory.position.set(308, 0, -27);
scene.add(observatory);
addMesh(new THREE.CylinderGeometry(4.0, 4.6, 0.85, 10), material('#b8b5a3'), 0, 0.42, 0, observatory);
addMesh(new THREE.CylinderGeometry(2.8, 3.4, 3.6, 10), material('#8d9b9b'), 0, 2.55, 0, observatory);
const observatoryDome = addMesh(new THREE.SphereGeometry(2.95, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6cabb0', metalness: 0.42, roughness: 0.18, transparent: true, opacity: 0.86, emissive: '#2d7181', emissiveIntensity: 0.25 }), 0, 4.35, 0, observatory);
observatoryDome.scale.y = 0.78;
const cityPortal = new THREE.Group();
cityPortal.position.set(316, 0, 14);
scene.add(cityPortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), new THREE.MeshStandardMaterial({ color: ring === 1 ? '#f2d18c' : '#7edce3', emissive: '#287f98', emissiveIntensity: 1.15, metalness: 0.55 }), 0, 2.2 + ring * 0.16, 0, cityPortal);
  portalRing.rotation.y = ring * 0.38;
}
const cityArchivist = makeCharacter('#486b70', '#b5b9ad', 'elder', 6);
cityArchivist.position.set(316, 0, -3);
scene.add(cityArchivist);
addMesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), material('#c8d5cf', 0.3, 0.55), 0.2, 2.25, 0.34, cityArchivist).rotation.y = Math.PI / 2;
const archiveRelayDefinitions = [
  { id: 'north', x: 302, z: -17, bit: 1, color: '#67d6cf', label: '北の記録端末' },
  { id: 'east', x: 324, z: -15, bit: 2, color: '#83b5f0', label: '東の記録端末' },
  { id: 'deep', x: 316, z: -22, bit: 4, color: '#e5c17a', label: '深層の記録端末' }
] as const;
const archiveRelays = archiveRelayDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.72, 0.9, 0.56, 8), material('#737f7d'), 0, 0.28, 0, group);
  addMesh(new THREE.BoxGeometry(0.72, 1.45, 0.52), material('#9daaa1'), 0, 1.15, 0, group);
  const crystal = addMesh(new THREE.OctahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.45, metalness: 0.45, roughness: 0.2 }), 0, 2.1, 0, group);
  return { ...definition, group, crystal };
});
const archiveCorePosition = new THREE.Vector3(316, 0, -31);
const archiveCore = new THREE.Group();
archiveCore.position.copy(archiveCorePosition);
scene.add(archiveCore);
addMesh(new THREE.CylinderGeometry(2.1, 2.4, 0.65, 10), material('#8d948c'), 0, 0.32, 0, archiveCore);
const archiveCoreCrystalMaterial = new THREE.MeshStandardMaterial({ color: '#b0e5df', emissive: '#4c9ca5', emissiveIntensity: 0.45, metalness: 0.48, roughness: 0.16 });
addMesh(new THREE.DodecahedronGeometry(1.12, 1), archiveCoreCrystalMaterial, 0, 1.82, 0, archiveCore);
const archiveGuardian = new THREE.Group();
archiveGuardian.position.set(316, 0, -26);
scene.add(archiveGuardian);
const archiveIron = material('#45575a', 0.42, 0.72);
const archiveCopper = material('#ad8050', 0.4, 0.62);
const archiveGlow = new THREE.MeshStandardMaterial({ color: '#a2f4e6', emissive: '#38bba8', emissiveIntensity: 2.0, metalness: 0.4, roughness: 0.18 });
const archiveTorso = addMesh(new THREE.BoxGeometry(1.55, 1.95, 0.9), archiveIron, 0, 1.75, 0, archiveGuardian);
archiveTorso.rotation.z = 0.025;
addMesh(new THREE.BoxGeometry(1.1, 0.78, 0.78), archiveCopper, 0, 3.0, 0, archiveGuardian);
addMesh(new THREE.OctahedronGeometry(0.52, 1), archiveGlow, 0, 2.0, 0.52, archiveGuardian);
for (const side of [-1,1]) {
  const shoulder = addMesh(new THREE.TorusGeometry(0.52, 0.15, 8, 18), archiveCopper, side * 1.0, 2.55, 0, archiveGuardian);
  shoulder.rotation.y = Math.PI / 2;
  addMesh(new THREE.CapsuleGeometry(0.25, 0.9, 6, 10), archiveIron, side * 1.18, 1.55, 0, archiveGuardian).rotation.z = side * -0.12;
  addMesh(new THREE.BoxGeometry(0.66, 0.38, 0.72), archiveCopper, side * 1.2, 0.92, 0.08, archiveGuardian);
  addMesh(new THREE.CapsuleGeometry(0.3, 0.72, 6, 10), archiveIron, side * 0.46, 0.46, 0, archiveGuardian);
  addMesh(new THREE.SphereGeometry(0.12, 10, 8), archiveGlow, side * 0.32, 3.12, 0.4, archiveGuardian);
}
archiveGuardian.visible = false;
const cityLights = [new THREE.PointLight(0x69c8cf, 4.2, 25), new THREE.PointLight(0x9ed8f0, 5.2, 20)];
cityLights[0].position.set(316, 5, -8);
cityLights[1].position.set(316, 4, -28);
cityLights.forEach((light) => scene.add(light));
const cityArchivistPosition = new THREE.Vector3(316, 0, -3);
const rizeCityPosition = new THREE.Vector3(308, 0, -9);
const cityPortalPosition = new THREE.Vector3(316, 0, 14);
const archiveGuardianPosition = new THREE.Vector3(316, 0, -26);

// Chapter 5: a collapsed future district where survivors protect a failing generator.
const collapsedWorld = new THREE.Group();
collapsedWorld.position.set(400, 0, 0);
scene.add(collapsedWorld);
addBox(10, -0.36, -7, 32, 0.72, 54, '#55534e', collapsedWorld);
addBox(10, -0.08, 3, 6.2, 0.12, 30, '#77736b', collapsedWorld);
addBox(10, -0.06, -14, 4.2, 0.1, 22, '#706b61', collapsedWorld);
const rustMetal = '#8b573c';
const rustMetalMaterial = material(rustMetal, 0.78, 0.22);
const deadConcrete = '#77766d';
const deadConcreteMaterial = material(deadConcrete, 0.96, 0.04);
for (const ruin of [{x:1,z:-5,h:7,lean:-0.12},{x:24,z:-7,h:9,lean:0.16},{x:2,z:-29,h:6,lean:0.2},{x:24,z:-30,h:8,lean:-0.18}]) {
  const shell = new THREE.Group();
  shell.position.set(ruin.x, 0, ruin.z);
  collapsedWorld.add(shell);
  const tower = addBox(0, ruin.h / 2, 0, 5.2, ruin.h, 5.4, deadConcrete, shell);
  tower.rotation.z = ruin.lean;
  for (let floor = 1; floor < 4; floor += 1) {
    addBox(0, floor * 1.75, 2.74, 4.2, 0.14, 0.12, rustMetal, shell);
    addBox(-1.4, floor * 1.75 + 0.65, 2.76, 0.16, 1.2, 0.12, rustMetal, shell);
  }
  addBox(0, ruin.h + 0.16, 0, 5.6, 0.32, 5.8, rustMetal, shell);
  collisionCircles.push({ x: 400 + ruin.x, z: ruin.z, radius: 2.8 });
}
for (const rubble of [{x:4,z:-16,s:1.1},{x:18,z:-9,s:0.9},{x:25,z:-19,s:1.2},{x:5,z:-31,s:1.0},{x:19,z:-29,s:0.85}]) {
  const debris = addMesh(new THREE.DodecahedronGeometry(1.15 * rubble.s, 0), deadConcreteMaterial, rubble.x, 0.62 * rubble.s, rubble.z, collapsedWorld);
  debris.rotation.set(rubble.x * 0.13, rubble.z * 0.08, rubble.z * -0.04);
}
const toxicWater = new THREE.MeshStandardMaterial({ color: '#647b56', roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.82, emissive: '#324a2c', emissiveIntensity: 0.35 });
for (const pool of [{x:5,z:-22,sx:3.4,sz:2.0},{x:23,z:-20,sx:2.5,sz:3.0},{x:14,z:-32,sx:3.2,sz:1.5}]) {
  addMesh(new THREE.CircleGeometry(1, 18), toxicWater, pool.x, -0.005, pool.z, collapsedWorld).scale.set(pool.sx, pool.sz, 1);
}
const survivorShelter = new THREE.Group();
survivorShelter.position.set(15, 0, 1);
collapsedWorld.add(survivorShelter);
addBox(0, 1.25, 0, 7.2, 2.5, 5.4, '#625c50', survivorShelter);
addBox(0, 2.65, 0, 7.6, 0.3, 5.8, rustMetal, survivorShelter);
for (const side of [-1,1]) {
  addBox(side * 3.4, 1.35, 0, 0.22, 2.7, 5.6, '#a06a45', survivorShelter);
  addMesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: '#a7e5e5', emissive: '#3f9d9e', emissiveIntensity: 1.4 }), side * 2.6, 1.8, 2.75, survivorShelter);
}
const survivorLeader = makeCharacter('#61594d', '#b47d49', 'elder', 7);
survivorLeader.position.set(416, 0, -3);
scene.add(survivorLeader);
addMesh(new THREE.TorusGeometry(0.34, 0.075, 8, 18), material('#b77b4d'), 0, 2.5, 0, survivorLeader).rotation.x = Math.PI / 2;
gear.position.set(408, 0, -9);
gear.rotation.y = -Math.PI / 2;
const powerCellDefinitions = [
  { id: 'shelter', x: 400, z: -17, bit: 1, color: '#70d5d0', label: '避難所の電池' },
  { id: 'transit', x: 414, z: -15, bit: 2, color: '#e1a25e', label: '高架線の電池' },
  { id: 'reactor', x: 422, z: -24, bit: 4, color: '#a8c7f2', label: '炉心区画の電池' }
] as const;
const powerCellActors = powerCellDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.78, 0.88, 0.42, 8), rustMetalMaterial, 0, 0.21, 0, group);
  const battery = addMesh(new THREE.BoxGeometry(0.92, 1.45, 0.64), material('#5b625f', 0.45, 0.55), 0, 1.12, 0, group);
  battery.rotation.z = 0.035;
  const cell = addMesh(new THREE.OctahedronGeometry(0.48, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.5, metalness: 0.35, roughness: 0.2 }), 0, 2.08, 0, group);
  return { ...definition, group, cell };
});
const generatorCorePosition = new THREE.Vector3(414, 0, -31);
const generatorCore = new THREE.Group();
generatorCore.position.copy(generatorCorePosition);
scene.add(generatorCore);
addMesh(new THREE.CylinderGeometry(2.2, 2.7, 0.75, 9), rustMetalMaterial, 0, 0.38, 0, generatorCore);
const generatorCoreMaterial = new THREE.MeshStandardMaterial({ color: '#b9e9df', emissive: '#4ca6a0', emissiveIntensity: 0.4, metalness: 0.45, roughness: 0.16 });
addMesh(new THREE.IcosahedronGeometry(1.25, 1), generatorCoreMaterial, 0, 1.95, 0, generatorCore);
const collapsedGuardian = new THREE.Group();
collapsedGuardian.position.set(414, 0, -26);
scene.add(collapsedGuardian);
const warMachineIron = material('#424b4a', 0.46, 0.7);
const warMachineRust = material('#a25e3d', 0.62, 0.42);
const warMachineGlow = new THREE.MeshStandardMaterial({ color: '#ffd19b', emissive: '#d85d32', emissiveIntensity: 1.8, metalness: 0.35, roughness: 0.2 });
const machineTorso = addMesh(new THREE.BoxGeometry(2.0, 2.25, 1.2), warMachineIron, 0, 1.85, 0, collapsedGuardian);
machineTorso.rotation.z = -0.06;
addMesh(new THREE.BoxGeometry(1.5, 0.9, 1.05), warMachineRust, 0.12, 3.35, 0.08, collapsedGuardian);
addMesh(new THREE.CylinderGeometry(0.54, 0.7, 0.32, 9), warMachineGlow, 0.12, 2.2, 0.68, collapsedGuardian).rotation.x = Math.PI / 2;
for (const side of [-1,1]) {
  addMesh(new THREE.CylinderGeometry(0.55, 0.7, 0.85, 8), warMachineRust, side * 1.25, 2.8, 0, collapsedGuardian).rotation.z = Math.PI / 2;
  addMesh(new THREE.CapsuleGeometry(0.32, 1.0, 5, 8), warMachineIron, side * 1.42, 1.7, 0, collapsedGuardian).rotation.z = side * -0.16;
  addMesh(new THREE.BoxGeometry(0.82, 0.45, 0.8), warMachineRust, side * 1.5, 0.95, 0.05, collapsedGuardian);
  addMesh(new THREE.CylinderGeometry(0.34, 0.42, 1.0, 8), warMachineIron, side * 0.62, 0.5, 0, collapsedGuardian);
}
collapsedGuardian.visible = false;
const collapsedPortal = new THREE.Group();
collapsedPortal.position.set(414, 0, 14);
scene.add(collapsedPortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), new THREE.MeshStandardMaterial({ color: ring === 1 ? '#e6b07b' : '#83d5d3', emissive: '#286f79', emissiveIntensity: 1.1, metalness: 0.55 }), 0, 2.2 + ring * 0.16, 0, collapsedPortal);
  portalRing.rotation.y = ring * 0.38;
}
const collapsedLights = [new THREE.PointLight(0xd17a4c, 3.2, 26), new THREE.PointLight(0x62c4c4, 4.5, 20)];
collapsedLights[0].position.set(414, 5, -7);
collapsedLights[1].position.set(414, 4, -30);
collapsedLights.forEach((light) => scene.add(light));
const survivorLeaderPosition = new THREE.Vector3(416, 0, -3);
const gearPosition = new THREE.Vector3(408, 0, -9);
const collapsedPortalPosition = new THREE.Vector3(414, 0, 14);
const collapsedGuardianPosition = new THREE.Vector3(414, 0, -26);

// Chapter 6: the time-rift is a fractured space between eras, not a conventional landscape.
const timeRiftWorld = new THREE.Group();
timeRiftWorld.position.set(500, 0, 0);
scene.add(timeRiftWorld);
const riftStone = material('#514d78', 0.7, 0.28);
const riftEdge = material('#8279a9', 0.5, 0.4);
addBox(8, -0.42, 3, 17, 0.84, 18, '#454364', timeRiftWorld);
addBox(18, -0.4, -12, 14, 0.8, 18, '#4b456e', timeRiftWorld);
addBox(8, -0.38, -28, 16, 0.76, 12, '#4c456f', timeRiftWorld);
addBox(2, -0.4, -17, 12, 0.8, 12, '#4b456e', timeRiftWorld);
addBox(16, -0.4, -28, 18, 0.8, 14, '#4c456f', timeRiftWorld);
addBox(26, -0.42, -24, 12, 0.84, 12, '#4b456e', timeRiftWorld);
addBox(11, -0.2, -16, 9, 0.36, 3.2, '#6d6590', timeRiftWorld);
addBox(22, -0.2, -21, 8, 0.36, 3.2, '#6d6590', timeRiftWorld);
addBox(18, -0.2, -3, 3.2, 0.36, 16, '#6d6590', timeRiftWorld);
addBox(18, -0.2, -24, 3.2, 0.36, 12, '#6d6590', timeRiftWorld);
for (const shard of [{x:1,z:-10,s:1.2},{x:26,z:-5,s:1.1},{x:27,z:-30,s:1.3},{x:2,z:-32,s:0.9}]) {
  const fragment = addMesh(new THREE.OctahedronGeometry(1.4 * shard.s, 0), riftStone, shard.x, -0.7, shard.z, timeRiftWorld);
  fragment.rotation.set(0.35, shard.x * 0.1, 0.45);
}
const riftRingMaterial = new THREE.MeshStandardMaterial({ color: '#a59bd6', emissive: '#6656ba', emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.22 });
const riftClockwork = new THREE.Group();
riftClockwork.position.set(508, 5.5, -8);
scene.add(riftClockwork);
for (let ring = 0; ring < 3; ring += 1) {
  const clockRing = addMesh(new THREE.TorusGeometry(2.4 + ring * 0.72, 0.08, 10, 44), riftRingMaterial, 0, 0, 0, riftClockwork);
  clockRing.rotation.x = Math.PI / 2 + ring * 0.28;
  clockRing.rotation.z = ring * 0.36;
}
addMesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 8), riftRingMaterial, 0, 0, 0, riftClockwork).rotation.z = Math.PI / 2;
addMesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), riftRingMaterial, 0, 0, 0, riftClockwork).rotation.x = Math.PI / 2;
const hourglassPillars = [{x:2,z:-4},{x:25,z:-18},{x:8,z:-31}];
for (const pillar of hourglassPillars) {
  const column = new THREE.Group();
  column.position.set(pillar.x, 0, pillar.z);
  timeRiftWorld.add(column);
  addMesh(new THREE.CylinderGeometry(0.48, 0.7, 2.8, 7), riftEdge, 0, 1.4, 0, column);
  addMesh(new THREE.ConeGeometry(0.82, 0.75, 7), riftRingMaterial, 0, 2.9, 0, column);
  addMesh(new THREE.ConeGeometry(0.82, 0.75, 7), riftRingMaterial, 0, 0.0, 0, column).rotation.z = Math.PI;
}
const riftEnergyMaterial = new THREE.MeshStandardMaterial({ color: '#9c7bf2', emissive: '#7455e5', emissiveIntensity: 1.3, transparent: true, opacity: 0.8, metalness: 0.45, roughness: 0.16 });
const energyCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(501, 0.3, -4), new THREE.Vector3(506, 1.1, -9), new THREE.Vector3(514, 0.35, -11), new THREE.Vector3(520, 0.9, -19), new THREE.Vector3(516, 0.3, -29)]);
addMesh(new THREE.TubeGeometry(energyCurve, 48, 0.11, 8, false), riftEnergyMaterial, 0, 0, 0, scene);
const riftPortal = new THREE.Group();
riftPortal.position.set(516, 0, 14);
scene.add(riftPortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), new THREE.MeshStandardMaterial({ color: ring === 1 ? '#d8b6f2' : '#89d7ef', emissive: '#6748ba', emissiveIntensity: 1.2, metalness: 0.62 }), 0, 2.2 + ring * 0.16, 0, riftPortal);
  portalRing.rotation.y = ring * 0.38;
}
const timeObserver = makeCharacter('#544c76', '#d0c9e2', 'elder', 8);
timeObserver.position.set(516, 0, -3);
scene.add(timeObserver);
addMesh(new THREE.TorusGeometry(0.32, 0.07, 8, 18), material('#8bd9e8'), 0, 2.58, 0, timeObserver).rotation.x = Math.PI / 2;
zelevan.position.set(508, 0, -9);
zelevan.rotation.y = Math.PI / 2;
const riftAnchorDefinitions = [
  { id: 'past', x: 500, z: -17, bit: 1, color: '#79c5f2', label: '過去の錨' },
  { id: 'present', x: 514, z: -13, bit: 2, color: '#d58de8', label: '現在の錨' },
  { id: 'future', x: 526, z: -24, bit: 4, color: '#f0cb82', label: '未来の錨' }
] as const;
const riftAnchors = riftAnchorDefinitions.map((definition, index) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.78, 0.95, 0.48, 8), riftStone, 0, 0.24, 0, group);
  addMesh(new THREE.OctahedronGeometry(0.72, 1), riftRingMaterial, 0, 1.55, 0, group);
  const crystal = addMesh(new THREE.TetrahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.5, metalness: 0.42, roughness: 0.18 }), 0, 2.55, 0, group);
  crystal.rotation.set(index * 0.35, index * 0.7, 0.2);
  return { ...definition, group, crystal };
});
const timeCorePosition = new THREE.Vector3(516, 0, -31);
const timeCore = new THREE.Group();
timeCore.position.copy(timeCorePosition);
scene.add(timeCore);
addMesh(new THREE.TorusGeometry(2.0, 0.12, 10, 32), riftRingMaterial, 0, 0.4, 0, timeCore).rotation.x = Math.PI / 2;
const timeCoreMaterial = new THREE.MeshStandardMaterial({ color: '#e1d1ff', emissive: '#9875ef', emissiveIntensity: 0.55, metalness: 0.48, roughness: 0.12 });
addMesh(new THREE.IcosahedronGeometry(1.25, 1), timeCoreMaterial, 0, 1.85, 0, timeCore);
const riftWarden = new THREE.Group();
riftWarden.position.set(516, 0, -26);
scene.add(riftWarden);
const wardenCoreMaterial = new THREE.MeshStandardMaterial({ color: '#e4d4ff', emissive: '#9c72f4', emissiveIntensity: 1.65, metalness: 0.45, roughness: 0.14 });
const wardenCore = addMesh(new THREE.IcosahedronGeometry(1.05, 1), wardenCoreMaterial, 0, 2.2, 0, riftWarden);
for (let shard = 0; shard < 6; shard += 1) {
  const angle = shard * Math.PI / 3;
  const crystal = addMesh(new THREE.OctahedronGeometry(0.48 + (shard % 2) * 0.12, 1), riftRingMaterial, Math.cos(angle) * 1.65, 2.0 + Math.sin(angle * 2) * 0.65, Math.sin(angle) * 1.65, riftWarden);
  crystal.rotation.set(angle, angle * 0.6, -angle);
}
riftWarden.visible = false;
const timeRiftLights = [new THREE.PointLight(0x8868e8, 4.8, 28), new THREE.PointLight(0x5bbde1, 4.2, 22)];
timeRiftLights[0].position.set(516, 6, -8);
timeRiftLights[1].position.set(516, 4, -30);
timeRiftLights.forEach((light) => scene.add(light));
const timeObserverPosition = new THREE.Vector3(516, 0, -3);
const zelevanRiftPosition = new THREE.Vector3(508, 0, -9);
const riftPortalPosition = new THREE.Vector3(516, 0, 14);
const riftWardenPosition = new THREE.Vector3(516, 0, -26);

// Chapter 7: a luminous orbital metropolis built around a distributed memory network.
const ultraFutureWorld = new THREE.Group();
ultraFutureWorld.position.set(600, 0, 0);
scene.add(ultraFutureWorld);
addBox(16, -0.34, -7, 38, 0.68, 54, '#253b50', ultraFutureWorld);
addBox(16, -0.08, 3, 8, 0.12, 32, '#4d7188', ultraFutureWorld);
const futureMetal = material('#718b9d', 0.35, 0.7);
const neonCyan = new THREE.MeshStandardMaterial({ color: '#8cf4ed', emissive: '#35c5d0', emissiveIntensity: 1.35, metalness: 0.4, roughness: 0.18 });
const neonViolet = new THREE.MeshStandardMaterial({ color: '#c5a5ff', emissive: '#8555d9', emissiveIntensity: 1.1, metalness: 0.38, roughness: 0.18 });
for (const tower of [{x:2,z:-5,h:11},{x:30,z:-5,h:14},{x:3,z:-29,h:13},{x:30,z:-30,h:10},{x:18,z:-8,h:8}]) {
  const building = new THREE.Group();
  building.position.set(tower.x, 0, tower.z);
  ultraFutureWorld.add(building);
  addBox(0, tower.h / 2, 0, 5.2, tower.h, 5.6, '#526c82', building);
  for (let floor = 1; floor < Math.floor(tower.h / 2); floor += 1) {
    addBox(0, floor * 2, 2.84, 4.2, 0.1, 0.08, '#70d5df', building);
    addBox(0, floor * 2, -2.84, 4.2, 0.1, 0.08, '#70d5df', building);
  }
  addBox(0, tower.h + 0.25, 0, 5.7, 0.45, 6.1, '#8c9fb0', building);
  addMesh(new THREE.SphereGeometry(0.42, 10, 8), neonCyan, 0, tower.h + 0.9, 0, building);
  collisionCircles.push({ x: 600 + tower.x, z: tower.z, radius: 2.8 });
}
const skybridge = new THREE.Group();
skybridge.position.set(616, 0, -12);
scene.add(skybridge);
addBox(0, 3.6, 0, 18, 0.42, 3.4, '#8099a8', skybridge);
for (const side of [-1,1]) {
  addBox(0, 4.3, side * 1.55, 18, 0.08, 0.08, '#72d9e6', skybridge);
  for (let post = -8; post <= 8; post += 4) addBox(post, 3.95, side * 1.55, 0.12, 0.72, 0.12, '#7e9eaa', skybridge);
}
const maglev = new THREE.Group();
maglev.position.set(616, 0.7, -2);
scene.add(maglev);
for (const rail of [-1.3, 1.3]) {
  const beam = addMesh(new THREE.CylinderGeometry(0.12, 0.12, 28, 8), neonViolet, rail, 0, 0, maglev);
  beam.rotation.z = Math.PI / 2;
}
const futureGarden = new THREE.Group();
futureGarden.position.set(602, 0, -21);
scene.add(futureGarden);
addMesh(new THREE.CylinderGeometry(2.2, 2.5, 0.55, 10), futureMetal, 0, 0.28, 0, futureGarden);
for (let plant = 0; plant < 7; plant += 1) {
  const angle = plant * Math.PI * 2 / 7;
  addMesh(new THREE.ConeGeometry(0.18, 1.1 + (plant % 3) * 0.25, 5), plant % 2 ? neonCyan : neonViolet, Math.cos(angle) * 1.35, 0.8, Math.sin(angle) * 1.35, futureGarden);
}
const futurePortal = new THREE.Group();
futurePortal.position.set(616, 0, 14);
scene.add(futurePortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), ring === 1 ? neonViolet : neonCyan, 0, 2.2 + ring * 0.16, 0, futurePortal);
  portalRing.rotation.y = ring * 0.38;
}
const ora = new THREE.Group();
ora.position.set(616, 0, -3);
scene.add(ora);
const oraBody = addMesh(new THREE.SphereGeometry(0.65, 16, 12), new THREE.MeshStandardMaterial({ color: '#b7fbff', emissive: '#53d9e5', emissiveIntensity: 1.6, transparent: true, opacity: 0.82, metalness: 0.35, roughness: 0.15 }), 0, 1.4, 0, ora);
oraBody.scale.set(0.72, 1.6, 0.55);
addMesh(new THREE.SphereGeometry(0.38, 14, 12), neonCyan, 0, 2.62, 0, ora);
for (let ring = 0; ring < 2; ring += 1) {
  const halo = addMesh(new THREE.TorusGeometry(0.9 + ring * 0.32, 0.045, 8, 24), neonViolet, 0, 1.5 + ring * 0.6, 0, ora);
  halo.rotation.x = Math.PI / 2 + ring * 0.35;
}
const futureShardDefinitions = [
  { id: 'north', x: 600, z: -16, bit: 1, color: '#7fe4f0', label: '北区の記憶片' },
  { id: 'central', x: 616, z: -20, bit: 2, color: '#c2a0ff', label: '中央区の記憶片' },
  { id: 'east', x: 628, z: -25, bit: 4, color: '#f0d18a', label: '東区の記憶片' }
] as const;
const futureDataShards = futureShardDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.76, 0.9, 0.42, 8), futureMetal, 0, 0.21, 0, group);
  const crystal = addMesh(new THREE.OctahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.55, metalness: 0.48, roughness: 0.16 }), 0, 1.55, 0, group);
  return { ...definition, group, crystal };
});
const futureCorePosition = new THREE.Vector3(616, 0, -31);
const futureCore = new THREE.Group();
futureCore.position.copy(futureCorePosition);
scene.add(futureCore);
addMesh(new THREE.CylinderGeometry(2.1, 2.5, 0.7, 10), futureMetal, 0, 0.35, 0, futureCore);
const futureCoreMaterial = new THREE.MeshStandardMaterial({ color: '#c7fbff', emissive: '#49d1df', emissiveIntensity: 0.55, metalness: 0.52, roughness: 0.14 });
addMesh(new THREE.DodecahedronGeometry(1.25, 1), futureCoreMaterial, 0, 1.9, 0, futureCore);
const orbitalSentinel = new THREE.Group();
orbitalSentinel.position.set(616, 0, -26);
scene.add(orbitalSentinel);
const sentinelShell = material('#536b80', 0.25, 0.72);
const sentinelCoreMaterial = new THREE.MeshStandardMaterial({ color: '#e5fbff', emissive: '#55dce8', emissiveIntensity: 1.8, metalness: 0.55, roughness: 0.14 });
const sentinelCore = addMesh(new THREE.SphereGeometry(0.92, 16, 12), sentinelCoreMaterial, 0, 2.3, 0, orbitalSentinel);
for (let arm = 0; arm < 4; arm += 1) {
  const angle = arm * Math.PI / 2;
  const panel = addMesh(new THREE.BoxGeometry(1.25, 0.22, 0.72), sentinelShell, Math.cos(angle) * 1.65, 2.2 + (arm % 2) * 0.55, Math.sin(angle) * 1.65, orbitalSentinel);
  panel.rotation.y = angle;
  addMesh(new THREE.OctahedronGeometry(0.3, 1), neonViolet, Math.cos(angle) * 2.3, 2.2 + (arm % 2) * 0.55, Math.sin(angle) * 2.3, orbitalSentinel);
}
orbitalSentinel.visible = false;
const futureLights = [new THREE.PointLight(0x4bc9e2, 5.2, 28), new THREE.PointLight(0x9770e5, 4.4, 24)];
futureLights[0].position.set(616, 5, -9);
futureLights[1].position.set(616, 4, -30);
futureLights.forEach((light) => scene.add(light));
const oraPosition = new THREE.Vector3(616, 0, -3);
const futurePortalPosition = new THREE.Vector3(616, 0, 14);
const orbitalSentinelPosition = new THREE.Vector3(616, 0, -26);

// Chapter 8: the Queen's original era, a ceremonial palace garden and observatory.
const queenEraWorld = new THREE.Group();
queenEraWorld.position.set(700, 0, 0);
scene.add(queenEraWorld);
addBox(16, -0.36, -7, 38, 0.72, 54, '#b9b09f', queenEraWorld);
addBox(16, -0.08, 3, 12, 0.12, 32, '#d9d0bc', queenEraWorld);
const palaceMarble = material('#d7d0bd', 0.38, 0.22);
const palaceGold = material('#b89a5f', 0.3, 0.62);
const palaceRose = material('#8f6571', 0.55, 0.24);
const reflectingWater = new THREE.MeshStandardMaterial({ color: '#8fb6bd', roughness: 0.12, metalness: 0.16, transparent: true, opacity: 0.86, emissive: '#406d79', emissiveIntensity: 0.16 });
const palace = new THREE.Group();
palace.position.set(716, 0, -27);
scene.add(palace);
addBox(0, 0.45, 0, 15, 0.9, 10, '#c9c0ad', palace);
addBox(0, 3.1, -1, 12, 5.2, 7.5, '#d5cdbb', palace);
addBox(0, 5.8, -1, 13, 0.5, 8.5, '#a58c66', palace);
for (const side of [-1,1]) {
  for (const front of [-1,1]) {
    addMesh(new THREE.CylinderGeometry(0.24, 0.32, 4.8, 10), palaceGold, side * 5.1, 2.8, front * 2.8, palace);
    addMesh(new THREE.ConeGeometry(0.52, 1.0, 8), palaceGold, side * 5.1, 5.65, front * 2.8, palace);
  }
}
const roseGarden = new THREE.Group();
roseGarden.position.set(704, 0, -15);
scene.add(roseGarden);
addMesh(new THREE.CylinderGeometry(4.4, 4.8, 0.42, 12), palaceMarble, 0, 0.21, 0, roseGarden);
for (let rose = 0; rose < 10; rose += 1) {
  const angle = rose * Math.PI * 2 / 10;
  const stem = addMesh(new THREE.CylinderGeometry(0.035, 0.05, 0.85, 6), material('#5b8660'), Math.cos(angle) * 3.0, 0.75, Math.sin(angle) * 3.0, roseGarden);
  stem.rotation.z = Math.cos(angle) * 0.16;
  addMesh(new THREE.SphereGeometry(0.22, 8, 8), palaceRose, Math.cos(angle) * 3.0, 1.25, Math.sin(angle) * 3.0, roseGarden);
}
addMesh(new THREE.BoxGeometry(8, 0.18, 4.2), reflectingWater, 704, 0.03, -25, scene);
const observatoryDais = new THREE.Group();
observatoryDais.position.set(728, 0, -18);
scene.add(observatoryDais);
addMesh(new THREE.CylinderGeometry(4.0, 4.6, 0.62, 10), palaceMarble, 0, 0.31, 0, observatoryDais);
addMesh(new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8fa5ad', metalness: 0.25, roughness: 0.18, transparent: true, opacity: 0.78, emissive: '#516d7b', emissiveIntensity: 0.18 }), 0, 0.72, 0, observatoryDais).scale.y = 0.9;
const queenPortal = new THREE.Group();
queenPortal.position.set(716, 0, 14);
scene.add(queenPortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), ring === 1 ? palaceGold : material('#d6c3a0'), 0, 2.2 + ring * 0.16, 0, queenPortal);
  portalRing.rotation.y = ring * 0.38;
}
const royalArchivist = makeCharacter('#8b7c67', '#c2b8a6', 'elder', 10);
royalArchivist.position.set(716, 0, -3);
scene.add(royalArchivist);
const queenEcho = new THREE.Group();
queenEcho.position.set(708, 0, -9);
scene.add(queenEcho);
const queenEchoMaterial = new THREE.MeshStandardMaterial({ color: '#f1e6d1', emissive: '#b99a70', emissiveIntensity: 0.6, transparent: true, opacity: 0.72, metalness: 0.25, roughness: 0.18 });
addMesh(new THREE.CapsuleGeometry(0.5, 1.3, 6, 10), queenEchoMaterial, 0, 1.1, 0, queenEcho);
addMesh(new THREE.SphereGeometry(0.42, 14, 12), queenEchoMaterial, 0, 2.25, 0, queenEcho);
addMesh(new THREE.TorusGeometry(0.48, 0.08, 8, 24), palaceGold, 0, 2.62, 0, queenEcho).rotation.x = Math.PI / 2;
for (const side of [-1,1]) addMesh(new THREE.ConeGeometry(0.13, 0.8, 6), palaceGold, side * 0.3, 3.0, 0, queenEcho).rotation.z = side * -0.24;
const queenSealDefinitions = [
  { id: 'promise', x: 700, z: -17, bit: 1, color: '#e6b9a0', label: '誓約の封印' },
  { id: 'sacrifice', x: 714, z: -14, bit: 2, color: '#b7c8e8', label: '犠牲の封印' },
  { id: 'hope', x: 728, z: -24, bit: 4, color: '#e8d18a', label: '希望の封印' }
] as const;
const queenSeals = queenSealDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.82, 0.98, 0.48, 8), palaceMarble, 0, 0.24, 0, group);
  addMesh(new THREE.BoxGeometry(0.82, 1.35, 0.42), palaceGold, 0, 1.05, 0, group);
  const crystal = addMesh(new THREE.OctahedronGeometry(0.52, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.18 }), 0, 2.0, 0, group);
  return { ...definition, group, crystal };
});
const queenMemoryPosition = new THREE.Vector3(716, 0, -31);
const queenMemory = new THREE.Group();
queenMemory.position.copy(queenMemoryPosition);
scene.add(queenMemory);
addMesh(new THREE.CylinderGeometry(2.1, 2.4, 0.7, 10), palaceMarble, 0, 0.35, 0, queenMemory);
const queenMemoryMaterial = new THREE.MeshStandardMaterial({ color: '#f4e6cb', emissive: '#c6a36a', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.16 });
addMesh(new THREE.DodecahedronGeometry(1.15, 1), queenMemoryMaterial, 0, 1.9, 0, queenMemory);
const oathGuardian = new THREE.Group();
oathGuardian.position.set(716, 0, -26);
scene.add(oathGuardian);
const oathArmor = material('#9d8a68', 0.3, 0.68);
const oathBody = addMesh(new THREE.BoxGeometry(1.6, 2.0, 0.95), oathArmor, 0, 1.8, 0, oathGuardian);
addMesh(new THREE.SphereGeometry(0.48, 12, 10), palaceGold, 0, 3.05, 0, oathGuardian);
addMesh(new THREE.OctahedronGeometry(0.48, 1), queenMemoryMaterial, 0, 2.0, 0.56, oathGuardian);
for (const side of [-1,1]) {
  addMesh(new THREE.CylinderGeometry(0.22, 0.32, 1.0, 8), oathArmor, side * 1.12, 1.65, 0, oathGuardian).rotation.z = side * -0.12;
  addMesh(new THREE.BoxGeometry(0.7, 0.42, 0.75), palaceGold, side * 1.1, 0.95, 0.05, oathGuardian);
  addMesh(new THREE.CylinderGeometry(0.28, 0.35, 0.9, 8), oathArmor, side * 0.5, 0.48, 0, oathGuardian);
}
oathGuardian.visible = false;
const queenEraLights = [new THREE.PointLight(0xe5c58a, 4.5, 25), new THREE.PointLight(0x9bbbd6, 3.8, 22)];
queenEraLights[0].position.set(716, 5, -8);
queenEraLights[1].position.set(716, 4, -30);
queenEraLights.forEach((light) => scene.add(light));
const royalArchivistPosition = new THREE.Vector3(716, 0, -3);
const queenEchoPosition = new THREE.Vector3(708, 0, -9);
const queenPortalPosition = new THREE.Vector3(716, 0, 14);
const oathGuardianPosition = new THREE.Vector3(716, 0, -26);

// Chapter 9: the Convergence Realm overlays fragments of every visited era.
const convergenceWorld = new THREE.Group();
convergenceWorld.position.set(800, 0, 0);
scene.add(convergenceWorld);
addBox(16, -0.36, -7, 38, 0.72, 54, '#555565', convergenceWorld);
addBox(8, -0.08, 2, 13, 0.12, 22, '#8e887e', convergenceWorld);
addBox(24, -0.05, -17, 10, 0.1, 20, '#5e6c75', convergenceWorld);
const convergenceStone = material('#6c667d', 0.62, 0.32);
const convergenceMetal = material('#66777d', 0.46, 0.58);
const convergenceGold = material('#b79b70', 0.35, 0.55);
// Village fragment: familiar stone walls and a broken watchtower.
addBox(2, 1.5, -3, 6, 3, 0.6, '#8a8375', convergenceWorld);
addBox(2, 3.4, -3, 6.6, 0.28, 0.8, '#625d55', convergenceWorld);
// Primitive fragment: enormous roots and a weathered standing stone.
for (let root = 0; root < 5; root += 1) {
  const branch = addMesh(new THREE.CylinderGeometry(0.16, 0.38, 6.2, 7), material('#675e49'), 6 + root * 0.65, 0.7, -24, convergenceWorld);
  branch.rotation.z = -0.42 + root * 0.16;
}
addMesh(new THREE.DodecahedronGeometry(1.5, 0), material('#8a806a'), 8, 1.0, -29, convergenceWorld);
// Canal fragment: an old stone arch crossing the fractured path.
for (const side of [-1,1]) addMesh(new THREE.CylinderGeometry(0.32, 0.42, 4.8, 8), convergenceStone, 24 + side * 3.5, 2.4, -5, convergenceWorld);
addBox(24, 5.0, -5, 8, 0.6, 1.1, '#a89d88', convergenceWorld);
// Ruined future fragment: an exposed power conduit and a rusted shell.
addBox(28, 1.7, -28, 4.8, 3.4, 5.0, '#6a625d', convergenceWorld);
addMesh(new THREE.CylinderGeometry(0.18, 0.18, 6.5, 8), convergenceMetal, 28, 2.0, -24, convergenceWorld).rotation.x = Math.PI / 2;
// Orbital fragment: a small luminous tower and a suspended transit ring.
addBox(15, 4.2, -4, 2.6, 8.4, 2.6, '#5d7e8d', convergenceWorld);
addMesh(new THREE.TorusGeometry(2.0, 0.08, 8, 32), new THREE.MeshStandardMaterial({ color: '#8de7ee', emissive: '#3db9cb', emissiveIntensity: 1.3, metalness: 0.5 }), 15, 7.0, -4, convergenceWorld).rotation.x = Math.PI / 2;
const convergencePortal = new THREE.Group();
convergencePortal.position.set(816, 0, 14);
scene.add(convergencePortal);
for (let ring = 0; ring < 3; ring += 1) {
  const portalRing = addMesh(new THREE.TorusGeometry(1.25 + ring * 0.42, 0.075, 10, 40), ring === 1 ? convergenceGold : material('#a7a0cb'), 0, 2.2 + ring * 0.16, 0, convergencePortal);
  portalRing.rotation.y = ring * 0.38;
}
const celiaEcho = new THREE.Group();
celiaEcho.position.set(808, 0, -9);
scene.add(celiaEcho);
const celiaEchoMaterial = new THREE.MeshStandardMaterial({ color: '#d5d8f2', emissive: '#8b9fe0', emissiveIntensity: 0.75, transparent: true, opacity: 0.68, metalness: 0.22, roughness: 0.2 });
addMesh(new THREE.CapsuleGeometry(0.46, 1.2, 6, 10), celiaEchoMaterial, 0, 1.05, 0, celiaEcho);
addMesh(new THREE.SphereGeometry(0.4, 14, 12), celiaEchoMaterial, 0, 2.12, 0, celiaEcho);
addMesh(new THREE.TorusGeometry(0.48, 0.075, 8, 24), convergenceGold, 0, 2.5, 0, celiaEcho).rotation.x = Math.PI / 2;
const convergenceFragmentDefinitions = [
  { id: 'village', x: 800, z: -17, bit: 1, color: '#e1bd85', label: '故郷の断片' },
  { id: 'future', x: 814, z: -14, bit: 2, color: '#8bdce8', label: '未来の断片' },
  { id: 'queen', x: 828, z: -25, bit: 4, color: '#d7a9e8', label: '王妃の断片' }
] as const;
const convergenceFragments = convergenceFragmentDefinitions.map((definition) => {
  const group = new THREE.Group();
  group.position.set(definition.x, 0, definition.z);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.82, 0.96, 0.46, 8), convergenceStone, 0, 0.23, 0, group);
  const crystal = addMesh(new THREE.TetrahedronGeometry(0.66, 1), new THREE.MeshStandardMaterial({ color: definition.color, emissive: definition.color, emissiveIntensity: 0.55, metalness: 0.42, roughness: 0.16 }), 0, 1.8, 0, group);
  return { ...definition, group, crystal };
});
const convergenceCorePosition = new THREE.Vector3(816, 0, -31);
const convergenceCore = new THREE.Group();
convergenceCore.position.copy(convergenceCorePosition);
scene.add(convergenceCore);
addMesh(new THREE.CylinderGeometry(2.15, 2.5, 0.7, 10), convergenceStone, 0, 0.35, 0, convergenceCore);
const convergenceCoreMaterial = new THREE.MeshStandardMaterial({ color: '#f0e4ff', emissive: '#a88be6', emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.13 });
addMesh(new THREE.IcosahedronGeometry(1.28, 1), convergenceCoreMaterial, 0, 1.95, 0, convergenceCore);
const conductorHerald = new THREE.Group();
conductorHerald.position.set(816, 0, -26);
scene.add(conductorHerald);
const heraldCoreMaterial = new THREE.MeshStandardMaterial({ color: '#f0e9ff', emissive: '#c36edc', emissiveIntensity: 1.7, metalness: 0.5, roughness: 0.14 });
const heraldCore = addMesh(new THREE.IcosahedronGeometry(1.05, 1), heraldCoreMaterial, 0, 2.25, 0, conductorHerald);
const heraldShards: THREE.Mesh[] = [];
for (let shard = 0; shard < 7; shard += 1) {
  const angle = shard * Math.PI * 2 / 7;
  const piece = addMesh(new THREE.OctahedronGeometry(0.38 + (shard % 3) * 0.08, 1), convergenceGold, Math.cos(angle) * 1.75, 2.0 + Math.sin(angle * 2) * 0.72, Math.sin(angle) * 1.75, conductorHerald);
  piece.rotation.set(angle * 0.6, angle, -angle * 0.3);
  heraldShards.push(piece);
}
conductorHerald.visible = false;
const convergenceLights = [new THREE.PointLight(0x9a83df, 4.8, 28), new THREE.PointLight(0x6fcbd7, 4.1, 22)];
convergenceLights[0].position.set(816, 5, -8);
convergenceLights[1].position.set(816, 4, -30);
convergenceLights.forEach((light) => scene.add(light));
const celiaEchoPosition = new THREE.Vector3(808, 0, -9);
const convergencePortalPosition = new THREE.Vector3(816, 0, 14);
const conductorHeraldPosition = new THREE.Vector3(816, 0, -26);
function setMapTheme(mapId: MapId) {
  const fog = scene.fog as THREE.FogExp2;
  convergenceWorld.visible = mapId === 'convergence';
  queenEraWorld.visible = mapId === 'queen-era';
  ultraFutureWorld.visible = mapId === 'ultra-future';
  timeRiftWorld.visible = mapId === 'time-rift';
  collapsedWorld.visible = mapId === 'collapsed';
  primitiveWorld.visible = mapId === 'primitive';
  royalRuinsWorld.visible = mapId === 'royal-ruins';
  civilizationWorld.visible = mapId === 'civilization';
  if (mapId === 'royal-ruins') {
    scene.background = new THREE.Color('#101927');
    fog.color.set('#101927');
    fog.density = 0.024;
  } else if (mapId === 'primitive') {
    scene.background = new THREE.Color('#83b99a');
    fog.color.set('#83b99a');
    fog.density = 0.009;
  } else if (mapId === 'civilization') {
    scene.background = new THREE.Color('#8bbdc1');
    fog.color.set('#8bbdc1');
    fog.density = 0.012;
  } else if (mapId === 'collapsed') {
    scene.background = new THREE.Color('#77716a');
    fog.color.set('#77716a');
    fog.density = 0.018;
  } else if (mapId === 'time-rift') {
    scene.background = new THREE.Color('#201c3d');
    fog.color.set('#201c3d');
    fog.density = 0.022;
  } else if (mapId === 'ultra-future') {
    scene.background = new THREE.Color('#0e2238');
    fog.color.set('#0e2238');
    fog.density = 0.014;
  } else if (mapId === 'queen-era') {
    scene.background = new THREE.Color('#b7a98e');
    fog.color.set('#b7a98e');
    fog.density = 0.012;
  } else if (mapId === 'convergence') {
    scene.background = new THREE.Color('#28283f');
    fog.color.set('#28283f');
    fog.density = 0.018;
  } else {
    scene.background = new THREE.Color('#a9cbd2');
    fog.color.set('#a9cbd2');
    fog.density = 0.011;
  }
}

const held = new Set<Direction>();
let runEnabled = false;
const runButton = $('run-toggle');
function setRunEnabled(enabled: boolean) {
  runEnabled = enabled;
  runButton.classList.toggle('active', enabled);
  runButton.setAttribute('aria-pressed', String(enabled));
  runButton.textContent = enabled ? '走る：ON' : '走る';
}
runButton.addEventListener('click', () => setRunEnabled(!runEnabled));
const keys = new Set<string>();

function isBlocked(x: number, z: number): boolean {
  if (
    state.mapId === 'royal-ruins'
    && ruinDoor.visible
    && Math.abs(x - 106) < 4
    && Math.abs(z + 22) < 0.85
  ) return true;
  const playerRadius = 0.42;
  return collisionCircles.some((obstacle) => {
    const dx = x - obstacle.x;
    const dz = z - obstacle.z;
    const minDistance = obstacle.radius + playerRadius;
    return dx * dx + dz * dz < minDistance * minDistance;
  });
}

function nearestVillager() {
  let nearest: (typeof villagers)[number] | undefined;
  let nearestDistance = 2.8;
  for (const person of villagers) {
    const distance = hero.position.distanceTo(person.group.position);
    if (distance < nearestDistance) {
      nearest = person;
      nearestDistance = distance;
    }
  }
  return nearest;
}
const villagerNames = ['商人', '鍛冶職人', '配達人', '薬師', '大工', 'パン職人', '学者', '衛兵'];
const villagerDialogue = [
  '商人「森の霧が濃くなってから、旅人がめっきり減ったよ。早く元に戻るといいね」',
  '鍛冶職人「剣は振るう者の心を映す。焦らず、足元を見て戦うんだ」',
  '配達人「南の道の先で、青い光が一瞬だけ空に昇るのを見たんだ」',
  '薬師「時の乱れに触れた人は、古い記憶を夢に見ることがあるそうよ」',
  '大工「遺跡の石は妙に冷たい。近づくと、木々まで静かになるんだ」',
  'パン職人「焼きたてを食べていきなよ。旅の前には腹ごしらえが大事さ」',
  '学者「村の古文書には『時環』という言葉がある。まだ解読の途中だよ」',
  '衛兵「森へ向かうなら気をつけて。霧の中では、距離の感覚が狂うからな」'
];
function updateInteractLabel() {
  if (state.mapId === 'convergence') {
    const nearCelia = hero.position.distanceTo(celiaEchoPosition) < 4.2;
    const nearFragment = convergenceFragments.some((fragment) => hero.position.distanceTo(fragment.group.position) < 3.4);
    const nearHerald = hero.position.distanceTo(conductorHeraldPosition) < 4.8;
    const nearCore = hero.position.distanceTo(convergenceCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(convergencePortalPosition) < 4.8;
    $('interact').textContent = (state.chapterStage === 61 || state.chapterStage === 62 || state.chapterStage === 66) && nearCelia ? 'セリアの記憶と話す'
      : state.chapterStage === 63 && nearFragment ? '時代の断片を安定させる'
      : state.chapterStage === 64 && nearHerald ? 'コンダクターの使徒に挑む'
      : state.chapterStage === 65 && nearCore ? '収束の核に触れる'
      : state.chapterStage === 67 && nearPortal ? '時環から王都へ戻る' : '重なる時代を調べる';
    return;
  }
  if (state.mapId === 'queen-era') {
    const nearArchivist = hero.position.distanceTo(royalArchivistPosition) < 3.8;
    const nearQueen = hero.position.distanceTo(queenEchoPosition) < 4.2;
    const nearSeal = queenSeals.some((seal) => hero.position.distanceTo(seal.group.position) < 3.4);
    const nearGuardian = hero.position.distanceTo(oathGuardianPosition) < 4.8;
    const nearMemory = hero.position.distanceTo(queenMemoryPosition) < 4.2;
    const nearPortal = hero.position.distanceTo(queenPortalPosition) < 4.8;
    $('interact').textContent = state.chapterStage === 53 && nearArchivist ? '王宮の記録官と話す'
      : (state.chapterStage === 54 || state.chapterStage === 55) && nearQueen ? '王妃の記憶と話す'
      : state.chapterStage === 56 && nearSeal ? '誓約の封印を起動する'
      : state.chapterStage === 57 && nearGuardian ? '誓約の守護者に挑む'
      : state.chapterStage === 58 && nearMemory ? '王妃の記憶を再生する'
      : state.chapterStage === 59 && nearPortal ? '時環で王都へ戻る' : '王宮を調べる';
    return;
  }
  if (state.mapId === 'ultra-future') {
    const nearOra = hero.position.distanceTo(oraPosition) < 3.8;
    const nearShard = futureDataShards.some((shard) => hero.position.distanceTo(shard.group.position) < 3.4);
    const nearSentinel = hero.position.distanceTo(orbitalSentinelPosition) < 4.8;
    const nearCore = hero.position.distanceTo(futureCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(futurePortalPosition) < 4.8;
    $('interact').textContent = (state.chapterStage === 45 || state.chapterStage === 50) && nearOra ? 'ORAと話す'
      : state.chapterStage === 47 && nearShard ? '記憶片を回収する'
      : state.chapterStage === 48 && nearSentinel ? '軌道センチネルに挑む'
      : state.chapterStage === 49 && nearCore ? 'メモリーコアを復元する'
      : state.chapterStage === 51 && nearPortal ? '時環で王都へ戻る' : '軌道都市を調べる';
    return;
  }
  if (state.mapId === 'time-rift') {
    const nearObserver = hero.position.distanceTo(timeObserverPosition) < 3.8;
    const nearZelevan = hero.position.distanceTo(zelevanRiftPosition) < 4.2;
    const nearAnchor = riftAnchors.some((anchor) => hero.position.distanceTo(anchor.group.position) < 3.4);
    const nearWarden = hero.position.distanceTo(riftWardenPosition) < 4.8;
    const nearCore = hero.position.distanceTo(timeCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(riftPortalPosition) < 4.8;
    $('interact').textContent = state.chapterStage === 37 && nearObserver ? '観測者と話す'
      : state.chapterStage === 38 && nearZelevan ? 'ゼレヴァンと話す'
      : state.chapterStage === 40 && nearAnchor ? '時間の錨を安定させる'
      : state.chapterStage === 41 && nearWarden ? '時空の番人に挑む'
      : state.chapterStage === 42 && nearCore ? '時核に触れる'
      : state.chapterStage === 43 && nearPortal ? '時環で王都へ戻る' : '裂け目を調べる';
    return;
  }
  if (state.mapId === 'collapsed') {
    const nearLeader = hero.position.distanceTo(survivorLeaderPosition) < 3.8;
    const nearGear = hero.position.distanceTo(gearPosition) < 4.2;
    const nearCell = powerCellActors.some((cell) => hero.position.distanceTo(cell.group.position) < 3.4);
    const nearGuardian = hero.position.distanceTo(collapsedGuardianPosition) < 4.8;
    const nearCore = hero.position.distanceTo(generatorCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(collapsedPortalPosition) < 4.8;
    $('interact').textContent = state.chapterStage === 29 && nearLeader ? '生存者の代表と話す'
      : state.chapterStage === 30 && nearGear ? 'ギアと話す'
      : state.chapterStage === 32 && nearCell ? '電池セルを起動する'
      : state.chapterStage === 33 && nearGuardian ? '暴走制御兵器に挑む'
      : state.chapterStage === 34 && nearCore ? '中央発電機を再起動する'
      : state.chapterStage === 35 && nearPortal ? '時環で王都へ戻る' : '廃墟を調べる';
    return;
  }
  if (state.mapId === 'civilization') {
    const nearArchivist = hero.position.distanceTo(cityArchivistPosition) < 3.8;
    const nearRize = hero.position.distanceTo(rizeCityPosition) < 4.2;
    const nearRelay = archiveRelays.some((relay) => hero.position.distanceTo(relay.group.position) < 3.4);
    const nearGuardian = hero.position.distanceTo(archiveGuardianPosition) < 4.8;
    const nearCore = hero.position.distanceTo(archiveCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(cityPortalPosition) < 4.8;
    $('interact').textContent = state.chapterStage === 21 && nearArchivist ? '記録技師と話す'
      : state.chapterStage === 22 && nearRize ? 'リゼと話す'
      : state.chapterStage === 24 && nearRelay ? '記録端末を起動する'
      : state.chapterStage === 25 && nearGuardian ? '守護機に挑む'
      : state.chapterStage === 26 && nearCore ? 'アーカイブを復元する'
      : state.chapterStage === 27 && nearPortal ? '時環で王都へ戻る' : '水路都市を調べる';
    return;
  }
  if (state.mapId === 'primitive') {
    const nearElder = hero.position.distanceTo(tribalElderPosition) < 3.8;
    const nearAsha = hero.position.distanceTo(ashaPosition) < 4.2;
    const nearRune = waterRunestones.some((rune) => hero.position.distanceTo(rune.group.position) < 3.4);
    const nearGuardian = hero.position.distanceTo(springGuardianPosition) < 4.8;
    const nearSpring = hero.position.distanceTo(springCorePosition) < 4.2;
    const nearPortal = hero.position.distanceTo(primitivePortalPosition) < 4.8;
    $('interact').textContent = state.chapterStage === 14 && nearElder ? '部族の長と話す'
      : state.chapterStage === 15 && nearAsha ? 'アシャと話す'
      : state.chapterStage === 16 && nearRune ? '水のルーンを起動する'
      : state.chapterStage === 17 && nearGuardian ? '泉の守護獣に挑む'
      : state.chapterStage === 18 && nearSpring ? '水源の核を起動する'
      : state.chapterStage === 19 && nearPortal ? '時環で騎士の世界へ戻る' : '周囲を調べる';
    return;
  }
  if (state.mapId === 'royal-ruins') {
    const nearAltar = hero.position.distanceTo(ruinsAltarPosition) < 3.8;
    const nearSeal = ruinSealActors.some((seal) => hero.position.distanceTo(seal.group.position) < 3.2);
    const nearGuardian = hero.position.distanceTo(ruinGuardianPosition) < 4.5;
    const nearRecording = hero.position.distanceTo(recordingCrystalPosition) < 3.8;
    const nearExit = hero.position.distanceTo(ruinExitPosition) < 3.8;
    const label = state.chapterStage === 9 && nearAltar ? '中央祭壇を調べる'
      : state.chapterStage === 10 && nearSeal ? '封印を起動する'
      : state.chapterStage === 11 && nearGuardian ? '守護者に挑む'
      : state.chapterStage === 12 && nearRecording ? '王妃の記録を再生する'
      : state.chapterStage === 13 && nearExit ? '時環で王都へ戻る' : '遺跡を調べる';
    $('interact').textContent = label;
    return;
  }
  const nearElder = state.chapterStage === 0 && hero.position.distanceTo(elder.position) < 3.8;
  const nearRize = state.chapterStage === 3 && hero.position.distanceTo(rize.position) < 4.2;
  const nearKing = state.chapterStage === 4 && hero.position.distanceTo(king.position) < 4.5;
  const nearGran = state.chapterStage === 5 && hero.position.distanceTo(gran.position) < 4.5;
  const nearPortalReturn = state.chapterStage === 14 && hero.position.distanceTo(portalPosition) < 5;
  const nearCivilizationPortal = state.chapterStage === 20 && hero.position.distanceTo(portalPosition) < 5;
  const nearCollapsedPortal = state.chapterStage === 28 && hero.position.distanceTo(portalPosition) < 5;
  const nearRiftPortal = state.chapterStage === 36 && hero.position.distanceTo(portalPosition) < 5;
  const nearFuturePortal = state.chapterStage === 44 && hero.position.distanceTo(portalPosition) < 5;
  const nearQueenPortal = state.chapterStage === 52 && hero.position.distanceTo(portalPosition) < 5;
  const nearConvergencePortal = state.chapterStage === 60 && hero.position.distanceTo(portalPosition) < 5;
  const villager = nearestVillager();
  const villagerIndex = villager ? villagers.indexOf(villager) : -1;
  const label = nearElder ? '村長と話す' : nearRize ? 'リゼと話す' : nearKing ? '王に謁見する' : nearGran ? 'グランと話す' : nearPortalReturn ? '原始の世界へ進む' : nearCivilizationPortal ? '文明の世界へ進む' : nearCollapsedPortal ? '崩壊した未来へ進む' : nearRiftPortal ? '時空の裂け目へ進む' : nearFuturePortal ? '超未来へ進む' : nearQueenPortal ? '王妃の時代へ進む' : nearConvergencePortal ? '時代の収束点へ進む' : villager ? `${villagerNames[villagerIndex]}と話す` : '調べる';
  $('interact').textContent = label;
}
apterStage === 28 && hero.position.distanceTo(portalPosition) < 5;
  const nearRiftPortal = state.chapterStage === 36 && hero.position.distanceTo(portalPosition) < 5;
  const nearFuturePortal = state.chapterStage === 44 && hero.position.distanceTo(portalPosition) < 5;
  const nearQueenPortal = state.chapterStage === 52 && hero.position.distanceTo(portalPosition) < 5;
  const nearConvergencePortal = state.chapterStage === 60 && hero.position.distanceTo(portalPosition) < 5;
  const villager = nearestVillager();
  const villagerIndex = villager ? villagers.indexOf(villager) : -1;
  const label = nearElder ? '村長と話す' : nearRize ? 'リゼと話す' : nearKing ? '王に謁見する' : nearGran ? 'グランと話す' : nearPortalReturn ? '原始の世界へ進む' : nearCivilizationPortal ? '文明の世界へ進む' : nearCollapsedPortal ? '崩壊した未来へ進む' : nearRiftPortal ? '時空の裂け目へ進む' : nearFuturePortal ? '超未来へ進む' : nearQueenPortal ? '王妃の時代へ進む' : nearConvergencePortal ? '時代の収束点へ進む' : villager ? `${villagerNames[villagerIndex]}と話す` : '調べる';
  $('interact').textContent = label;
}
function updateHud() {
  $('hp').textContent = String(state.hp);
  $('mp').textContent = String(state.mp);
  $('memory').textContent = String(state.memory);
  $('chapter-label').textContent = state.chapterStage >= 53 ? 'CHAPTER 08 — 王妃の時代' : state.chapterStage >= 45 ? 'CHAPTER 07 — 超未来' : state.chapterStage >= 37 ? 'CHAPTER 06 — 時空の裂け目' : state.chapterStage >= 29 ? 'CHAPTER 05 — 崩壊した未来' : state.chapterStage >= 21 ? 'CHAPTER 04 — 失われた文明' : state.chapterStage >= 14 ? 'CHAPTER 03 — 原始の世界' : state.chapterStage >= 9 ? 'CHAPTER 02 — 王妃の地下遺跡' : 'CHAPTER 01 — 時の目覚め';
  $('era').textContent = state.mapId === 'royal-ruins' ? '騎士の世界・王城地下' : state.mapId === 'primitive' ? '原始の世界・水源の谷' : state.mapId === 'civilization' ? '文明の世界・水路都市' : state.mapId === 'collapsed' ? '崩壊した未来・廃墟区画' : state.mapId === 'time-rift' ? '時空の裂け目・狭間' : state.mapId === 'ultra-future' ? '超未来・軌道都市' : state.mapId === 'queen-era' ? '王妃の時代・王宮庭園' : '騎士の世界';
  const objectives = [
    '村長に近づいて「話す」',
    '森の青白い結晶に近づいて「調べる」',
    '遺跡の紫色の結晶に近づいて「調べる」',
    '南の道にいるリゼに近づいて「話す」',
    '東の王城前にいる王に近づいて「謁見する」',
    '王都の鍛冶場にいるグランに近づいて「話す」',
    '時環の前で3人の力を試そう',
    '時環を調べて次の時代へ',
    '第1章クリア。時環から王妃の地下遺跡へ進もう',
    '王妃の地下遺跡の中央祭壇を調べる',
    '中央祭壇で封印の順序を確認する',
    '月 → 太陽 → 星の順に3つの封印を起動する',
    '王妃の封印守護者を倒す',
    '王妃の記録結晶を再生する',
    '第2章クリア。時環から原始の世界へ進もう'
  ];
  const primitiveObjectives: Record<number, string> = {
    14: '部族の長に会い、水源の異変を聞く',
    15: '狩人アシャに協力を頼む',
    16: '谷に散らばる3つの水のルーンを起動する',
    17: '枯れ泉の守護獣を倒す',
    18: '水源の核を起動して泉を取り戻す',
    19: '入口の時環から騎士の世界へ戻る',
    20: '第3章クリア。時環から文明の世界へ進もう'
  };
  const civilizationObjectives: Record<number, string> = {
    21: '街の記録技師と話す',
    22: '旧市街の工房でリゼと再会する',
    23: '三つのアーカイブ端末を起動する',
    24: '水路都市に散らばる3つの記録端末を調べる',
    25: '古代記録の守護機を倒す',
    26: '中央アーカイブの核を復元する',
    27: '時環から騎士の世界へ戻る',
    28: '第4章クリア。崩壊した未来へ進もう'
  };
  const collapsedObjectives: Record<number, string> = {
    29: '避難所の代表から状況を聞く',
    30: '避難所を守るギアを探す',
    31: '崩壊区画の3つの電池セルを起動する',
    32: '廃墟に散らばる3つの電池セルを探す',
    33: '暴走制御兵器を停止する',
    34: '中央発電機を再起動する',
    35: '時環から騎士の世界へ戻る',
    36: '第5章クリア。時空の裂け目へ進もう'
  };
  const riftObjectives: Record<number, string> = {
    37: '裂け目の観測者と話す',
    38: '時空を渡り歩くゼレヴァンを探す',
    39: '三つの時間の錨を安定させる',
    40: '過去・現在・未来の錨を調べる',
    41: '時空の番人を倒す',
    42: '中央の時核に触れる',
    43: '裂け目の時環から騎士の世界へ戻る',
    44: '第6章クリア。超未来へ進もう'
  };
  const futureObjectives: Record<number, string> = {
    45: '都市管理AI ORAと話す',
    46: '三つの記憶片を回収する',
    47: '北区・中央区・東区の記憶片を探す',
    48: '軌道センチネルを停止する',
    49: '中央メモリーコアを復元する',
    50: 'ORAから最後の記録を聞く',
    51: '時環から騎士の世界へ戻る',
    52: '第7章クリア。王妃の時代へ進もう'
  };
  const queenObjectives: Record<number, string> = {
    53: '王宮の記録官と話す',
    54: '王妃の記憶と対話する',
    55: '王妃の記憶をさらに聞く',
    56: '三つの誓約の封印を探す',
    57: '誓約の守護者を倒す',
    58: '王妃の最後の記憶を再生する',
    59: '時環から騎士の世界へ戻る',
    60: '第8章クリア！ 王妃とセリアのペンダントのつながりが明らかになった'
  };
  $('objective').textContent = state.mapId === 'queen-era'
    ? queenObjectives[state.chapterStage] ?? '王宮の記録を調べる'
    : state.mapId === 'ultra-future'
      ? futureObjectives[state.chapterStage] ?? '軌道都市の記録を調べる'
      : state.mapId === 'time-rift'
        ? riftObjectives[state.chapterStage] ?? '裂け目の流れを調べる'
        : state.mapId === 'collapsed'
          ? collapsedObjectives[state.chapterStage] ?? '崩壊区画を調べる'
          : state.mapId === 'primitive'
            ? primitiveObjectives[state.chapterStage] ?? '谷の記録を調べる'
            : state.mapId === 'civilization'
              ? civilizationObjectives[state.chapterStage] ?? '水路都市の記録を調べる'
              : state.chapterStage >= 53
                ? queenObjectives[state.chapterStage] ?? '第8章クリア！'
                : state.chapterStage >= 45
                  ? futureObjectives[state.chapterStage] ?? '第7章クリア！'
                  : state.chapterStage >= 37
                    ? riftObjectives[state.chapterStage] ?? '第6章クリア！'
                    : state.chapterStage >= 29
                      ? collapsedObjectives[state.chapterStage] ?? '第5章クリア！'
                      : state.chapterStage >= 21
                        ? civilizationObjectives[state.chapterStage] ?? '第4章クリア！'
                        : objectives[state.chapterStage] ?? (state.chapterStage >= 20 ? '第3章クリア！' : '時代の記録を確認する');
  updateInteractLabel();
  const inVillage = state.mapId === 'village';
  const inPrimitive = state.mapId === 'primitive';
  const inCivilization = state.mapId === 'civilization';
  const inCollapsed = state.mapId === 'collapsed';
  const inTimeRift = state.mapId === 'time-rift';
  const inUltraFuture = state.mapId === 'ultra-future';
  const inQueenEra = state.mapId === 'queen-era';
  queenEraWorld.visible = inQueenEra;
  ultraFutureWorld.visible = inUltraFuture;
  timeRiftWorld.visible = inTimeRift;
  collapsedWorld.visible = inCollapsed;
  primitiveWorld.visible = inPrimitive;
  royalRuinsWorld.visible = state.mapId === 'royal-ruins';
  civilizationWorld.visible = inCivilization;
  queenEraLights.forEach((light) => { light.visible = inQueenEra; });
  futureLights.forEach((light) => { light.visible = inUltraFuture; });
  timeRiftLights.forEach((light) => { light.visible = inTimeRift; });
  collapsedLights.forEach((light) => { light.visible = inCollapsed; });
  primitiveLights.forEach((light) => { light.visible = inPrimitive; });
  cityLights.forEach((light) => { light.visible = inCivilization; });
  queenPortal.visible = inQueenEra;
  futurePortal.visible = inUltraFuture;
  riftPortal.visible = inTimeRift;
  collapsedPortal.visible = inCollapsed;
  primitivePortal.visible = inPrimitive;
  cityPortal.visible = inCivilization;
  royalArchivist.visible = inQueenEra && state.chapterStage === 53;
  queenEcho.visible = inQueenEra && (state.chapterStage === 54 || state.chapterStage === 55);
  queenSeals.forEach((seal) => {
    seal.group.visible = inQueenEra && state.chapterStage === 56;
    const lit = (state.queenSeals & seal.bit) !== 0;
    (seal.crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.5 : 0.5;
  });
  queenMemory.visible = inQueenEra && state.chapterStage >= 58;
  oathGuardian.visible = inQueenEra && forestBattle && battlePurpose === 'oath-guardian';
  ora.visible = inUltraFuture && (state.chapterStage === 45 || state.chapterStage === 50);
  futureDataShards.forEach((shard) => {
    shard.group.visible = inUltraFuture && state.chapterStage === 47;
    const lit = (state.futureData & shard.bit) !== 0;
    (shard.crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.5 : 0.55;
  });
  futureCore.visible = inUltraFuture && state.chapterStage >= 49;
  orbitalSentinel.visible = inUltraFuture && forestBattle && battlePurpose === 'orbital-sentinel';
  timeObserver.visible = inTimeRift && state.chapterStage === 37;
  if (inTimeRift && state.chapterStage === 38) zelevan.position.set(zelevanRiftPosition.x, 0, zelevanRiftPosition.z);
  zelevan.visible = state.chapterStage >= 39 || (inTimeRift && state.chapterStage === 38);
  survivorLeader.visible = inCollapsed && state.chapterStage === 29;
  if (inCollapsed && state.chapterStage === 30) gear.position.set(gearPosition.x, 0, gearPosition.z);
  gear.visible = state.chapterStage >= 31 || (inCollapsed && state.chapterStage === 30);
  if (inCivilization && state.chapterStage === 22) rize.position.set(rizeCityPosition.x, 0, rizeCityPosition.z);
  rize.visible = state.chapterStage >= 23 || (inVillage && state.chapterStage >= 3 && state.chapterStage < 23) || (inCivilization && state.chapterStage === 22);
  asha.visible = state.chapterStage >= 16 || (inPrimitive && state.chapterStage === 15);
  cityArchivist.visible = inCivilization && state.chapterStage === 21;
  tribalElder.visible = inPrimitive && state.chapterStage === 14;
  springCore.visible = inPrimitive && state.chapterStage >= 18;
  waterRunestones.forEach((rune) => {
    rune.group.visible = inPrimitive && state.chapterStage === 16;
    const lit = (state.waterRunes & rune.bit) !== 0;
    (rune.crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.3 : 0.45;
  });
  springGuardian.visible = inPrimitive && forestBattle && battlePurpose === 'spring-guardian';
  archiveRelays.forEach((relay) => {
    relay.group.visible = inCivilization && state.chapterStage === 24;
    const lit = (state.archiveData & relay.bit) !== 0;
    (relay.crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.35 : 0.45;
  });
  archiveCore.visible = inCivilization && state.chapterStage >= 26;
  archiveGuardian.visible = inCivilization && forestBattle && battlePurpose === 'archive-guardian';
  powerCellActors.forEach((cell) => {
    cell.group.visible = inCollapsed && state.chapterStage === 32;
    const lit = (state.powerCells & cell.bit) !== 0;
    (cell.cell.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.4 : 0.5;
  });
  generatorCore.visible = inCollapsed && state.chapterStage >= 34;
  collapsedGuardian.visible = inCollapsed && forestBattle && battlePurpose === 'collapsed-guardian';
  riftAnchors.forEach((anchor) => {
    anchor.group.visible = inTimeRift && state.chapterStage === 40;
    const lit = (state.riftAnchors & anchor.bit) !== 0;
    (anchor.crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 2.5 : 0.5;
  });
  timeCore.visible = inTimeRift && state.chapterStage >= 42;
  riftWarden.visible = inTimeRift && forestBattle && battlePurpose === 'rift-warden';
  forestMarker.group.visible = inVillage && state.chapterStage === 1;
  ruinMarker.group.visible = inVillage && state.chapterStage === 2;
  king.visible = inVillage && state.chapterStage >= 4;
  kingCourt.visible = inVillage && state.chapterStage >= 4;
  royalTown.visible = inVillage && state.chapterStage >= 4;
  gran.visible = inVillage && state.chapterStage >= 5;
  smithAnvil.visible = inVillage && state.chapterStage >= 4;
  ruinSealActors.forEach((seal, index) => {
    const material = seal.crystal.material as THREE.MeshStandardMaterial;
    material.emissiveIntensity = index < state.ruinSeals ? 2.4 : 0.55;
  });
  ruinDoor.visible = state.ruinSeals < 3;
}
let openingIndex = 0;
let openingTransitioning = false;
const openingLines = [
  { speaker: 'ナレーション', text: '超未来。人類は時空エネルギーの観測に成功し、世界の歴史を記録する研究施設を築いていた。' },
  { speaker: 'セリア', text: 'レオン、観測リングの出力が急上昇してる。昨日の予測値と全然違うよ！' },
  { speaker: 'レオン', text: '制御装置が応答しない……セリア、そこから離れて！' },
  { speaker: '研究システム', text: '警告。時空境界が崩壊。未知の時間座標を検出しました。' },
  { speaker: 'セリア', text: 'レオン、手を離さないで！' },
  { speaker: 'ナレーション', text: '白い閃光が二人を包む。次に目を開けたとき、そこは見知らぬ森の近くだった。遠くには、城へ続く街道が見える。' }
];
function renderOpening() {
  const line = openingLines[openingIndex];
  $('opening-speaker').textContent = line.speaker;
  $('opening-text').textContent = line.text;
  $('opening-progress').textContent = `${openingIndex + 1} / ${openingLines.length}`;
  $('opening-next').textContent = openingIndex === openingLines.length - 1 ? '時代を越える' : '次へ　▼';
}
function advanceOpening() {
  if ($('opening').hidden || openingTransitioning) return;
  if (openingIndex < openingLines.length - 1) {
    openingIndex += 1;
    renderOpening();
    return;
  }
  openingTransitioning = true;
  $('opening').classList.add('warping');
  window.setTimeout(() => {
    $('opening').hidden = true;
    $('hud').hidden = false;
    $('era').textContent = '騎士の世界';
    seria.visible = true;
    seria.position.set(hero.position.x + 1.25, 0, hero.position.z + 1.15);
    showDialogue([
      { speaker: 'レオン', text: 'セリア！ 無事か？ ここは……研究施設じゃない。' },
      { speaker: 'セリア', text: 'うん、私は大丈夫。空気も景色も、私たちの時代とはまるで違うね。' },
      { speaker: 'レオン', text: '遠くに街が見える。まずは人を探して、ここがどこなのか確かめよう。' }
    ]);
    updateHud();
  }, 900);
}

let activeDialogue: DialogueSession | null = null;
function renderDialogue() {
  const panel = $('dialogue');
  if (!activeDialogue) {
    panel.hidden = true;
    state = { ...state, dialogueOpen: false };
    return;
  }
  const line = activeDialogue.lines[activeDialogue.index];
  $('dialogue-speaker').textContent = line.speaker;
  $('dialogue-text').textContent = line.text;
  $('dialogue-progress').textContent = `${activeDialogue.index + 1} / ${activeDialogue.lines.length}`;
  panel.hidden = false;
  state = { ...state, dialogueOpen: true };
}
function showDialogue(lines: DialogueLine[]) {
  activeDialogue = beginDialogue(lines);
  renderDialogue();
}
function advanceDialogueView() {
  if (!activeDialogue) return;
  activeDialogue = advanceDialogue(activeDialogue);
  renderDialogue();
}

let messageTimer = 0;
function showMessage(message: string) {
  const element = $('message');
  element.textContent = message;
  element.classList.add('visible');
  window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => element.classList.remove('visible'), 4200);
}
function updateEnemyHud() {
  $('enemy-name').textContent = battlePurpose === 'underground-guardian' ? '王妃の封印守護者' : battlePurpose === 'spring-guardian' ? '枯れ泉の守護獣' : battlePurpose === 'archive-guardian' ? '古代記録の守護機' : battlePurpose === 'collapsed-guardian' ? '暴走制御兵器' : battlePurpose === 'rift-warden' ? '時空の番人' : battlePurpose === 'orbital-sentinel' ? '軌道センチネル' : battlePurpose === 'oath-guardian' ? '誓約の守護者' : battlePurpose === 'conductor-herald' ? 'コンダクターの使徒' : battlePurpose === 'party-trial' ? '時環の守護獣' : '時蝕の獣';
  $('enemy-hp').textContent = `${enemyHp} / ${enemyMaxHp}`;
  ($('enemy-hp-fill') as HTMLElement).style.width = `${Math.max(0, enemyHp / enemyMaxHp * 100)}%`;
  const labels: Record<EnemyIntent, string> = {
    claw: '爪撃',
    'time-pulse': '時蝕波',
    'rift-rush': '裂け目突進'
  };
  $('enemy-intent').textContent = labels[getEnemyIntent(battleTurn)];
}

function interact() {
  if (activeDialogue) {
    advanceDialogueView();
    return;
  }
  if (forestBattle) {
    showMessage(battlePurpose === 'underground-guardian' ? '封印守護者と対峙している。右側のコマンドで戦おう。' : battlePurpose === 'spring-guardian' ? '枯れ泉の守護獣と対峙している。右側のコマンドで戦おう。' : battlePurpose === 'archive-guardian' ? '古代記録の守護機と対峙している。リゼの電磁パルスも使おう。' : battlePurpose === 'collapsed-guardian' ? '暴走制御兵器と対峙している。ギアの修復パルスも使おう。' : battlePurpose === 'rift-warden' ? '時空の番人と対峙している。ゼレヴァンの時縛で敵の行動を止めよう。' : battlePurpose === 'orbital-sentinel' ? '軌道センチネルと対峙している。仲間のスキルを組み合わせよう。' : battlePurpose === 'oath-guardian' ? '誓約の守護者と対峙している。仲間と連携しよう。' : '時蝕の獣と対峙している。右側のコマンドで戦おう。');
    return;
  }
  if (state.mapId === 'convergence') {
    if (state.chapterStage === 61 && hero.position.distanceTo(celiaEchoPosition) < 4.2) {
      state = { ...state, chapterStage: 62 };
      showDialogue([
        { speaker: 'セリアの記憶', text: 'ここは、すべての時代の記憶が重なる場所。あなたたちが進むほど、私の中に眠る声が強くなる。' },
        { speaker: 'レオン', text: '君はセリアなのか？ それとも、別の誰かの記憶なのか？' },
        { speaker: 'セリアの記憶', text: '私は、まだ完全な答えを持っていない。もう一度、私の声を聞いて。' }
      ]);
    } else if (state.chapterStage === 62 && hero.position.distanceTo(celiaEchoPosition) < 4.2) {
      state = { ...state, chapterStage: 63 };
      showDialogue([
        { speaker: 'セリアの記憶', text: '王妃の時の鍵が砕けたとき、その記憶の一部が時代を越えて分かれた。今のセリアは、その欠片から生まれた別の人。' },
        { speaker: 'セリア', text: '私は王妃そのものではない。でも、あの人が残した願いを受け継いでいるのね。' },
        { speaker: 'ゼレヴァン', text: '三つの時代の断片を集めれば、コンダクターの使徒を呼び出せる。' }
      ]);
    } else if (state.chapterStage === 63) {
      const fragment = convergenceFragments.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!fragment) {
        showMessage('故郷・未来・王妃、それぞれの領域に重なる三つの断片を探そう。');
      } else if ((state.convergenceFragments & fragment.bit) !== 0) {
        showMessage(`${fragment.label}は、すでに収束領域へ結びついている。`);
      } else {
        const result = activateConvergenceFragment(state.convergenceFragments, fragment.bit);
        state = { ...state, convergenceFragments: result.progress, ...(result.complete ? { chapterStage: 64 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'ゼレヴァン', text: '三つの断片が同期した。コンダクターの使徒が、中心に現れる。' },
            { speaker: 'レオン', text: 'ここで止める。最後の時環へ進むためにも！' }
          ]);
        } else {
          showMessage(`${fragment.label}が安定し、重なった景色が少しずつ分離した。`);
        }
      }
    } else if (state.chapterStage === 64 && hero.position.distanceTo(conductorHeraldPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'conductor-herald';
      battleTurn = 0;
      enemyMaxHp = 200;
      enemyHp = enemyMaxHp;
      heraldCoreMaterial.emissive.set('#c36edc');
      heraldCoreMaterial.emissiveIntensity = 1.7;
      conductorHerald.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('gear-skill').hidden = false;
      $('zelevan-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'コンダクターの使徒', text: '時代の収束を妨げる者よ。すべての記憶を一つに戻せば、争いも喪失もなくなる。' },
        { speaker: 'セリア', text: '違う。失ったものも、選んだ道も、私たちが生きた証よ。' }
      ]);
    } else if (state.chapterStage === 65 && hero.position.distanceTo(convergenceCorePosition) < 4.2) {
      state = { ...state, chapterStage: 66 };
      convergenceCoreMaterial.emissiveIntensity = 2.7;
      showDialogue([
        { speaker: 'ゼレヴァン', text: '収束の核が開いた。コンダクターは、最初の時環が生まれた瞬間を狙っている。' },
        { speaker: 'レオン', text: 'なら、最初の時環へ向かうしかない。' },
        { speaker: 'セリア', text: '最後に、もう一度だけ私の記憶を確かめたい。' }
      ]);
    } else if (state.chapterStage === 66 && hero.position.distanceTo(celiaEchoPosition) < 4.2) {
      state = { ...state, chapterStage: 67 };
      showDialogue([
        { speaker: 'セリアの記憶', text: 'あなたは王妃の再来ではない。王妃が未来へ託した願いから生まれ、自分自身の選択で歩いてきた人。' },
        { speaker: 'セリア', text: 'それなら、私は私の意思で未来を選ぶ。みんなと一緒に。' },
        { speaker: 'レオン', text: '行こう。最後の時環で、コンダクターを止める。' }
      ]);
    } else if (state.chapterStage === 67 && hero.position.distanceTo(convergencePortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 68 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('セリアの記憶の真実を知り、最後の時環への道が開いた。第9章クリア！');
    } else {
      showMessage('異なる時代の景色が重なり、足元の道さえゆっくりと形を変えている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'queen-era') {
    if (state.chapterStage === 53 && hero.position.distanceTo(royalArchivistPosition) < 3.8) {
      state = { ...state, chapterStage: 54 };
      showDialogue([
        { speaker: '王宮の記録官', text: '王妃は最後の研究記録を三つの誓約に分け、庭園と観測所に封じました。あの方の記憶は、時環に触れる者にだけ開かれます。' },
        { speaker: 'レオン', text: '王妃は何を守ろうとしていたんですか？' },
        { speaker: '王宮の記録官', text: 'それを知るには、王妃の記憶の声を聞く必要があります。庭園の光の中に現れるでしょう。' }
      ]);
    } else if (state.chapterStage === 54 && hero.position.distanceTo(queenEchoPosition) < 4.2) {
      state = { ...state, chapterStage: 55 };
      showDialogue([
        { speaker: '王妃の記憶', text: '私は未来に訪れる災厄から人々を救うため、最初の時環を作りました。だが、時間を変える代償を知るのが遅すぎた。' },
        { speaker: 'セリア', text: 'その声……私のペンダントが、あなたの記憶に反応している。' },
        { speaker: '王妃の記憶', text: 'そのペンダントは、私が持っていた時の鍵の欠片。三つの誓約を戻せば、最後の記憶を見せましょう。' }
      ]);
    } else if (state.chapterStage === 55 && hero.position.distanceTo(queenEchoPosition) < 4.2) {
      state = { ...state, chapterStage: 56 };
      showDialogue([
        { speaker: '王妃の記憶', text: '誓約は、約束・犠牲・希望。庭園、王宮前、観測所の三か所に封じました。' },
        { speaker: 'グラン', text: '三つを起動して、守護者のもとへ向かおう。' }
      ]);
    } else if (state.chapterStage === 56) {
      const seal = queenSeals.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!seal) {
        showMessage('庭園・王宮前・観測所にある三つの誓約の封印を探そう。');
      } else if ((state.queenSeals & seal.bit) !== 0) {
        showMessage(`${seal.label}は、すでに共鳴している。`);
      } else {
        const result = activateQueenSeal(state.queenSeals, seal.bit);
        state = { ...state, queenSeals: result.progress, ...(result.complete ? { chapterStage: 57 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: '王妃の記憶', text: '三つの誓約が戻りました。最後の記憶を守る者が、観測所の奥で待っています。' },
            { speaker: 'グラン', text: '王妃の真意を知るためにも、先へ進もう。' }
          ]);
        } else {
          showMessage(`${seal.label}が共鳴し、王宮の記憶が少しずつ戻ってきた。`);
        }
      }
    } else if (state.chapterStage === 57 && hero.position.distanceTo(oathGuardianPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'oath-guardian';
      battleTurn = 0;
      enemyMaxHp = 220;
      enemyHp = enemyMaxHp;
      oathGuardian.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('gear-skill').hidden = false;
      $('zelevan-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: '王妃の記憶', text: 'この守護者は、私の最後の誓約を守っています。力だけでなく、仲間との信頼を示してください。' },
        { speaker: 'レオン', text: '必ず、あなたの記憶を受け取る。みんな、行こう！' }
      ]);
    } else if (state.chapterStage === 58 && hero.position.distanceTo(queenMemoryPosition) < 4.2) {
      state = { ...state, chapterStage: 59 };
      queenMemoryMaterial.emissiveIntensity = 2.6;
      showDialogue([
        { speaker: '王妃の記憶', text: '時の鍵は砕かれ、欠片は未来へ渡されました。その一つが、あなたのペンダントに宿っています。' },
        { speaker: 'セリア', text: '私が持っていたのは、王妃の時の鍵……。でも、どうして私のもとへ？' },
        { speaker: '王妃の記憶', text: 'その答えは、まだ時環の外にあります。コンダクターが鍵を集める前に、真実へたどり着いて。' }
      ]);
    } else if (state.chapterStage === 59 && hero.position.distanceTo(queenPortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 60 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('王妃の最後の誓約を受け取り、セリアのペンダントの由来が明らかになった。第8章クリア！');
    } else {
      showMessage('王宮の壁画には、時環を囲む三つの誓約が描かれている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'ultra-future') {
    if (state.chapterStage === 45 && hero.position.distanceTo(oraPosition) < 3.8) {
      state = { ...state, chapterStage: 46 };
      showDialogue([
        { speaker: 'ORA', text: 'ようこそ、軌道都市へ。私は都市管理知性ORA。中央メモリーの記録が三分割され、過去のログが破損しています。' },
        { speaker: 'レオン', text: '記録を復元すれば、時環の異常について分かる？' },
        { speaker: 'ORA', text: '肯定。三つの記憶片を回収してください。中央区の軌道センチネルが、コアへの接続を拒否しています。' }
      ]);
    } else if (state.chapterStage === 47) {
      const shard = futureDataShards.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!shard) {
        showMessage('北区・中央区・東区の三つの記憶片を探そう。');
      } else if ((state.futureData & shard.bit) !== 0) {
        showMessage(`${shard.label}は、すでにメモリーへ転送されている。`);
      } else {
        const result = activateFutureData(state.futureData, shard.bit);
        state = { ...state, futureData: result.progress, ...(result.complete ? { chapterStage: 48 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'ORA', text: '三つの記憶片を統合。中央メモリーへのアクセス経路が復旧しました。' },
            { speaker: 'リゼ', text: 'センチネルを止めれば、コアのロックを解除できるはず。' }
          ]);
        } else {
          showMessage(`${shard.label}を回収した。破損した記録の一部が復元された。`);
        }
      }
    } else if (state.chapterStage === 48 && hero.position.distanceTo(orbitalSentinelPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'orbital-sentinel';
      battleTurn = 0;
      enemyMaxHp = 200;
      enemyHp = enemyMaxHp;
      orbitalSentinel.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('gear-skill').hidden = false;
      $('zelevan-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'ORA', text: '警告。軌道センチネルが防衛プロトコルを実行。味方識別を拒否しています。' },
        { speaker: 'グラン', text: 'ここを突破して、メモリーコアを取り戻そう！' }
      ]);
    } else if (state.chapterStage === 49 && hero.position.distanceTo(futureCorePosition) < 4.2) {
      state = { ...state, chapterStage: 50 };
      futureCoreMaterial.emissiveIntensity = 2.7;
      showDialogue([
        { speaker: 'リゼ', text: '復元できた。ログには、全時代を同時に同期させようとする外部信号が残っている。' },
        { speaker: 'ゼレヴァン', text: '時環の外側から、各時代の座標を操作している存在がいる。' },
        { speaker: 'レオン', text: 'ORA、その信号の発信者を特定できる？' }
      ]);
    } else if (state.chapterStage === 50 && hero.position.distanceTo(oraPosition) < 3.8) {
      state = { ...state, chapterStage: 51 };
      showDialogue([
        { speaker: 'ORA', text: '最後の未破損ログを再生します。発信者の識別名は「コンダクター」。目的は、すべての時代を一つの時点へ収束させることです。' },
        { speaker: 'セリア', text: 'それが実現したら、今までの歴史はすべて消えてしまう……。' },
        { speaker: 'レオン', text: '止める方法を探そう。次の時代へ向かう。' }
      ]);
    } else if (state.chapterStage === 51 && hero.position.distanceTo(futurePortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 52 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('コンダクターの存在と時代収束計画が判明した。第7章クリア！');
    } else {
      showMessage('軌道都市の案内板には、コンダクターの記録だけが消去されている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'time-rift') {
    if (state.chapterStage === 37 && hero.position.distanceTo(timeObserverPosition) < 3.8) {
      state = { ...state, chapterStage: 38 };
      showDialogue([
        { speaker: '観測者', text: 'ここは時代と時代の間に生まれた裂け目。三つの時間の錨がずれれば、すべての時代が一つに引き寄せられる。' },
        { speaker: 'レオン', text: 'その現象を止める方法は？' },
        { speaker: '観測者', text: 'この裂け目を長く観測してきた者がいる。ゼレヴァンを探すのだ。彼なら錨の位置を知っている。' }
      ]);
    } else if (state.chapterStage === 38 && hero.position.distanceTo(zelevanRiftPosition) < 4.2) {
      state = { ...state, chapterStage: 39 };
      showDialogue([
        { speaker: 'ゼレヴァン', text: 'やはりここまで来たか。私は時環の外側から、君たちの旅を見ていた。' },
        { speaker: 'レオン', text: 'なぜ最初から話してくれなかった？' },
        { speaker: 'ゼレヴァン', text: '未来を先に告げれば、選択そのものが変わる。だが今は違う。三つの錨を戻すため、私も同行しよう。' },
        { speaker: 'セリア', text: 'あなたの知識があれば、裂け目の中心にたどり着ける。力を貸して。' }
      ]);
    } else if (state.chapterStage === 40) {
      const anchor = riftAnchors.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!anchor) {
        showMessage('過去・現在・未来、それぞれの浮遊台にある時間の錨を探そう。');
      } else if ((state.riftAnchors & anchor.bit) !== 0) {
        showMessage(`${anchor.label}は、すでに正しい位相に戻っている。`);
      } else {
        const result = activateRiftAnchor(state.riftAnchors, anchor.bit);
        state = { ...state, riftAnchors: result.progress, ...(result.complete ? { chapterStage: 41 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'ゼレヴァン', text: '三つの錨が同期した。裂け目の中心に、番人が姿を現す。' },
            { speaker: 'レオン', text: '時環の外側へ進むためにも、ここを突破しよう。' }
          ]);
        } else {
          showMessage(`${anchor.label}が安定し、裂け目の揺らぎが静まった。`);
        }
      }
    } else if (state.chapterStage === 41 && hero.position.distanceTo(riftWardenPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'rift-warden';
      battleTurn = 0;
      enemyMaxHp = 170;
      enemyHp = enemyMaxHp;
      riftWarden.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('gear-skill').hidden = false;
      $('zelevan-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'ゼレヴァン', text: '番人は時間の流れそのものを盾にする。私の時縛なら、一瞬だけその流れを止められる。' },
        { speaker: 'グラン', text: '敵の予告を確認して、攻撃の隙を作ろう！' }
      ]);
    } else if (state.chapterStage === 42 && hero.position.distanceTo(timeCorePosition) < 4.2) {
      state = { ...state, chapterStage: 43 };
      timeCoreMaterial.emissiveIntensity = 2.6;
      showDialogue([
        { speaker: 'ゼレヴァン', text: 'この時核は、すべての時代を結ぶ最初の座標だ。だが、誰かが意図的に座標をずらしている。' },
        { speaker: 'レオン', text: '時環の外側に、僕たちを導いている何者かがいるのか。' },
        { speaker: 'ゼレヴァン', text: 'そうだ。次の時代へ行けば、その痕跡が見つかるだろう。' }
      ]);
    } else if (state.chapterStage === 43 && hero.position.distanceTo(riftPortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 44 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('三つの時間の錨を安定させ、ゼレヴァンが仲間に加わった。第6章クリア！');
    } else {
      showMessage('空間に浮かぶ時計の針は、過去と未来を同時に指している。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'collapsed') {
    if (state.chapterStage === 29 && hero.position.distanceTo(survivorLeaderPosition) < 3.8) {
      state = { ...state, chapterStage: 30 };
      showDialogue([
        { speaker: '生存者の代表', text: 'この区画に残った人々は、中央発電機のわずかな電力で生き延びている。だが制御兵器が暴走し、発電所への道を塞いでしまった。' },
        { speaker: 'レオン', text: '制御兵器を止めれば、発電機を再起動できるんですね。' },
        { speaker: '生存者の代表', text: 'ギアという機械生命体が、避難所を守ってくれている。あの子なら発電所への道を知っている。' }
      ]);
    } else if (state.chapterStage === 30 && hero.position.distanceTo(gearPosition) < 4.2) {
      state = { ...state, chapterStage: 31 };
      showDialogue([
        { speaker: 'ギア', text: '識別完了。君たちは別の時代から来た。避難所の人々を守るため、私はここに残っていた。' },
        { speaker: 'レオン', text: '一緒に発電機を直そう。ここを守るためにも、君の力が必要だ。' },
        { speaker: 'ギア', text: '提案を受諾。私はギア。仲間として同行し、全員の生存率を最大化する。' },
        { speaker: 'アシャ', text: 'ギア、よろしくね。今度は私たちも、この場所を守るよ。' }
      ]);
    } else if (state.chapterStage === 32) {
      const cell = powerCellActors.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!cell) {
        showMessage('避難所・高架線・炉心区画にある三つの電池セルを探そう。');
      } else if ((state.powerCells & cell.bit) !== 0) {
        showMessage(`${cell.label}は、すでに電力を回復している。`);
      } else {
        const result = activatePowerCell(state.powerCells, cell.bit);
        state = { ...state, powerCells: result.progress, ...(result.complete ? { chapterStage: 33 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'ギア', text: '三系統の蓄電を確認。中央発電機への電力供給が可能になった。' },
            { speaker: 'レオン', text: '残るは制御兵器だけだ。みんな、準備しよう。' }
          ]);
        } else {
          showMessage(`${cell.label}が起動し、避難所への電力が少し戻った。`);
        }
      }
    } else if (state.chapterStage === 33 && hero.position.distanceTo(collapsedGuardianPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'collapsed-guardian';
      battleTurn = 0;
      enemyMaxHp = 180;
      enemyHp = enemyMaxHp;
      collapsedGuardian.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('gear-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'ギア', text: '対象を確認。中央制御兵器が防衛命令を誤認している。修復パルスで味方を支援しながら停止させる。' },
        { speaker: 'グラン', text: '敵の動きを読むんだ。防御と連携も忘れるな！' }
      ]);
    } else if (state.chapterStage === 34 && hero.position.distanceTo(generatorCorePosition) < 4.2) {
      state = { ...state, chapterStage: 35 };
      generatorCoreMaterial.emissiveIntensity = 2.5;
      showDialogue([
        { speaker: 'ギア', text: '中央発電機、再起動。避難所の生命維持系統が安定した。' },
        { speaker: '生存者の代表', text: '灯りが戻った……これで、みんなが明日を迎えられる。ありがとう。' },
        { speaker: 'レオン', text: 'この記録には、時環の暴走が未来で起きるとある。でも、まだ止められるはずだ。' },
        { speaker: 'セリア', text: '未来を変えるためにも、もっと先の時代へ進みましょう。' }
      ]);
    } else if (state.chapterStage === 35 && hero.position.distanceTo(collapsedPortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 36 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('避難所に電力が戻り、ギアが仲間に加わった。第5章クリア！');
    } else {
      showMessage('崩壊した街の壁には、避難所と発電所を結ぶ古い配線図が残っている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'civilization') {
    if (state.chapterStage === 21 && hero.position.distanceTo(cityArchivistPosition) < 3.8) {
      state = { ...state, chapterStage: 22 };
      showDialogue([
        { speaker: '記録技師', text: '中央アーカイブが停止した。三つの記録端末が切り離され、守護機が内部への道を塞いでいる。' },
        { speaker: 'レオン', text: '端末を復旧させれば、アーカイブを開けるんですね。' },
        { speaker: '記録技師', text: '旧市街の工房にいるリゼなら、装置の仕組みを知っているはずだ。彼女を探してくれ。' }
      ]);
    } else if (state.chapterStage === 22 && hero.position.distanceTo(rizeCityPosition) < 4.2) {
      state = { ...state, chapterStage: 23 };
      showDialogue([
        { speaker: 'リゼ', text: '本当に戻ってこられた……ここは私が技術を学んだ街。あの日、時環の事故で騎士の世界へ飛ばされたの。' },
        { speaker: 'レオン', text: 'だから、最初に会ったとき僕たちのことを知っていたんだね。' },
        { speaker: 'リゼ', text: 'この街の技術なら、端末を直せる。今度は私も最後まで一緒に行くよ。' },
        { speaker: 'セリア', text: 'おかえり、リゼ。あなたの知識が必要なの。' }
      ]);
    } else if (state.chapterStage === 24) {
      const relay = archiveRelays.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!relay) {
        showMessage('水路沿いの北・東・深層にある三つの記録端末を探そう。');
      } else if ((state.archiveData & relay.bit) !== 0) {
        showMessage(`${relay.label}は、すでに記録を送信している。`);
      } else {
        const result = activateArchiveRelay(state.archiveData, relay.bit);
        state = { ...state, archiveData: result.progress, ...(result.complete ? { chapterStage: 25 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'リゼ', text: '三つの端末が同期した！ 中央アーカイブへの電力が戻っている。' },
            { speaker: 'レオン', text: '守護機を止めて、記録の中身を確かめよう。' }
          ]);
        } else {
          showMessage(`${relay.label}が起動し、失われた記録の一部を転送した。`);
        }
      }
    } else if (state.chapterStage === 25 && hero.position.distanceTo(archiveGuardianPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'archive-guardian';
      battleTurn = 0;
      enemyMaxHp = 210;
      enemyHp = enemyMaxHp;
      archiveGuardian.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('rize-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'リゼ', text: '中央制御機が敵と認識している……私の電磁パルスなら装甲を貫ける。' },
        { speaker: 'グラン', text: '敵の予告を見て動こう。リゼの技と連携を組み合わせるんだ。' }
      ]);
    } else if (state.chapterStage === 26 && hero.position.distanceTo(archiveCorePosition) < 4.2) {
      state = { ...state, chapterStage: 27 };
      archiveCoreCrystalMaterial.emissiveIntensity = 2.4;
      showDialogue([
        { speaker: 'リゼ', text: '復元できた……これは時環の最初期設計図。王妃の時代より、ずっと前に同じ現象が記録されている。' },
        { speaker: 'セリア', text: '王妃はこの記録を知っていたのかしら。どうして、あの地下遺跡に隠したの……。' },
        { speaker: 'レオン', text: '答えはまだ途中だ。記録を持ち帰って、次の時代を調べよう。' }
      ]);
    } else if (state.chapterStage === 27 && hero.position.distanceTo(cityPortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 28 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('失われた研究記録を回収した。リゼが正式に仲間に加わり、第4章クリア！');
    } else {
      showMessage('水路都市の壁には、時空エネルギーの流れを示す古い数式が刻まれている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'royal-ruins') {
    if (state.chapterStage === 9 && hero.position.distanceTo(ruinsAltarPosition) < 3.8) {
      state = { ...state, chapterStage: 10, ruinSeals: 0 };
      showDialogue([
        { speaker: 'レオン', text: '王家の紋章が刻まれた祭壇だ。三つの封印が、まだ眠っている。' },
        { speaker: 'セリア', text: `記録の断片が流れてくる……${ruinSequenceLabel}。その順に触れれば道が開くみたい。` },
        { speaker: 'グラン', text: '順番を違えれば封印が戻る。慎重に進もう。' }
      ]);
    } else if (state.chapterStage === 10) {
      const seal = ruinSealActors.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.2);
      if (!seal) {
        showMessage('三つの封印を調べよう。月、太陽、星の順だ。');
      } else {
        const result = advanceRuinPuzzle(state.ruinSeals, seal.id);
        state = { ...state, ruinSeals: result.progress, ...(result.complete ? { chapterStage: 11 } : {}) };
        updateHud();
        if (!result.correct) {
          showMessage('封印が低く唸り、光が消えた。順番が違うようだ。月の封印からやり直そう。');
        } else if (result.complete) {
          showDialogue([
            { speaker: 'セリア', text: '三つの光がつながった……封印が解けていく！' },
            { speaker: 'グラン', text: '奥の扉が開いた。気を抜くな、強い守護者がいるはずだ。' }
          ]);
        } else {
          showMessage(`${seal.id === 'moon' ? '月' : seal.id === 'sun' ? '太陽' : '星'}の封印が灯った。次の封印を探そう。`);
        }
      }
    } else if (state.chapterStage === 11 && hero.position.distanceTo(ruinGuardianPosition) < 4.5) {
      forestBattle = true;
      battlePurpose = 'underground-guardian';
      battleTurn = 0;
      enemyMaxHp = 180;
      enemyHp = enemyMaxHp;
      ruinGuardian.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'グラン', text: '王妃の紋章を守る石像……目を覚ましたぞ！' },
        { speaker: 'レオン', text: 'ここを通らなければ、王妃の記録には届かない。みんな、構えて！' }
      ]);
    } else if (state.chapterStage === 12 && hero.position.distanceTo(recordingCrystalPosition) < 3.8) {
      state = { ...state, chapterStage: 13 };
      showDialogue([
        { speaker: '王妃の記録', text: 'この記録を見つけた者へ。時の扉を開いてはなりません。あれは未来を救う扉ではなく、すべての時代を呑み込む傷です。' },
        { speaker: '王妃の記録', text: '最初の時代の水源に、時環の起点が眠っています。騎士団の紋章を持つ者よ、原初の地へ向かう準備を。' },
        { speaker: 'セリア', text: '王妃は、私に何かを託したわけじゃない。これはこの世界に残された警告……私自身の答えは、自分で見つける。' },
        { speaker: 'レオン', text: 'ああ。記録を持ち帰って王に伝えよう。次は、最初の時代だ。' }
      ]);
    } else if (state.chapterStage === 13 && hero.position.distanceTo(ruinExitPosition) < 3.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 14 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('王都へ戻った。王妃の警告を胸に、次の時代へ進む準備が整った。第2章クリア！');
    } else {
      showMessage('遺跡の壁面には、王家と時環を結ぶ古い記録が刻まれている。');
    }
    updateHud();
    return;
  }
  if (state.mapId === 'primitive') {
    if (state.chapterStage === 14 && hero.position.distanceTo(tribalElderPosition) < 3.8) {
      state = { ...state, chapterStage: 15 };
      showDialogue([
        { speaker: '部族の長', text: '遠い時代から来た旅人よ。谷の泉が枯れ、森の命が弱り始めている。' },
        { speaker: '部族の長', text: '三つの水の石が眠り、泉の守り手まで腐蝕に呑まれた。石を目覚めさせなければ、水は戻らぬ。' },
        { speaker: 'レオン', text: '王妃の記録が示した場所はここだ。僕たちにできることをさせてください。' },
        { speaker: '部族の長', text: '狩人のアシャなら谷の道を知っている。まずは彼女と話すとよい。' }
      ]);
    } else if (state.chapterStage === 15 && hero.position.distanceTo(ashaPosition) < 4.2) {
      state = { ...state, chapterStage: 16, waterRunes: 0 };
      showDialogue([
        { speaker: 'アシャ', text: '私がアシャ。泉の近くで変な影を見た。あれが水を止めているんだと思う。' },
        { speaker: 'レオン', text: '水の石を三つ起動して、泉の守り手を倒す。力を貸してくれる？' },
        { speaker: 'アシャ', text: 'もちろん。谷を守るのは私の役目。あなたたちの時代のことも、旅をしながら聞かせて。' },
        { speaker: 'セリア', text: '一緒に行こう、アシャ。きっとこの谷の声が、時環の謎につながっている。' }
      ]);
    } else if (state.chapterStage === 16) {
      const rune = waterRunestones.find((candidate) => hero.position.distanceTo(candidate.group.position) < 3.4);
      if (!rune) {
        showMessage('谷に散らばる川・雨・泉の三つの水の石を探そう。');
      } else if ((state.waterRunes & rune.bit) !== 0) {
        showMessage(`${rune.label}は、すでに水の光を取り戻している。`);
      } else {
        const result = activateWaterRune(state.waterRunes, rune.bit);
        state = { ...state, waterRunes: result.progress, ...(result.complete ? { chapterStage: 17 } : {}) };
        updateHud();
        if (result.complete) {
          showDialogue([
            { speaker: 'アシャ', text: '三つの水脈がつながった！ 泉の奥から、何かが目を覚ます気配がする。' },
            { speaker: 'レオン', text: '最後の守り手が現れる前に、陣形を整えよう。' }
          ]);
        } else {
          showMessage(`${rune.label}が青緑に輝き、水の流れが戻り始めた。`);
        }
      }
    } else if (state.chapterStage === 17 && hero.position.distanceTo(springGuardianPosition) < 4.8) {
      forestBattle = true;
      battlePurpose = 'spring-guardian';
      battleTurn = 0;
      enemyMaxHp = 200;
      enemyHp = enemyMaxHp;
      springGuardian.visible = true;
      $('battle-action').hidden = false;
      $('seria-skill').hidden = false;
      $('gran-skill').hidden = false;
      $('combo-skill').hidden = false;
      $('enemy-status').hidden = false;
      updateEnemyHud();
      showDialogue([
        { speaker: 'アシャ', text: '泉の守り手……こんな姿に変えられてしまったのか。もう苦しませない！' },
        { speaker: 'グラン', text: '敵の動きを読むんだ。防御と連携を使い分けよう。' }
      ]);
    } else if (state.chapterStage === 18 && hero.position.distanceTo(springCorePosition) < 4.2) {
      state = { ...state, chapterStage: 19 };
      springCrystalMaterial.emissiveIntensity = 2.4;
      showDialogue([
        { speaker: 'レオン', text: '水源の核が応えている。三つの水脈が、ここで一つにつながったんだ。' },
        { speaker: 'アシャ', text: '見て！ 地面の下から水音が戻ってくる。谷に、また命が流れ始めた！' },
        { speaker: 'セリア', text: '石の紋様が王妃のペンダントと同じ形に……この時代にも、時環を知る人がいたのね。' },
        { speaker: 'レオン', text: 'この変化が、未来のどこかにも届くはずだ。王都へ戻って確かめよう。' }
      ]);
    } else if (state.chapterStage === 19 && hero.position.distanceTo(primitivePortalPosition) < 4.8) {
      state = { ...state, mapId: 'village', x: 0, z: -29, chapterStage: 20 };
      hero.position.set(state.x, 0, state.z);
      setMapTheme('village');
      showMessage('水源の谷に清らかな流れが戻った。アシャが仲間に加わり、第3章クリア！');
    } else {
      showMessage('谷の石碑には、水と時の流れを結ぶ古い紋様が刻まれている。');
    }
    updateHud();
    return;
  }
  if (state.chapterStage === 0 && hero.position.distanceTo(elder.position) < 3.8) {
    state = { ...state, chapterStage: 1 };
    showDialogue([
      { speaker: '村長', text: 'レオン、森の奥で時の流れが乱れている。近づいた者の記憶まで奪うほどじゃ。' },
      { speaker: '村長', text: '青白い光を見つけたら、慎重に調べておくれ。村の未来がかかっている。' }
    ]);
  } else if (state.chapterStage === 1 && hero.position.distanceTo(forestPosition) < 3.8) {
    forestBattle = true;
    battlePurpose = 'forest';
    battleTurn = 0;
    enemyMaxHp = 80;
    enemyHp = enemyMaxHp;
    forestBeast.position.copy(forestPosition);
    forestBeast.visible = true;
    $('battle-action').hidden = false;
    $('seria-skill').hidden = false;
    $('gran-skill').hidden = true;
    $('combo-skill').hidden = true;
    $('enemy-status').hidden = false;
    updateEnemyHud();
    $('objective').textContent = '時蝕の獣を倒す';
    showMessage('時蝕の獣が霧の中から現れた！ 攻撃ボタンで戦おう。');
  } else if (state.chapterStage === 2 && hero.position.distanceTo(ruinPosition) < 3.8) {
    state = { ...state, chapterStage: 3, memory: 2 };
    showDialogue([
      { speaker: 'レオン', text: '壁画が光った……「時環を守る者、約束の場所へ」。これは誰に向けた言葉なんだ？' },
      { speaker: 'セリアの声', text: 'その言葉、どこかで聞いた気がする。ずっと昔から知っていたような……。' }
    ]);
  } else if (state.chapterStage === 3 && hero.position.distanceTo(rize.position) < 4.2) {
    state = { ...state, chapterStage: 4, memory: 3 };
    showDialogue([
      { speaker: 'リゼ', text: 'やっと会えた。あなたには、失われた時間が見えるのね。' },
      { speaker: 'レオン', text: '君は何者だ？ どうして僕たちのことを知っている？' },
      { speaker: 'リゼ', text: '答えは時環の向こうにある。まずは、あの光輪を起動させましょう。' }
    ]);
  } else if (state.chapterStage === 4 && hero.position.distanceTo(king.position) < 4.5) {
    state = { ...state, chapterStage: 5, memory: 4 };
    showDialogue([
      { speaker: '王', text: '……その顔立ち、その瞳。まさか、王妃に……いや、そんなはずはない。' },
      { speaker: 'レオン', text: '王妃をご存じなのですか？ セリアは僕の幼なじみです。' },
      { speaker: '王', text: '分かっている。そなたを王妃と呼ぶつもりはない。だが、なぜこれほど似ているのだ……。' },
      { speaker: 'セリア', text: '私はセリアです。誰かの代わりではありません。それだけは、覚えておいてください。' },
      { speaker: '王', text: '……そうだな。今は問うまい。森の奥の光輪を調べよ。そなたたちの来た道に関わるものかもしれぬ。' }
    ]);
  } else if (state.chapterStage === 5 && hero.position.distanceTo(gran.position) < 4.5) {
    state = { ...state, chapterStage: 6, hp: 100, mp: 30 };
    showDialogue([
      { speaker: 'グラン', text: '王から話は聞いた。時環を調べるなら、道中の護衛は俺が引き受けよう。' },
      { speaker: 'レオン', text: 'どうしてそこまで協力してくれるんだ？' },
      { speaker: 'グラン', text: '昔、守れなかった仲間がいる。今度は目の前の仲間を見捨てたくない。それだけだ。' },
      { speaker: 'セリア', text: 'ありがとう、グラン。一緒に来てくれると心強いよ。' },
      { speaker: 'グラン', text: '礼は旅の途中で聞かせてもらう。さあ、時環へ向かおう。' }
    ]);
  } else if (state.chapterStage === 6 && hero.position.distanceTo(portalPosition) < 5) {
    forestBattle = true;
    battlePurpose = 'party-trial';
    battleTurn = 0;
    enemyMaxHp = 150;
    enemyHp = enemyMaxHp;
    forestBeast.position.copy(portalPosition).add(new THREE.Vector3(0, 0, -2));
    forestBeast.visible = true;
    $('battle-action').hidden = false;
    $('seria-skill').hidden = false;
    $('gran-skill').hidden = false;
    $('combo-skill').hidden = false;
    $('enemy-status').hidden = false;
    updateEnemyHud();
    $('objective').textContent = '時環の守護獣を3人で倒す';
    showDialogue([
      { speaker: 'レオン', text: '時環が反応している……何かが向こう側から近づいてくる！' },
      { speaker: 'グラン', text: 'ここは俺たちの力を合わせる時だ。レオン、セリア、準備はいいか！' }
    ]);
  } else if (state.chapterStage === 7 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, chapterStage: 8 };
    showMessage('時環がまばゆい光を放つ—— 第1章「時の目覚め」達成！ 王妃の謎は、まだ誰にも分からない。');
  } else if (state.chapterStage === 8 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'royal-ruins', x: 106, z: 0, chapterStage: 9, ruinSeals: 0 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('royal-ruins');
    showDialogue([
      { speaker: 'レオン', text: '時環の向こうは、王城の地下に続いていたのか……。' },
      { speaker: 'グラン', text: 'ここは王妃の時代から封じられている地下遺跡だ。王ですら全貌を知らない。' },
      { speaker: 'セリア', text: '壁の紋章が、さっきのペンダントと同じ光を放っている。奥に何かあるわ。' }
    ]);
  } else if (state.chapterStage === 60 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'convergence', x: 816, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('convergence');
    showDialogue([
      { speaker: 'レオン', text: '今度の時環は、これまで訪れた時代を一つに重ねている。' },
      { speaker: 'セリア', text: '私の中の記憶が、ここへ来るように呼んでいる……。' },
      { speaker: 'ゼレヴァン', text: 'コンダクターが最後の準備を始めた。急ごう。' }
    ]);
  } else if (state.chapterStage === 52 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'queen-era', x: 716, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('queen-era');
    showDialogue([
      { speaker: 'レオン', text: '次に時環が映し出したのは、王妃が生きていた時代だ。' },
      { speaker: 'セリア', text: '私のペンダントが、ここへ来てからずっと温かい。何かを覚えているみたい。' },
      { speaker: 'ゼレヴァン', text: '王妃が残した記録に、時環の最初の設計があるはずだ。' }
    ]);
  } else if (state.chapterStage === 44 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'ultra-future', x: 616, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('ultra-future');
    showDialogue([
      { speaker: 'レオン', text: '時環の光が、空の上に広がる都市を映している。ここが超未来の時代か。' },
      { speaker: 'セリア', text: '建物も乗り物も光で動いている……でも、街全体に不自然な沈黙がある。' },
      { speaker: 'リゼ', text: 'この時代の記録システムなら、時環の信号を解析できるはず。' }
    ]);
  } else if (state.chapterStage === 36 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'time-rift', x: 516, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('time-rift');
    showDialogue([
      { speaker: 'レオン', text: '時環が、世界の外側を示している……ここはどの時代にも属さない場所だ。' },
      { speaker: 'セリア', text: '足元に地面があるのに、空には星も太陽もない。時間そのものの中にいるみたい。' },
      { speaker: 'グラン', text: '前方に人影が見える。まずは話を聞こう。' }
    ]);
  } else if (state.chapterStage === 28 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'collapsed', x: 414, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('collapsed');
    showDialogue([
      { speaker: 'レオン', text: '時環が映し出したのは、崩壊した未来……街が瓦礫に埋もれている。' },
      { speaker: 'セリア', text: 'でも、遠くに灯りが見える。まだ誰かが生きているわ。' },
      { speaker: 'グラン', text: '急ごう。あの灯りを守っている人たちがいるはずだ。' }
    ]);
  } else if (state.chapterStage === 20 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'civilization', x: 316, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('civilization');
    showDialogue([
      { speaker: 'レオン', text: '水源を取り戻したことで、時環の光が別の時代を示している。次は、失われた文明の時代だ。' },
      { speaker: 'セリア', text: '水路と機械の音が聞こえる……ここには、時環を研究した人たちがいたのかもしれない。' },
      { speaker: 'グラン', text: '街の人に話を聞こう。リゼが何か知っているはずだ。' }
    ]);
  } else if (state.chapterStage === 14 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, mapId: 'primitive', x: 206, z: 14 };
    hero.position.set(state.x, 0, state.z);
    setMapTheme('primitive');
    showDialogue([
      { speaker: 'レオン', text: '王妃の記録が示した、最初の時代……ここが原始の世界か。' },
      { speaker: 'セリア', text: '空気も大地も、時環の光も違う。ずっと昔から、この場所に何かが眠っている気がする。' },
      { speaker: 'グラン', text: '遠くに集落が見える。まずは、あの人たちに話を聞こう。' }
    ]);
  } else if (nearestVillager()) {
    const person = nearestVillager()!;
    const index = villagers.indexOf(person);
    showDialogue([{ speaker: villagerNames[index] ?? '村人', text: villagerDialogue[index] ?? 'この村に、また穏やかな時間が戻りますように。' }]);
  } else {
    const target = ['村長の近くまで移動して「話す」を押そう', '森の青白い結晶まで移動して「調べる」を押そう', '遺跡の紫色の結晶まで移動して「調べる」を押そう', '南の道にいるリゼまで移動して「話す」を押そう', '東の王城前にいる王に会おう', '王都の鍛冶場にいるグランに会おう', '時環の前で3人の力を試そう', '時環を調べて次の時代へ進もう', '時環の向こうへ進もう'][state.chapterStage];
    showMessage(target ?? 'この場所には、まだ調べられるものはない。');
  }
  updateHud();
}
$('zoom-in').addEventListener('click', () => changeCameraZoom(-0.12));
$('zoom-out').addEventListener('click', () => changeCameraZoom(0.12));

document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((button) => {
  const direction = button.dataset.dir as Direction;
  const down = (event: Event) => {
    event.preventDefault();
    const pointer = event as PointerEvent;
    if (pointer.pointerType === 'mouse' && pointer.button !== 0) return;
    held.add(direction);
    button.classList.add('pressed');
    if (button.hasPointerCapture(pointer.pointerId) === false) {
      button.setPointerCapture(pointer.pointerId);
    }
  };
  const up = (event: Event) => {
    event.preventDefault();
    held.delete(direction);
    button.classList.remove('pressed');
    const pointer = event as PointerEvent;
    if (button.hasPointerCapture(pointer.pointerId)) button.releasePointerCapture(pointer.pointerId);
  };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('lostpointercapture', up);
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (!$('opening').hidden && (key === ' ' || key === 'e' || key === 'enter')) {
    event.preventDefault();
    advanceOpening();
    return;
  }
  if (!$('opening').hidden) return;
  keys.add(key);
  if (key === ' ' || key === 'e' || key === 'enter') {
    event.preventDefault();
    if (activeDialogue) advanceDialogueView();
    else interact();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
function releaseAllControls() {
  setRunEnabled(false);
  held.clear();
  keys.clear();
  document.querySelectorAll<HTMLButtonElement>('[data-dir].pressed').forEach((button) => button.classList.remove('pressed'));
}
window.addEventListener('blur', releaseAllControls);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseAllControls();
});
$('interact').addEventListener('click', interact);
$('dialogue-next').addEventListener('click', advanceDialogueView);
$('opening-next').addEventListener('click', advanceOpening);
function animatePartyAction(action: 'leon' | 'seria' | 'gran' | 'combo' | 'rize' | 'gear' | 'zelevan') {
  const actor = action === 'leon' ? hero : action === 'seria' ? seria : action === 'gran' ? gran : action === 'rize' ? rize : action === 'gear' ? gear : action === 'zelevan' ? zelevan : hero;
  const motion = action === 'leon' || action === 'rize' ? 'slash' : action === 'seria' || action === 'gear' ? 'heal' : action === 'gran' || action === 'zelevan' ? 'guard' : 'combo';
  battleMotions.push({ actor, action: motion, elapsed: 0, duration: motion === 'combo' ? 0.9 : 0.62, origin: actor.position.clone() });
  const animator = actor.userData.animator as CharacterAnimationController | undefined;
  animator?.play('attack');
  if (action === 'combo') {
    for (const companion of [seria, gran]) {
      const companionAnimator = companion.userData.animator as CharacterAnimationController | undefined;
      companionAnimator?.play('attack');
    }
    battleMotions.push({ actor: seria, action: 'combo', elapsed: 0, duration: 0.9, origin: seria.position.clone() });
    battleMotions.push({ actor: gran, action: 'combo', elapsed: 0, duration: 0.9, origin: gran.position.clone() });
  }
}
function finishBattle() {
  if (enemyHp > 0) return false;
  forestBattle = false;
  getActiveEnemy().visible = false;
  $('battle-action').hidden = true;
  $('seria-skill').hidden = true;
  $('gran-skill').hidden = true;
  $('combo-skill').hidden = true;
  $('rize-skill').hidden = true;
  $('gear-skill').hidden = true;
  $('zelevan-skill').hidden = true;
  $('enemy-status').hidden = true;
  if (battlePurpose === 'forest') {
    state = { ...state, chapterStage: 2, memory: 1 };
    showMessage('時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。');
  } else if (battlePurpose === 'party-trial') {
    state = { ...state, chapterStage: 7, memory: 4 };
    showDialogue([
      { speaker: 'グラン', text: '今の連携、見事だった。これなら時環の向こうでも戦える。' },
      { speaker: 'セリア', text: '三人の力が重なった時、時環が応えてくれたみたい。' },
      { speaker: 'レオン', text: 'ああ。ここからが本当の旅の始まりだ。行こう！' }
    ]);
  } else if (battlePurpose === 'spring-guardian') {
    state = { ...state, chapterStage: 18 };
    showDialogue([
      { speaker: 'アシャ', text: 'やった！ 泉を縛っていた腐蝕の根が弱まっている。あとは水源の核を起こすだけだ。' },
      { speaker: 'セリア', text: 'この力……王妃の記録にあった時空エネルギーと同じ響きがする。' },
      { speaker: 'レオン', text: 'ここが時環の起点なのかもしれない。泉の核を調べよう。' }
    ]);
  } else if (battlePurpose === 'archive-guardian') {
    state = { ...state, chapterStage: 26 };
    showDialogue([
      { speaker: 'リゼ', text: 'やった！ 中央制御機が停止した。これならアーカイブの記録を復元できる。' },
      { speaker: 'レオン', text: 'この記録が、時環の始まりを知る手がかりになるはずだ。' },
      { speaker: 'セリア', text: '王妃の時代より、もっと古い……同じ光が、ここにも残っている。' }
    ]);
  } else if (battlePurpose === 'collapsed-guardian') {
    state = { ...state, chapterStage: 34 };
    showDialogue([
      { speaker: 'ギア', text: '制御兵器、停止。中央発電機への安全経路を確保した。' },
      { speaker: 'レオン', text: 'これで避難所の電力を取り戻せる。ギア、発電機まで案内してくれ。' },
      { speaker: 'ギア', text: '了解。だが、この警告記録を見てほしい。時環の暴走は、まだ未来で起きていない。' }
    ]);
  } else if (battlePurpose === 'rift-warden') {
    state = { ...state, chapterStage: 42 };
    showDialogue([
      { speaker: 'ゼレヴァン', text: '番人が消えた……これで時核に触れられる。' },
      { speaker: 'レオン', text: '君は最初から、この裂け目のことを知っていたんだな。' },
      { speaker: 'ゼレヴァン', text: '知っていた。だが、未来を変えるには、君たち自身が選ぶ必要があった。' }
    ]);
  } else if (battlePurpose === 'orbital-sentinel') {
    state = { ...state, chapterStage: 49 };
    showDialogue([
      { speaker: 'ORA', text: '軌道センチネル停止。中央メモリーコアへの接続を許可します。' },
      { speaker: 'リゼ', text: 'よし、コアのロックが外れた。ここから記録を復元できる。' },
      { speaker: 'レオン', text: 'コンダクターの正体につながる記録を見つけよう。' }
    ]);
  } else if (battlePurpose === 'oath-guardian') {
    state = { ...state, chapterStage: 58 };
    showDialogue([
      { speaker: '王妃の記憶', text: '守護者を退けたのですね。これで、最後の誓約をあなたたちに託せます。' },
      { speaker: 'セリア', text: 'この声……私のペンダントが、ずっと共鳴している。' },
      { speaker: 'レオン', text: '王妃の記憶を最後まで聞こう。' }
    ]);
  } else if (battlePurpose === 'conductor-herald') {
    state = { ...state, chapterStage: 65 };
    showDialogue([
      { speaker: 'セリアの記憶', text: '使徒が消えた……これで、重なった時代の中心に触れられる。' },
      { speaker: 'ゼレヴァン', text: 'コンダクターは、最初の時環が生まれた場所で全時代を収束させようとしている。' },
      { speaker: 'レオン', text: '最後の時環へ行く前に、この記憶を確かめよう。' }
    ]);
  } else {
    state = { ...state, chapterStage: 12 };
    showDialogue([
      { speaker: 'グラン', text: '守護者が崩れた……王妃の記録結晶が姿を現したぞ。' },
      { speaker: 'レオン', text: '王妃は何を封じたんだ？ 記録を確かめよう。' },
      { speaker: 'セリア', text: 'この遺跡に残された声を、最後まで聞き届けたい。' }
    ]);
  }
  updateHud();
  return true;
}
function performPartyAction(action: 'leon' | 'seria' | 'gran' | 'combo' | 'rize' | 'gear' | 'zelevan') {
  if (!forestBattle) return;
  const costs = { leon: 8, seria: 10, gran: 8, combo: 14, rize: 6, gear: 6, zelevan: 10 };
  const result = useSkill(state, costs[action]);
  if (!result.ok) {
    showMessage(`MPが足りない！ 必要MP：${costs[action]}`);
    return;
  }
  state = result.state;
  const currentIntent = getEnemyIntent(battleTurn);
  const enemy = getActiveEnemy();
  animatePartyAction(action);
  let damage = 0;
  let message = '';
  if (action === 'leon') {
    damage = 42;
    message = 'レオンの「蒼閃斬」！';
  } else if (action === 'seria') {
    state = healPlayer(state, 24);
    damage = 0;
    message = 'セリアの「やすらぎ」！ レオンのHPを回復した。';
  } else if (action === 'gran') {
    damage = 25;
    message = 'グランの「守りの一撃」！';
  } else if (action === 'rize') {
    damage = 50;
    message = 'リゼの「電磁パルス」！ 記録端末の技術を応用した電撃を放つ！';
  } else if (action === 'gear') {
    state = healPlayer(state, 20);
    damage = 32;
    message = 'ギアの「修復パルス」！ レオンのHPを20回復し、敵の機構を乱した！';
  } else if (action === 'zelevan') {
    damage = 70;
    message = 'ゼレヴァンの「時縛」！ 時間を止め、敵の行動を封じた！';
  } else {
    damage = 110;
    message = '3人の「時環連携」！ 三つの力が重なり、強烈な一撃を放った！';
  }
  enemyHp = Math.max(0, enemyHp - damage);
  if (battlePurpose === 'conductor-herald') {
    const ratio = enemyHp / enemyMaxHp;
    heraldCoreMaterial.emissive.set(ratio > 0.55 ? '#c36edc' : ratio > 0.25 ? '#e28b9c' : '#72d9ee');
    heraldCoreMaterial.emissiveIntensity = ratio > 0.55 ? 1.7 : ratio > 0.25 ? 2.0 : 2.4;
  }
  if (damage > 0) spawnHitEffect();
  enemy.rotation.y += 0.28;
  if (finishBattle()) return;

  const enemyTurn = resolveEnemyIntent(currentIntent, {
    guarded: action === 'gran',
    interrupted: action === 'combo' || action === 'zelevan'
  });
  if (enemyTurn.damage > 0) {
    state = { ...state, hp: Math.max(1, state.hp - enemyTurn.damage) };
    battleMotions.push({ actor: hero, action: 'hurt', elapsed: 0, duration: 0.38, origin: hero.position.clone() });
    enemyLunge = 1;
    enemyLungeOrigin = enemy.position.clone();
  }
  battleTurn += 1;
  updateEnemyHud();
  updateHud();
  const enemyResult = enemyTurn.damage > 0
    ? `${enemyTurn.message}（HP -${enemyTurn.damage}）`
    : enemyTurn.message;
  showMessage(`${message} ${enemyResult}`);
}
$('battle-action').addEventListener('click', () => performPartyAction('leon'));
$('seria-skill').addEventListener('click', () => performPartyAction('seria'));
$('gran-skill').addEventListener('click', () => performPartyAction('gran'));
$('combo-skill').addEventListener('click', () => performPartyAction('combo'));
$('rize-skill').addEventListener('click', () => performPartyAction('rize'));
$('gear-skill').addEventListener('click', () => performPartyAction('gear'));
$('zelevan-skill').addEventListener('click', () => performPartyAction('zelevan'));
function saveGame(showFeedback = false) {
  try {
    localStorage.setItem('refrain-ch1', serializeState({ ...state, dialogueOpen: false }));
    if (showFeedback) showMessage('冒険の記録を保存しました');
    return true;
  } catch {
    if (showFeedback) showMessage('保存できませんでした。端末の空き容量を確認してください');
    return false;
  }
}
$('save').addEventListener('click', () => saveGame(true));
// Preserve progress if Safari is closed, backgrounded, or the page is reloaded.
window.addEventListener('pagehide', () => saveGame());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame();
});
let autosaveElapsed = 0;
$('load').addEventListener('click', () => {
  const raw = localStorage.getItem('refrain-ch1');
  if (!raw) {
    showMessage('セーブデータがありません');
    return;
  }
  try {
    state = { ...deserializeState(raw), dialogueOpen: false };
    setMapTheme(state.mapId);
    activeDialogue = null;
    renderDialogue();
    hero.position.set(state.x, 0, state.z);
    updateHud();
    showMessage('冒険の記録を読み込みました');
  } catch {
    showMessage('セーブデータを読み込めませんでした');
  }
});

const clock = new THREE.Clock();
const personIndexGesture = (person: (typeof villagers)[number], armIndex: number, now: number) => {
  const wave = Math.sin(now * 2.2 + person.phase);
  switch (villagers.indexOf(person)) {
    case 1: // Herbalist: keeps one hand near the long gathering staff.
      return { x: armIndex === 1 ? -0.1 + wave * 0.06 : 0, z: armIndex === 1 ? 0.06 : 0 };
    case 2: // Tinkerer: alternates small, precise tool-adjustment movements.
      return { x: -0.08 + Math.max(0, wave) * 0.12, z: (armIndex === 0 ? -1 : 1) * 0.045 };
    case 3: // Apothecary: carefully checks the hanging medicine vials.
      return { x: armIndex === 1 ? -0.12 + wave * 0.08 : 0, z: armIndex === 1 ? 0.08 : 0 };
    case 4: // Blacksmith: a measured hammering motion.
      return { x: armIndex === 0 ? -0.18 + Math.max(0, wave) * 0.42 : 0, z: 0 };
    case 5: // Farmer: a gentle carrying and tending motion.
      return { x: -0.1 + wave * 0.07, z: (armIndex === 0 ? -1 : 1) * 0.055 };
    case 6: // Scholar: periodically raises the book to read.
      return { x: armIndex === 0 ? -0.22 + Math.max(0, wave) * 0.12 : 0, z: 0 };
    case 7: // Guard: one hand rests near the spear and shield.
      return { x: armIndex === 0 ? -0.16 : 0, z: armIndex === 0 ? -0.06 : 0 };
    default:
      return { x: 0, z: 0 };
  }
};

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  autosaveElapsed += delta;
  if (autosaveElapsed >= 30) {
    saveGame();
    autosaveElapsed = 0;
  }
  for (let i = battleMotions.length - 1; i >= 0; i -= 1) {
    const motion = battleMotions[i];
    motion.elapsed += delta;
    const progress = Math.min(1, motion.elapsed / motion.duration);
    const pulse = Math.sin(progress * Math.PI);
    const arms = motion.actor.userData.walkArms as THREE.Group[] | undefined;
    const legs = motion.actor.userData.walkLegs as THREE.Group[] | undefined;
    if (motion.action === 'slash') {
      motion.actor.position.x = motion.origin.x - pulse * 0.55;
      if (arms?.[0]) arms[0].rotation.x = 0.35 * pulse;
      if (arms?.[1]) arms[1].rotation.x = -1.9 * pulse;
    } else if (motion.action === 'heal') {
      if (arms?.[0]) arms[0].rotation.x = -2.25 * pulse;
      if (arms?.[1]) arms[1].rotation.x = -2.25 * pulse;
      motion.actor.position.y = pulse * 0.18;
    } else if (motion.action === 'guard') {
      if (arms?.[0]) arms[0].rotation.x = -1.55 * pulse;
      if (arms?.[1]) arms[1].rotation.x = -1.1 * pulse;
      motion.actor.position.z = motion.origin.z - pulse * 0.2;
    } else if (motion.action === 'combo') {
      if (arms?.[0]) arms[0].rotation.x = -2.1 * pulse;
      if (arms?.[1]) arms[1].rotation.x = -2.1 * pulse;
      motion.actor.position.y = pulse * 0.24;
    } else if (motion.action === 'hurt') {
      motion.actor.position.x = motion.origin.x + Math.sin(progress * Math.PI * 3) * 0.12;
    }
    if (progress >= 1) {
      motion.actor.position.copy(motion.origin);
      motion.actor.position.y = motion.origin.y;
      if (arms) arms.forEach((arm) => { arm.rotation.x = 0; arm.rotation.z = 0; });
      if (legs) legs.forEach((leg) => { leg.rotation.x = 0; });
      battleMotions.splice(i, 1);
    }
  }
  if (enemyLunge > 0 && enemyLungeOrigin) {
    enemyLunge = Math.max(0, enemyLunge - delta * 2.8);
    const lungeProgress = 1 - enemyLunge;
    const enemy = getActiveEnemy();
    enemy.position.lerpVectors(enemyLungeOrigin, enemyLungeOrigin.clone().add(new THREE.Vector3(0, 0, 0.7)), Math.sin(lungeProgress * Math.PI));
    if (enemyLunge === 0) {
      enemy.position.copy(enemyLungeOrigin);
      enemyLungeOrigin = null;
    }
  }
  for (let i = hitEffects.length - 1; i >= 0; i -= 1) {
    const effect = hitEffects[i];
    effect.age += delta;
    const progress = Math.min(1, effect.age / effect.duration);
    effect.group.scale.setScalar(0.72 + progress * 0.75);
    effect.group.rotation.z += delta * 1.8;
    effect.materials.forEach((mat) => {
      if ('opacity' in mat) (mat as THREE.Material & { opacity: number }).opacity = 1 - progress;
    });
    if (progress >= 1) {
      scene.remove(effect.group);
      effect.group.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose();
      });
      effect.materials.forEach((mat) => mat.dispose());
      hitEffects.splice(i, 1);
    }
  }
  let direction: Direction | undefined;
  if (held.has('up') || keys.has('w') || keys.has('arrowup')) direction = 'up';
  else if (held.has('down') || keys.has('s') || keys.has('arrowdown')) direction = 'down';
  else if (held.has('left') || keys.has('a') || keys.has('arrowleft')) direction = 'left';
  else if (held.has('right') || keys.has('d') || keys.has('arrowright')) direction = 'right';
  let isWalking = false;
  if (direction && !forestBattle && !activeDialogue) {
    const running = runEnabled || keys.has('shift');
    const proposed = movePlayer(state, direction, delta, running ? 8.0 : 5.2);
    // Resolve each axis independently so the player can slide along walls.
    const nextX = isBlocked(proposed.x, state.z) ? state.x : proposed.x;
    const nextZ = isBlocked(nextX, proposed.z) ? state.z : proposed.z;
    state = { ...state, x: nextX, z: nextZ };
    isWalking = Math.abs(state.x - hero.position.x) + Math.abs(state.z - hero.position.z) > 0.0001;
    hero.position.set(state.x, isWalking ? Math.abs(Math.sin(time * 11)) * 0.045 : 0, state.z);
    hero.rotation.y = ({ up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 })[direction];
  } else if (!battleMotions.some((motion) => motion.actor === hero)) {
    hero.position.y = 0;
  }
  residentMixers.forEach((mixer) => mixer.update(delta));
  updateInteractLabel();
  updateInterior();
  // One reusable locomotion component drives every visible party member.
  // Followers are animated from their actual world-space movement, not the
  // protagonist's input, so they naturally ease in/out as they catch up.
  for (const actor of [hero, seria, rize, gran, gear, asha, zelevan]) {
    if (!actor.visible) continue;
    ensurePartyAsset(actor);
    const animator = actor.userData.animator as CharacterAnimationController | undefined;
    if (animator) animator.update(delta);
    else if (!battleMotions.some((motion) => motion.actor === actor)) updateCharacterLocomotion(actor, delta);
  }
  const activeHouse = activeInterior
    ? houses[houseInteriors.indexOf(activeInterior)]
    : undefined;
  houses.forEach((house) => {
    // Remove the opaque shell from view while inside; the separate furnished room remains visible.
    house.visible = house !== activeHouse;
  });
  const cameraOffset = activeInterior
    ? new THREE.Vector3(0, 7.2, 6.0).multiplyScalar(cameraZoom)
    : new THREE.Vector3(4.5, 5.4, 7.6).multiplyScalar(cameraZoom);
  const desiredCamera = hero.position.clone().add(cameraOffset);
  camera.position.lerp(desiredCamera, 1 - Math.pow(0.001, delta));
  const lookTarget = activeInterior
    ? new THREE.Vector3(activeInterior.x, 0.7, activeInterior.z)
    : hero.position.clone().add(new THREE.Vector3(0, 1, -1.8));
  camera.lookAt(lookTarget);
  portal.rotation.y = Math.sin(time * 0.35) * 0.13;
  primitivePortal.rotation.y = Math.sin(time * 0.42) * 0.1;
  cityPortal.rotation.y = Math.sin(time * 0.38) * 0.1;
  waterwheel.rotation.z = time * 0.72;
  observatory.rotation.y = Math.sin(time * 0.18) * 0.035;
  archiveCore.rotation.y = time * 0.22;
  collapsedPortal.rotation.y = Math.sin(time * 0.4) * 0.1;
  powerCellActors.forEach((cell, index) => {
    cell.cell.rotation.y += delta * (0.52 + index * 0.11);
    cell.cell.position.y = 2.08 + Math.sin(time * 1.75 + index * 1.3) * 0.07;
  });
  generatorCore.rotation.y = time * 0.18;
  if (collapsedGuardian.visible) {
    machineTorso.rotation.z = -0.06 + Math.sin(time * 2.2) * 0.035;
    collapsedGuardian.rotation.y = Math.sin(time * 0.62) * 0.07;
  }
  riftClockwork.rotation.y = time * 0.16;
  riftPortal.rotation.y = Math.sin(time * 0.44) * 0.1;
  riftAnchors.forEach((anchor, index) => {
    anchor.crystal.rotation.y += delta * (0.5 + index * 0.13);
    anchor.crystal.position.y = 2.55 + Math.sin(time * 1.6 + index * 1.3) * 0.09;
  });
  timeCore.rotation.y = time * 0.3;
  if (riftWarden.visible) {
    wardenCore.rotation.y += delta * 0.9;
    wardenCore.position.y = 2.2 + Math.sin(time * 2.1) * 0.12;
    riftWarden.rotation.y = Math.sin(time * 0.58) * 0.07;
  }
  queenPortal.rotation.y = Math.sin(time * 0.36) * 0.08;
  queenEcho.position.y = Math.sin(time * 1.3) * 0.06;
  queenSeals.forEach((seal, index) => {
    seal.crystal.rotation.y += delta * (0.46 + index * 0.12);
    seal.crystal.position.y = 2.0 + Math.sin(time * 1.6 + index * 1.2) * 0.06;
  });
  queenMemory.rotation.y = time * 0.18;
  if (oathGuardian.visible) {
    oathBody.rotation.z = Math.sin(time * 1.9) * 0.025;
    oathGuardian.rotation.y = Math.sin(time * 0.54) * 0.06;
  }
  convergencePortal.rotation.y = Math.sin(time * 0.4) * 0.1;
  celiaEcho.position.y = Math.sin(time * 1.45 + 0.5) * 0.06;
  convergenceFragments.forEach((fragment, index) => {
    fragment.crystal.rotation.y += delta * (0.55 + index * 0.12);
    fragment.crystal.position.y = 1.8 + Math.sin(time * 1.7 + index * 1.2) * 0.07;
  });
  convergenceCore.rotation.y = time * 0.24;
  if (conductorHerald.visible) {
    heraldCore.rotation.y += delta * 0.8;
    heraldCore.position.y = 2.25 + Math.sin(time * 2.2) * 0.13;
    heraldShards.forEach((shard, index) => {
      const angle = time * (0.7 + index * 0.04) + index * Math.PI * 2 / heraldShards.length;
      shard.position.set(Math.cos(angle) * 1.75, 2.0 + Math.sin(angle * 2) * 0.72, Math.sin(angle) * 1.75);
      shard.rotation.x += delta * (0.7 + index * 0.08);
      shard.rotation.y += delta * (0.9 + index * 0.06);
    });
    conductorHerald.rotation.y = Math.sin(time * 0.65) * 0.08;
  }
  archiveRelays.forEach((relay, index) => {
    relay.crystal.rotation.y += delta * (0.5 + index * 0.12);
    relay.crystal.position.y = 2.1 + Math.sin(time * 1.8 + index * 1.4) * 0.07;
  });
  if (archiveGuardian.visible) {
    archiveTorso.rotation.z = Math.sin(time * 2.1) * 0.035;
    archiveGuardian.rotation.y = Math.sin(time * 0.66) * 0.065;
  }
  waterRunestones.forEach((rune, index) => {
    rune.crystal.rotation.y += delta * (0.55 + index * 0.12);
    rune.crystal.position.y = 1.98 + Math.sin(time * 1.7 + index * 1.6) * 0.08;
  });
  if (springGuardian.visible) {
    guardianBody.rotation.z = Math.sin(time * 2.4) * 0.045;
    springGuardian.rotation.y = Math.sin(time * 0.72) * 0.08;
  }
  if (forestBeast.visible) {
    forestBeast.position.y = Math.abs(Math.sin(time * 2.6)) * 0.12;
    beastBody.rotation.z = Math.sin(time * 1.7) * 0.04;
  }
  portalParticles.forEach((particle, index) => {
    const angle = index * Math.PI * 2 / portalParticles.length;
    particle.position.y = 3 + Math.sin(time * 1.8 + angle) * 2.1;
  });
  [forestMarker, ruinMarker].forEach((marker, index) => {
    marker.crystal.rotation.y += delta * (1 + index * 0.2);
    marker.crystal.position.y = 1.65 + Math.sin(time * 2 + index) * 0.16;
    marker.ring.rotation.z += delta * 0.3;
  });
  villagers.forEach((person) => {
    person.group.position.x = person.homeX + Math.sin(time * 0.34 + person.phase) * 0.28;
    person.group.position.z = person.homeZ + Math.cos(time * 0.29 + person.phase) * 0.22;
    const idle = time * 0.72 + person.phase;
    person.group.position.y = Math.abs(Math.sin(time * 1.7 + person.phase)) * 0.025;
    person.group.rotation.y += Math.sin(time * 0.23 + person.phase) * delta * 0.12;
    // Subtle, offset gestures keep the residents from looking like frozen statues.
    person.idleArms.forEach((arm, armIndex) => {
      const baseGesture = Math.sin(idle + armIndex * Math.PI) * 0.055;
      // Profession-specific loops: hammering, carrying, reading and keeping watch.
      const gesture = personIndexGesture(person, armIndex, time);
      arm.rotation.x = baseGesture + gesture.x;
      arm.rotation.z = (armIndex === 0 ? -1 : 1) * (0.025 + Math.sin(idle * 0.6 + person.phase) * 0.018) + gesture.z;
    });
    person.idleLegs.forEach((leg, legIndex) => {
      leg.rotation.x = Math.sin(idle * 0.45 + legIndex * Math.PI) * 0.012;
    });
  });
  birds.forEach((bird, index) => {
    const phase = time * 0.32 + index * 1.25;
    bird.position.x = Math.sin(phase) * 10;
    bird.position.y = 9 + Math.sin(phase * 2) * 0.7;
    bird.position.z = -7 + Math.cos(phase) * 5;
    bird.rotation.y = Math.atan2(Math.cos(phase), -Math.sin(phase));
    bird.children.slice(1).forEach((wing, wingIndex) => { wing.rotation.z = (wingIndex === 0 ? -1 : 1) * (0.2 + Math.sin(time * 8 + index) * 0.48); });
  });
  elder.position.y = Math.sin(time * 1.5) * 0.025;
  const granMotionActive = battleMotions.some((motion) => motion.actor === gran);
  const seriaMotionActive = battleMotions.some((motion) => motion.actor === seria);
  if (gran.visible && !granMotionActive) {
    const granTargetData = getFollowerTarget(hero.position, hero.rotation.y, [-1.05, 0, -1.55]);
    const granTarget = new THREE.Vector3(granTargetData.x, granTargetData.y, granTargetData.z);
    gran.position.lerp(granTarget, 1 - Math.pow(0.0008, delta));
    gran.position.y = Math.abs(Math.sin(time * 1.45 + 1.1)) * 0.02;
    gran.rotation.y = hero.rotation.y;
  }
  if (seria.visible && !seriaMotionActive) {
    const companionTargetData = getFollowerTarget(hero.position, hero.rotation.y, [0.95, 0, -1.65]);
    const companionTarget = new THREE.Vector3(companionTargetData.x, companionTargetData.y, companionTargetData.z);
    seria.position.lerp(companionTarget, 1 - Math.pow(0.0005, delta));
    seria.position.y = Math.abs(Math.sin(time * 1.7 + 0.8)) * 0.025;
    // Party members travel in the same direction as the protagonist instead of
    // staring at the protagonist's previous world position.
    seria.rotation.y = hero.rotation.y;
  }
  const ashaMotionActive = battleMotions.some((motion) => motion.actor === asha);
  if (asha.visible && state.chapterStage >= 16 && !ashaMotionActive) {
    const ashaTargetData = getFollowerTarget(hero.position, hero.rotation.y, [-1.05, 0, -2.55]);
    const ashaTarget = new THREE.Vector3(ashaTargetData.x, ashaTargetData.y, ashaTargetData.z);
    asha.position.lerp(ashaTarget, 1 - Math.pow(0.0007, delta));
    asha.position.y = Math.abs(Math.sin(time * 1.9 + 1.4)) * 0.025;
    asha.rotation.y = hero.rotation.y;
  }
  const rizeMotionActive = battleMotions.some((motion) => motion.actor === rize);
  if (rize.visible && state.chapterStage >= 23 && !rizeMotionActive) {
    const rizeTargetData = getFollowerTarget(hero.position, hero.rotation.y, [1.75, 0, -3.05]);
    const rizeTarget = new THREE.Vector3(rizeTargetData.x, rizeTargetData.y, rizeTargetData.z);
    rize.position.lerp(rizeTarget, 1 - Math.pow(0.00065, delta));
    rize.position.y = Math.abs(Math.sin(time * 1.55 + 2.0)) * 0.022;
    rize.rotation.y = hero.rotation.y;
  }
  const gearMotionActive = battleMotions.some((motion) => motion.actor === gear);
  if (gear.visible && state.chapterStage >= 31 && !gearMotionActive) {
    const gearTargetData = getFollowerTarget(hero.position, hero.rotation.y, [0.15, 0, -4.15]);
    const gearTarget = new THREE.Vector3(gearTargetData.x, gearTargetData.y, gearTargetData.z);
    gear.position.lerp(gearTarget, 1 - Math.pow(0.00055, delta));
    gear.position.y = Math.abs(Math.sin(time * 1.3 + 0.7)) * 0.018;
    gear.rotation.y = hero.rotation.y;
  }
  const zelevanMotionActive = battleMotions.some((motion) => motion.actor === zelevan);
  if (zelevan.visible && state.chapterStage >= 39 && !zelevanMotionActive) {
    const zelevanTargetData = getFollowerTarget(hero.position, hero.rotation.y, [-1.75, 0, -4.55]);
    const zelevanTarget = new THREE.Vector3(zelevanTargetData.x, zelevanTargetData.y, zelevanTargetData.z);
    zelevan.position.lerp(zelevanTarget, 1 - Math.pow(0.0006, delta));
    zelevan.position.y = Math.abs(Math.sin(time * 1.1 + 1.1)) * 0.02;
    zelevan.rotation.y = hero.rotation.y;
  }
  if (forestBattle) {
    getActiveEnemy().position.y = 0.035 + Math.abs(Math.sin(time * 2.2)) * 0.045;
  } else if (forestBeast.visible) {
    forestBeast.position.y = Math.sin(time * 1.6) * 0.025;
  }
  if (ruinGuardian.visible && !forestBattle) ruinGuardian.rotation.y = Math.sin(time * 0.8) * 0.025;
  rize.position.y = Math.sin(time * 1.8) * 0.04;
  gear.position.y = gear.visible ? Math.sin(time * 1.4) * 0.035 : 0;
  asha.position.y = asha.visible ? Math.abs(Math.sin(time * 1.9)) * 0.018 : 0;
  zelevan.position.y = zelevan.visible ? Math.sin(time * 1.1) * 0.06 : 0;
  renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(renderPixelRatio);
});
boot.remove();
$('hud').hidden = true;
$('opening').hidden = false;
renderOpening();
updateHud();
renderer.setAnimationLoop(animate);

renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  renderer.setAnimationLoop(null);
  showMessage('3D描画が一時停止しました。端末の状態を確認しています。');
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  renderer.setAnimationLoop(animate);
  showMessage('3D描画を再開しました。');
});
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return; // Keep the page intact when Safari enters the back-forward cache.
  renderer.setAnimationLoop(null);
  residentMixers.forEach((mixer) => {
    mixer.stopAllAction();
    mixer.uncacheRoot(mixer.getRoot());
  });
  for (const [, actor] of partyAssetActors) disposeCharacter(actor);
  for (const person of villagers) disposeCharacter(person.group);
  disposeCharacter(elder);
  disposeCharacter(king);
  renderer.dispose();
});
