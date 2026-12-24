import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import { addEpicWorldBackdrop } from './game/epic-world';
import { INITIAL_STATE, movePlayer, serializeState, deserializeState, type Direction, type GameState } from './game/state';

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

const ground = addMesh(new THREE.PlaneGeometry(140, 140), material('#78936b'), 0, -0.13, 0);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

const roadCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, -0.04, 20),
  new THREE.Vector3(1, -0.04, 10),
  new THREE.Vector3(0, -0.04, 2),
  new THREE.Vector3(-2, -0.04, -5),
  new THREE.Vector3(-8, -0.04, -12),
  new THREE.Vector3(-4, -0.04, -20),
  new THREE.Vector3(0, -0.04, -29)
]);
addMesh(new THREE.TubeGeometry(roadCurve, 100, 2.05, 9, false), material('#c9b58e'), 0, 0, 0).castShadow = false;

function addTree(x: number, z: number, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  scene.add(group);
  addMesh(new THREE.CylinderGeometry(0.19, 0.3, 2.0, 9), material('#67472f'), 0, 1, 0, group);
  const greens = ['#315b45', '#3d704d', '#54845a'];
  for (let i = 0; i < 3; i += 1) {
    const crown = addMesh(new THREE.IcosahedronGeometry(1.12 - i * 0.12, 1), material(greens[i]), 0, 2 + i * 0.52, 0, group);
    crown.scale.set(1.04, 0.95, 1);
  }
}
for (let i = 0; i < 42; i += 1) {
  const angle = i * 2.399;
  const radius = 18 + (i % 6) * 1.4;
  addTree(Math.cos(angle) * radius, Math.sin(angle) * radius - 4, 0.82 + (i % 3) * 0.13);
}
[[-16, -15], [15, -13], [-18, 5], [18, 7], [-13, 18], [13, 19]].forEach(([x, z]) => addTree(x, z, 1.18));

const houseFallbacks: THREE.Group[] = [];
function addHouse(x: number, z: number, wallColor: string, roofColor: string, rotation: number) {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = rotation;
  scene.add(house);
  addBox(0, 1.2, 0, 5, 2.4, 4.2, wallColor, house);
  const roof = addMesh(new THREE.ConeGeometry(3.8, 2.1, 4), material(roofColor), 0, 3.45, 0, house);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.86;
  addBox(0, 0.88, 2.12, 1.0, 1.75, 0.12, '#523b32', house);
  for (const wx of [-1.55, 1.55]) {
    addBox(wx, 1.5, 2.13, 0.72, 0.68, 0.1, '#8bc8d2', house);
    addBox(wx, 1.5, 2.2, 0.07, 0.72, 0.07, '#eadfbd', house);
    addBox(wx, 1.5, 2.2, 0.74, 0.07, 0.07, '#eadfbd', house);
  }
  addBox(0, 0.12, 2.5, 1.7, 0.16, 0.7, '#8b7257', house);
  houseFallbacks.push(house);
  return house;
}
addHouse(-10, -2, '#d7bc94', '#765047', -0.12);
addHouse(10, -5, '#b8c4ad', '#526d65', 0.18);
addHouse(-11, 9, '#c99f7d', '#76534b', 0.1);
addHouse(12, 10, '#d8c8a6', '#8a6848', -0.2);

// Real CC0 medieval architecture asset. Keep the lightweight blockout as a fallback
// so the scene remains playable if the external asset host is unavailable.
const gltfLoader = new GLTFLoader();
const medievalHouseUrl = 'https://cdn.mint.gg/owned-artifacts/dcb8656470e200a74e52f6e1a17f2910dd2533ad0b958c2c44d8183d08058007';
void gltfLoader.loadAsync(medievalHouseUrl).then(({ scene: source }) => {
  const bounds = new THREE.Box3().setFromObject(source);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  const scale = 5.8 / Math.max(size.y, 0.001);
  source.scale.setScalar(scale);
  const centered = new THREE.Group();
  centered.add(source);
  const scaledBounds = new THREE.Box3().setFromObject(centered);
  centered.position.y -= scaledBounds.min.y;
  const placements = [
    { x: -10, z: -2, rotation: 0.0 },
    { x: 10, z: -5, rotation: Math.PI },
    { x: -11, z: 9, rotation: 0.2 },
    { x: 12, z: 10, rotation: -0.2 }
  ];
  for (const fallback of houseFallbacks) fallback.visible = false;
  for (const placement of placements) {
    const building = centered.clone(true);
    building.position.set(placement.x, 0, placement.z);
    building.rotation.y = placement.rotation;
    building.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        if (Array.isArray(object.material)) object.material.forEach((mat) => { mat.needsUpdate = true; });
        else object.material.needsUpdate = true;
      }
    });
    scene.add(building);
  }
}).catch((error: unknown) => {
  console.warn('CC0 medieval house asset could not be loaded; using fallback buildings.', error);
});

const fountain = new THREE.Group();
fountain.position.set(0, 0, -2);
scene.add(fountain);
addMesh(new THREE.CylinderGeometry(2.05, 2.25, 0.55, 32), material('#9daead'), 0, 0.3, 0, fountain);
const water = addMesh(new THREE.CylinderGeometry(1.72, 1.72, 0.12, 32), material('#50b8ca', 0.2, 0.25), 0, 0.64, 0, fountain);
addMesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 12), material('#a9b8b4'), 0, 1.1, 0, fountain);
addMesh(new THREE.SphereGeometry(0.27, 16, 12), material('#e4d4a5'), 0, 1.72, 0, fountain);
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

function makeCharacter(coat: string, hairColor: string, kind: 'hero' | 'elder' | 'girl') {
  const group = new THREE.Group();
  scene.add(group);
  addMesh(new THREE.CapsuleGeometry(0.34, 0.78, 5, 12), material(coat), 0, 1.1, 0, group);
  addMesh(new THREE.SphereGeometry(0.31, 20, 16), material('#e9bd9c'), 0, 1.98, 0, group);
  addMesh(new THREE.SphereGeometry(0.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), material(hairColor), 0, 2.14, 0, group);
  if (kind === 'hero') {
    const cape = addMesh(new THREE.ConeGeometry(0.55, 1.2, 7), material('#26364d'), 0, 0.8, -0.32, group);
    cape.rotation.x = -0.2;
    const sword = addMesh(new THREE.BoxGeometry(0.07, 0.88, 0.12), material('#d8e8ec', 0.2, 0.8), 0.48, 1.15, 0.12, group);
    sword.rotation.z = -0.22;
    addBox(0, 0.55, 0.1, 0.18, 0.45, 0.2, '#b58b52', group);
  } else if (kind === 'elder') {
    addMesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 12), material('#8a6546'), 0, 2.36, 0, group);
    addMesh(new THREE.CylinderGeometry(0.045, 0.06, 1.4, 8), material('#72563d'), 0.48, 0.7, 0.12, group);
  } else {
    addMesh(new THREE.TorusGeometry(0.37, 0.09, 8, 18), material('#75c7d0'), 0, 1.7, 0, group).rotation.x = Math.PI / 2;
  }
  return group;
}
const hero = makeCharacter('#426d9a', '#26384b', 'hero');
hero.position.set(state.x, 0, state.z);
const elder = makeCharacter('#9c805d', '#e2d0a9', 'elder');
elder.position.set(4, 0, -1);
const rize = makeCharacter('#8b6b9e', '#c9e6e6', 'girl');
rize.position.set(-1, 0, -26);
rize.visible = false;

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
const held = new Set<Direction>();
const keys = new Set<string>();

function updateHud() {
  $('hp').textContent = String(state.hp);
  $('mp').textContent = String(state.mp);
  $('memory').textContent = String(state.memory);
  $('objective').textContent = ['村長に話しかける', '森の記憶片を探す', '古代遺跡を調べる', '時環の少女を探す', '時環に触れる', '第1章クリア'][state.chapterStage];
  forestMarker.group.visible = state.chapterStage === 1;
  ruinMarker.group.visible = state.chapterStage === 2;
  rize.visible = state.chapterStage >= 3;
}
let messageTimer = 0;
function showMessage(message: string) {
  const element = $('message');
  element.textContent = message;
  element.classList.add('visible');
  window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => element.classList.remove('visible'), 4200);
}
function interact() {
  if (state.chapterStage === 0 && hero.position.distanceTo(elder.position) < 3.8) {
    state = { ...state, chapterStage: 1 };
    showMessage('村長「森の奥で時の流れが乱れている。青白い光を見つけたら触れてみなさい」');
  } else if (state.chapterStage === 1 && hero.position.distanceTo(forestPosition) < 3.8) {
    state = { ...state, chapterStage: 2, memory: 1 };
    showMessage('記憶片を手に入れた。遠い昔の誰かの声が胸に響く……');
  } else if (state.chapterStage === 2 && hero.position.distanceTo(ruinPosition) < 3.8) {
    state = { ...state, chapterStage: 3, memory: 2 };
    showMessage('遺跡の壁画が目を覚ます。「時環を守る者、約束の場所へ」');
  } else if (state.chapterStage === 3 && hero.position.distanceTo(rize.position) < 4.2) {
    state = { ...state, chapterStage: 4, memory: 3 };
    showMessage('リゼ「やっと会えた。あなたには、失われた時間が見えるのね」');
  } else if (state.chapterStage === 4 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, chapterStage: 5 };
    showMessage('時環がまばゆい光を放つ—— 第1章「時の目覚め」プロローグ達成！');
  } else {
    showMessage('目的地の光る目印に近づいて「調べる」を押そう');
  }
  updateHud();
}

document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((button) => {
  const direction = button.dataset.dir as Direction;
  const down = (event: Event) => {
    event.preventDefault();
    held.add(direction);
    button.classList.add('pressed');
  };
  const up = (event: Event) => {
    event.preventDefault();
    held.delete(direction);
    button.classList.remove('pressed');
  };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('lostpointercapture', up);
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === ' ' || key === 'e' || key === 'enter') {
    event.preventDefault();
    interact();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => {
  held.clear();
  keys.clear();
});
$('interact').addEventListener('click', interact);
$('save').addEventListener('click', () => {
  localStorage.setItem('refrain-ch1', serializeState(state));
  showMessage('冒険の記録を保存しました');
});
$('load').addEventListener('click', () => {
  const raw = localStorage.getItem('refrain-ch1');
  if (!raw) {
    showMessage('セーブデータがありません');
    return;
  }
  try {
    state = deserializeState(raw);
    hero.position.set(state.x, 0, state.z);
    updateHud();
    showMessage('冒険の記録を読み込みました');
  } catch {
    showMessage('セーブデータを読み込めませんでした');
  }
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  let direction: Direction | undefined;
  if (held.has('up') || keys.has('w') || keys.has('arrowup')) direction = 'up';
  else if (held.has('down') || keys.has('s') || keys.has('arrowdown')) direction = 'down';
  else if (held.has('left') || keys.has('a') || keys.has('arrowleft')) direction = 'left';
  else if (held.has('right') || keys.has('d') || keys.has('arrowright')) direction = 'right';
  if (direction) {
    state = movePlayer(state, direction, delta, 5.2);
    hero.position.set(state.x, Math.abs(Math.sin(time * 11)) * 0.045, state.z);
    hero.rotation.y = ({ up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 })[direction];
  }
  const desiredCamera = new THREE.Vector3(hero.position.x + 7, hero.position.y + 7.2, hero.position.z + 10);
  camera.position.lerp(desiredCamera, 1 - Math.pow(0.001, delta));
  camera.lookAt(hero.position.x, hero.position.y + 1, hero.position.z - 2);
  portal.rotation.y = Math.sin(time * 0.35) * 0.13;
  portalParticles.forEach((particle, index) => {
    const angle = index * Math.PI * 2 / portalParticles.length;
    particle.position.y = 3 + Math.sin(time * 1.8 + angle) * 2.1;
  });
  water.position.y = 0.64 + Math.sin(time * 1.7) * 0.025;
  [forestMarker, ruinMarker].forEach((marker, index) => {
    marker.crystal.rotation.y += delta * (1 + index * 0.2);
    marker.crystal.position.y = 1.65 + Math.sin(time * 2 + index) * 0.16;
    marker.ring.rotation.z += delta * 0.3;
  });
  elder.position.y = Math.sin(time * 1.5) * 0.025;
  rize.position.y = Math.sin(time * 1.8) * 0.04;
  renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(renderPixelRatio);
});
boot.remove();
$('hud').hidden = false;
updateHud();
animate();
