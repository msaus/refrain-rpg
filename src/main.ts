import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import { CharacterComponent, CHARACTER_DESIGNS, createPartyModel, type CharacterDesignId, updateCharacterLocomotion, ResidentMovementSpeedTracker, VILLAGER_APPEARANCES, CHARACTER_ASSETS_CONFIGURED, configureCharacterAssetLoaders, configureSharedCharacterKTX2Loader, filterAnimationClipForRig, configureCharacterSceneLifecycle, registerCharacterImageSourceCleanup, cloneCharacterMeshResources, cloneCharacterScene, disposeCharacterSourceAsset, disposeCharacterSourceAssets, releaseLateCharacterAssetIfDisposed, AnimationMixerOwner, CharacterBuildScope, disposeUncommittedCharacterModel, failCharacterLoading, getCharacterComponent, loadCharacterIntoGroup, loadStaticCharacterIntoGroup, type CharacterAnimationController, type CharacterMotion, getCharacterModelBounds, normalizeCharacterModel } from './game/character';
import { isBundledCharacterAsset, isStaticCharacterAsset } from './game/character-assets.generated';
import { getFollowerTarget } from './game/party';
import { AssetManager, disposeObject3DInstanceResources, disposeObject3DResources } from './game/asset-manager';
import { EnvironmentComponent } from './game/environment-component';
import { SceneLifecycle } from './game/scene-lifecycle';
import { INITIAL_STATE, movePlayer, deserializeState, type Direction, type GameState } from './game/state';
import { readGameSave, saveGameState } from './app/persistence/local-game-save';
import { applyBattleEncounterTurn, createBattleEncounterState, endBattleEncounter, startBattleEncounter } from './app/battle/battle-encounter';
import { type DialogueLine } from './game/dialogue';
import { DialogueSessionController } from './app/narrative/dialogue-session';
import { resolveHouseInteriorTransition } from './app/world/house-interior-session';
import { getEnemyIntent, getMonster, resolvePartyBattleTurn, type EnemyIntent } from './game/battle';
import {
  addEpicWorldBackdrop,
  addVillageProps,
  addRoyalTownStreetProps,
  createFoliageCanopy,
  createProceduralTreeMaterials,
  hasRenderableFoliageCanopy,
  normalizeTreeModel
} from './game/world';
import { getStaticModelBounds } from './game/model-bounds';
import { calculateGalleryCameraFraming } from './ui/character-gallery';
import { bindGameControls, type GameControlsState } from './ui/game-controls';
import { renderCharacterGalleryPanel } from './ui/character-gallery';
import { createNarrativeScreenComposition } from './ui/narrative';
import { renderHudPanel } from './ui/hud';
import { BattleActionPanel, renderBattleStatusPanel } from './ui/battle';
import { MessageToast } from './ui/message-toast';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const narrativeScreens = createNarrativeScreenComposition({
  opening: {
    speaker: $('opening-speaker'),
    text: $('opening-text'),
    progress: $('opening-progress'),
    nextButton: $('opening-next')
  },
  dialogue: {
    panel: $('dialogue'),
    speaker: $('dialogue-speaker'),
    text: $('dialogue-text'),
    progress: $('dialogue-progress')
  }
});
const battleStatusPanelElements = {
  panel: $('enemy-status'),
  enemyName: $('enemy-name'),
  hpLabel: $('enemy-hp'),
  hpFill: $('enemy-hp-fill'),
  intentLabel: $('enemy-intent')
};
const boot = $('boot');
const app = $('app');
let state: GameState = { ...INITIAL_STATE };
let gameControls: GameControlsState | null = null;
let releaseGameControls: (() => void) | null = null;
let debugAnimationFrames = 0;
let debugLastDelta = 0;
let debugMovementStatus = 'idle';
let debugRuntimeReady = false;
let debugFrameDiagnostics = {
  callbackCount: 0,
  frameIndex: 0,
  lastTimestamp: 0,
  lastInterval: 0,
  callbackDuration: 0,
  movementUpdateDuration: 0,
  renderDuration: 0,
  movementToRenderGap: 0,
  renderStartedAt: 0,
  renderEndedAt: 0,
  rawDelta: 0,
  movementUpdateCount: 0,
  lastMovement: {
    direction: null as Direction | null,
    before: { x: state.x, z: state.z },
    proposed: null as { x: number; z: number } | null,
    blockedX: false,
    blockedZ: false,
    after: { x: state.x, z: state.z },
    hero: { x: 0, z: 0 }
  }
};
declare global { interface Window { __gameDebug?: (includeBounds?: boolean) => Readonly<GameState> & { inputKeys: string[]; heldDirections: Direction[]; dialogueActive: boolean; battleActive: boolean; animationFrames: number; lastDelta: number; movementStatus: string; frameDiagnostics: typeof debugFrameDiagnostics; heroY: number; characterGalleryOpen: boolean; runtimeReady: boolean; forestWolfModelLoaded: boolean; forestWolfModelVisible: boolean; forestWolfAnimationsLoaded: number; characterAssets: Array<{ id: CharacterDesignId; visible: boolean; loading: boolean; loaded: boolean; failed: boolean; fallbackVisible: boolean; lifecycleState: string | null; error: string | null }>; residentAnimationModes: string[]; leonResidentLoaded: boolean; leonResidentAnimationModes: string[]; heroFallbackDesign: string; heroUsesExternalGlb: boolean; heroBounds: { minY: number; height: number; groundGap: number } | null; leonResidentBounds: { minY: number; height: number; rootY: number } | null; requestAllPartyAssets: () => Promise<void>; characterPlacements: Array<{ id: string; loaded: boolean; visible: boolean; rootY: number; minY: number; height: number; normalizedHeight: number | null; groundY: number; groundGap: number }>; galleryCameraControlsEnabled: boolean; galleryCameraDistance: number; galleryCameraControlsActive: boolean; galleryCameraPose: { position: { x: number; y: number; z: number }; target: { x: number; y: number; z: number }; controlsActive: boolean; requestId: number }; waitForGalleryCameraTransition: () => Promise<void>; gallerySceneIsolated: boolean; galleryProjection: {
    minX: number; maxX: number; minY: number; maxY: number;
    centerX: number; centerY: number; halfWidth: number; halfHeight: number;
    cameraAspect: number; canvasAspect: number; cameraFov: number;
    cameraPosition: { x: number; y: number; z: number };
    cameraTarget: { x: number; y: number; z: number };
    cameraUp: { x: number; y: number; z: number };
    boundsCenter: { x: number; y: number; z: number };
    cameraTargetOffset: { x: number; y: number; z: number };
    safeTop: number; safeBottom: number;
    lastFraming: typeof lastGalleryCameraFraming;
    lastRequest: typeof lastGalleryCameraRequest;
    controlsActive: boolean;
  } | null; rendererInfo: { render: { calls: number; triangles: number; points: number; lines: number }; memory: { geometries: number; textures: number } } } } }
function getTerrainHeightAt(worldX: number, worldZ: number): number {
  // PlaneGeometry is rotated -90 degrees around X, so its local Z is -world Z.
  const terrainZ = -worldZ;
  const broad = Math.sin(worldX * 0.105 + Math.cos(terrainZ * 0.08)) * 0.11
    + Math.cos(terrainZ * 0.13 - worldX * 0.04) * 0.07;
  const detail = Math.sin(worldX * 0.48 + terrainZ * 0.31)
    * Math.cos(terrainZ * 0.39 - worldX * 0.22) * 0.025;
  return -0.13 + broad + detail;
}

window.__gameDebug = (includeBounds = false) => {
  const heroModel = hero.userData.glbModel as THREE.Object3D | undefined;
  const heroBounds = includeBounds ? getCharacterModelBounds(heroModel ?? hero) : null;
  const heroSize = heroBounds?.getSize(new THREE.Vector3());
  const leonResident = villagers[0]?.group;
  const leonResidentModel = includeBounds
    ? leonResident?.getObjectByName('LeonVillagerBase')?.getObjectByProperty('isSkinnedMesh', true)
    : undefined;
  const leonBounds = leonResidentModel ? getCharacterModelBounds(leonResidentModel) : null;
  const leonSize = leonBounds?.getSize(new THREE.Vector3());
  let galleryProjection: {
    minX: number; maxX: number; minY: number; maxY: number;
    centerX: number; centerY: number; halfWidth: number; halfHeight: number;
    cameraAspect: number; canvasAspect: number; cameraFov: number;
    cameraPosition: { x: number; y: number; z: number };
    cameraTarget: { x: number; y: number; z: number };
    cameraUp: { x: number; y: number; z: number };
    boundsCenter: { x: number; y: number; z: number };
    cameraTargetOffset: { x: number; y: number; z: number };
    safeTop: number; safeBottom: number;
    lastFraming: typeof lastGalleryCameraFraming;
    lastRequest: typeof lastGalleryCameraRequest;
    controlsActive: boolean;
  } | null = null;
  if (includeBounds && characterGalleryOpen) {
    const selectedActor = partyAssetActors.find(([id]) => id === gallerySelectedId)?.[1];
    if (selectedActor) {
      const bounds = getCharacterModelBounds(selectedActor);
      if (!bounds.isEmpty()) {
        camera.updateMatrixWorld(true);
        const projected: THREE.Vector3[] = [];
        for (const x of [bounds.min.x, bounds.max.x]) {
          for (const y of [bounds.min.y, bounds.max.y]) {
            for (const z of [bounds.min.z, bounds.max.z]) {
              projected.push(new THREE.Vector3(x, y, z).project(camera));
            }
          }
        }
        const canvasRect = renderer.domElement.getBoundingClientRect();
        const toolbarRect = galleryPanel.querySelector<HTMLElement>('.character-gallery-toolbar')!.getBoundingClientRect();
        const panelRect = galleryPanel.querySelector<HTMLElement>('.character-gallery-panel')!.getBoundingClientRect();
        let safeTop = Math.max(0, toolbarRect.bottom - canvasRect.top + 14);
        let safeBottom = Math.max(0, canvasRect.bottom - panelRect.top + 14);
        if (safeTop + safeBottom >= canvasRect.height) {
          safeTop = 0;
          safeBottom = 0;
        }
        const safeHeight = canvasRect.height - safeTop - safeBottom;
        const occupancy = 0.68;
        const cameraTarget = galleryCameraControls.getTarget(new THREE.Vector3());
        const boundsCenter = bounds.getCenter(new THREE.Vector3());
        galleryProjection = {
          minX: Math.min(...projected.map((point) => point.x)),
          maxX: Math.max(...projected.map((point) => point.x)),
          minY: Math.min(...projected.map((point) => point.y)),
          maxY: Math.max(...projected.map((point) => point.y)),
          centerX: 0,
          centerY: 1 - 2 * (safeTop + safeHeight / 2) / canvasRect.height,
          halfWidth: occupancy,
          halfHeight: (safeHeight / canvasRect.height) * occupancy,
          cameraAspect: camera.aspect,
          canvasAspect: canvasRect.width / canvasRect.height,
          cameraFov: camera.fov,
          cameraPosition: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
          cameraTarget: { x: cameraTarget.x, y: cameraTarget.y, z: cameraTarget.z },
          cameraUp: { x: camera.up.x, y: camera.up.y, z: camera.up.z },
          boundsCenter: { x: boundsCenter.x, y: boundsCenter.y, z: boundsCenter.z },
          cameraTargetOffset: {
            x: cameraTarget.x - boundsCenter.x,
            y: cameraTarget.y - boundsCenter.y,
            z: cameraTarget.z - boundsCenter.z
          },
          safeTop,
          safeBottom: canvasRect.height - safeHeight - safeTop,
          lastFraming: lastGalleryCameraFraming,
          lastRequest: lastGalleryCameraRequest ? {
            ...lastGalleryCameraRequest,
            position: { ...lastGalleryCameraRequest.position },
            target: { ...lastGalleryCameraRequest.target }
          } : null,
          controlsActive: galleryCameraControls.active
        };
      }
    }
  }
  const characterPlacements = includeBounds ? [
    ...partyAssetActors.map(([id, actor]) => ({
      id,
      actor,
      loaded: Boolean(actor.userData.animator || actor.userData.glbModel)
    })),
    ...villagers.map((person, index) => ({
      id: `villager:${VILLAGER_APPEARANCES[index]?.id ?? index}`,
      actor: person.group,
      loaded: Boolean(
        person.group.getObjectByName('LeonVillagerBase')
        || person.group.getObjectByName(`QuaterniusResident${index + 1}`)
      )
    })),
    { id: 'elder', actor: elder, loaded: elder.children.length > 0 },
    { id: 'king', actor: king, loaded: king.children.length > 0 }
  ].map(({ id, actor, loaded }) => {
    const bounds = getCharacterModelBounds(actor);
    const size = bounds.getSize(new THREE.Vector3());
    let normalizedHeight: number | null = null;
    actor.traverse((object) => {
      const value = object.userData.characterNormalizedHeight;
      if (typeof value === 'number' && Number.isFinite(value)) normalizedHeight = value;
    });
    const groundY = id === 'king' ? 0.36 : getTerrainHeightAt(actor.position.x, actor.position.z);
    return {
      id,
      loaded,
      visible: actor.visible,
      rootY: actor.position.y,
      minY: bounds.min.y,
      height: size.y,
      normalizedHeight,
      groundY,
      groundGap: bounds.min.y - groundY
    };
  }) : [];
  return {
    ...state,
    inputKeys: [...(gameControls?.keys ?? [])],
    heldDirections: [...(gameControls?.heldDirections ?? [])],
    dialogueActive: dialogueSession.isActive,
    battleActive: battleEncounter.active,
    animationFrames: debugAnimationFrames,
    lastDelta: debugLastDelta,
    movementStatus: debugMovementStatus,
    frameDiagnostics: {
      ...debugFrameDiagnostics,
      lastMovement: {
        ...debugFrameDiagnostics.lastMovement,
        before: { ...debugFrameDiagnostics.lastMovement.before },
        proposed: debugFrameDiagnostics.lastMovement.proposed
          ? { ...debugFrameDiagnostics.lastMovement.proposed }
          : null,
        after: { ...debugFrameDiagnostics.lastMovement.after },
        hero: { ...debugFrameDiagnostics.lastMovement.hero }
      }
    },
    heroY: hero.position.y,
    characterGalleryOpen,
    runtimeReady: debugRuntimeReady,
    galleryCameraControlsEnabled: galleryCameraControls.enabled,
    galleryCameraDistance: galleryCameraControls.distance,
    galleryCameraControlsActive: galleryCameraControls.active,
    galleryCameraPose: (() => {
      const target = galleryCameraControls.getTarget(new THREE.Vector3());
      return {
        position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        target: { x: target.x, y: target.y, z: target.z },
        controlsActive: galleryCameraControls.active,
        requestId: galleryCameraRequestId
      };
    })(),
    waitForGalleryCameraTransition: () => galleryCameraTransition,
    gallerySceneIsolated: characterGalleryOpen && scene.children.every((object) =>
      !object.visible || object === ground || object instanceof THREE.Light || partyActorsForDebug.has(object as THREE.Group)
    ),
    groundShadow: {
      castShadow: ground.castShadow,
      receiveShadow: ground.receiveShadow
    },
    rendererInfo: {
      render: {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        points: renderer.info.render.points,
        lines: renderer.info.render.lines
      },
      memory: {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures
      }
    },
    forestWolfModelLoaded,
    forestWolfModelVisible: forestWolfContainer.visible,
    forestWolfAnimationsLoaded: Object.keys(forestWolfActions).length,
    characterAssets: partyAssetActors.map(([id, actor]) => ({
      id,
      visible: actor.visible,
      loading: partyAssetLoading.has(actor),
      loaded: Boolean(actor.userData.animator || actor.userData.glbModel),
      failed: partyAssetAttempted.has(actor) && !partyAssetLoading.has(actor) && !actor.userData.animator && !actor.userData.glbModel,
      fallbackVisible: actor.children.some((child) => child !== actor.userData.glbModel && child.visible),
      lifecycleState: (actor.userData.characterComponent as { state?: string } | undefined)?.state ?? null,
      error: typeof actor.userData.assetLoadError === 'string' ? actor.userData.assetLoadError : null
    })),
    residentAnimationModes: residentAnimators.map(({ active }) => active.getClip().name),
    leonResidentLoaded: Boolean(leonResident?.getObjectByName('LeonVillagerBase')),
    leonResidentAnimationModes: residentAnimators.filter(({ id }) => id === 'leon-villager').map(({ active }) => active.getClip().name),
    heroFallbackDesign: String(hero.userData.design ?? hero.userData.characterId ?? 'unknown'),
    heroUsesExternalGlb: Boolean(hero.userData.glbModel),
    heroBounds: heroBounds && heroSize ? { minY: heroBounds.min.y, height: heroSize.y, groundGap: heroBounds.min.y - (activeInterior ? 0 : getTerrainHeightAt(hero.position.x, hero.position.z)) } : null,
    leonResidentBounds: leonBounds && leonSize
      ? { minY: leonBounds.min.y, height: leonSize.y, rootY: leonResident!.position.y }
      : null,
    requestAllPartyAssets: async () => {
      for (const [, actor] of partyAssetActors) await ensurePartyAsset(actor);
    },
    characterPlacements,
    galleryProjection
  };
};

let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  boot.textContent = `3D表示を開始できませんでした。SafariのWebGL設定を確認してください。 ${String(error)}`;
  throw error;
}
const isCompactScreen = window.matchMedia('(max-width: 760px)').matches;
const diagnosticDprOne = new URLSearchParams(window.location.search).get('diagnostic-dpr') === '1';
const renderPixelRatio = diagnosticDprOne
  ? 1
  : Math.min(window.devicePixelRatio || 1, isCompactScreen ? 1.2 : 1.5);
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
const worldLifecycle = new SceneLifecycle();
const messageToast = worldLifecycle.register(new MessageToast($('message')));
// Register the renderer first so it is disposed last, after every scene resource owner.
worldLifecycle.registerDisposer(() => {
  try {
    renderer.setAnimationLoop(null);
  } finally {
    renderer.dispose();
  }
});
registerCharacterImageSourceCleanup(worldLifecycle);
// Specific owners detach and release their resources first. This final scene pass
// catches remaining static world meshes without revisiting detached owned roots.
worldLifecycle.registerDisposer(() => disposeObject3DResources(scene));
configureCharacterSceneLifecycle(worldLifecycle);
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) worldLifecycle.dispose();
});
scene.background = new THREE.Color('#a9cbd2');
scene.fog = new THREE.FogExp2('#a9cbd2', 0.011);
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
CameraControls.install({ THREE });
const galleryCameraControls = new CameraControls(camera, renderer.domElement);
worldLifecycle.registerDisposer(() => galleryCameraControls.dispose());
galleryCameraControls.enabled = false;
galleryCameraControls.minDistance = 2;
galleryCameraControls.maxDistance = 48;
galleryCameraControls.minPolarAngle = 0.15;
galleryCameraControls.maxPolarAngle = 1.48;
// CameraControls resolves transition promises when per-frame movement falls below
// restThreshold; the default can leave a visible residual pose error on mobile.
galleryCameraControls.restThreshold = 0.0001;
galleryCameraControls.mouseButtons.left = CameraControls.ACTION.ROTATE;
galleryCameraControls.mouseButtons.middle = CameraControls.ACTION.NONE;
galleryCameraControls.mouseButtons.right = CameraControls.ACTION.NONE;
galleryCameraControls.mouseButtons.wheel = CameraControls.ACTION.ZOOM;
galleryCameraControls.touches.one = CameraControls.ACTION.TOUCH_ROTATE;
galleryCameraControls.touches.two = CameraControls.ACTION.TOUCH_ZOOM;
galleryCameraControls.touches.three = CameraControls.ACTION.NONE;
let cameraZoom = 1;
const MIN_CAMERA_ZOOM = 0.35;
const MAX_CAMERA_ZOOM = 2.5;
function setCameraZoom(value: number) {
  cameraZoom = THREE.MathUtils.clamp(value, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM);
  if (characterGalleryOpen) updateGalleryCamera();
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
  setCameraZoom(pinchStartZoom * pinchStartDistance / distance);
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
// Soft, warm ambient fill keeps facial features readable without flattening armor.
scene.add(new THREE.HemisphereLight(0xffead8, 0x596579, 2.05));
const faceFillLight = new THREE.DirectionalLight(0xffe5d2, 0.85);
faceFillLight.position.set(0, 7, 16);
faceFillLight.castShadow = false;
scene.add(faceFillLight);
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
ground.castShadow = false;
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
type TreeVisual = {
  readonly proceduralRoot: THREE.Group;
  readonly foliageComponent: EnvironmentComponent;
  readonly treeComponent: EnvironmentComponent;
  readonly fallbackLeaves: THREE.InstancedMesh;
};
const treeVisuals: TreeVisual[] = [];
const proceduralTreeFallbacks = new Set<THREE.Object3D>();
worldLifecycle.registerDisposer(() => {
  const roots = [...proceduralTreeFallbacks];
  try {
    disposeObject3DResources(roots);
  } finally {
    roots.forEach((root) => root.removeFromParent());
    proceduralTreeFallbacks.clear();
  }
});
function addTree(x: number, z: number, scale = 1) {
  collisionCircles.push({ x, z, radius: 0.9 * scale });
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  scene.add(group);
  const proceduralRoot = new THREE.Group();
  const foliageRoot = new THREE.Group();
  group.add(proceduralRoot);
  proceduralRoot.add(foliageRoot);

  const { bark, barkLight, foliage: leafMaterial } = createProceduralTreeMaterials();
  const trunk = addMesh(new THREE.CylinderGeometry(0.22, 0.38, 3.25, 12, 4), bark, 0, 1.62, 0, proceduralRoot);
  trunk.rotation.z = 0.035;
  // Instanced roots, branches and foliage keep the forest affordable on iPhone.
  const rootGeometry = new THREE.CylinderGeometry(0.035, 0.16, 1.05, 7);
  const roots = new THREE.InstancedMesh(rootGeometry, bark, 5);
  const branchGeometry = new THREE.CylinderGeometry(0.035, 0.13, 1, 8);
  const branches = new THREE.InstancedMesh(branchGeometry, barkLight, 8);
  const leafGeometry = new THREE.SphereGeometry(0.78, 14, 12);
  const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, 13);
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
  proceduralRoot.add(roots, branches);
  foliageRoot.add(leaves);
  roots.castShadow = branches.castShadow = leaves.castShadow = true;
  roots.receiveShadow = branches.receiveShadow = leaves.receiveShadow = true;

  const foliageComponent = worldLifecycle.register(new EnvironmentComponent(foliageRoot, {
    fallbackNodes: [leaves]
  }));
  const treeComponent = worldLifecycle.register(new EnvironmentComponent(group, {
    fallbackNodes: [proceduralRoot]
  }));
  proceduralTreeFallbacks.add(proceduralRoot);
  treeVisuals.push({ proceduralRoot, foliageComponent, treeComponent, fallbackLeaves: leaves });
}
for (let i = 0; i < 42; i += 1) {
  const angle = i * 2.399;
  const radius = 18 + (i % 6) * 1.4;
  addTree(Math.cos(angle) * radius, Math.sin(angle) * radius - 4, 0.82 + (i % 3) * 0.13);
}

[[-16, -15], [15, -13], [-18, 5], [18, 7], [-13, 18], [13, 19]].forEach(([x, z]) => addTree(x, z, 1.18));

// Optional authored tree models replace procedural fallbacks without taking
// ownership of the shared GLB template resources used by other tree instances.
async function loadTreeEnvironmentAssets() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const assets = new AssetManager(loader);
  worldLifecycle.registerDisposer(() => assets.dispose());

  try {
    const [foliageResult, broadleafResult] = await Promise.allSettled([
      assets.loadAsset('/assets/environment/trees/foliage-cluster.glb'),
      assets.loadAsset('/assets/environment/trees/broadleaf.glb')
    ]);
    if (worldLifecycle.isDisposed) return;

    if (foliageResult.status === 'fulfilled') {
      const foliageTemplate = foliageResult.value.scene;
      treeVisuals.forEach((tree, index) => {
        const canopy = createFoliageCanopy(foliageTemplate, {
          count: 9,
          radius: 0.72,
          baseHeight: 3.05,
          verticalSpread: 1.15,
          scale: 0.82,
          seed: index * 0.71
        });
        if (!hasRenderableFoliageCanopy(canopy)) {
          console.warn('Foliage template contains no renderable meshes; keeping procedural leaves.');
          return;
        }
        tree.foliageComponent.beginLoading();
        if (!tree.foliageComponent.setReady(canopy, (model) => {
          try {
            disposeObject3DInstanceResources(model);
          } finally {
            model.removeFromParent();
          }
        })) return;
        tree.fallbackLeaves.removeFromParent();
        disposeObject3DResources(tree.fallbackLeaves);
      });
    }

    if (broadleafResult.status === 'fulfilled') {
      const broadleafTemplate = broadleafResult.value.scene;
      normalizeTreeModel(broadleafTemplate, 6.4);
      // Six landmark trees use the complete authored tree; other trees retain the
      // authored foliage canopy with their procedural trunk, roots and branches.
      for (const [index, tree] of treeVisuals.slice(-6).entries()) {
        const authoredTree = await assets.createInstance('/assets/environment/trees/broadleaf.glb');
        if (worldLifecycle.isDisposed) {
          assets.releaseInstance(authoredTree);
          return;
        }
        authoredTree.rotation.y = index * 0.83;
        tree.foliageComponent.dispose();
        tree.treeComponent.beginLoading();
        if (!tree.treeComponent.setReady(authoredTree, (model) => assets.releaseInstance(model))) return;
        proceduralTreeFallbacks.delete(tree.proceduralRoot);
        disposeObject3DResources(tree.proceduralRoot);
      }
    }
  } finally {
    // These temporary references include already-disposed fallback InstancedMeshes.
    treeVisuals.length = 0;
  }
}
void loadTreeEnvironmentAssets().catch((error) => {
  console.warn('Optional environment tree assets could not be loaded; using procedural trees.', error);
});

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
worldLifecycle.registerDisposer(() => {
  const ownedRoots: THREE.Object3D[] = [...houses, ...houseInteriors.map((interior) => interior.group)];
  try {
    disposeObject3DResources(ownedRoots);
  } finally {
    ownedRoots.forEach((root) => root.removeFromParent());
  }
});
worldLifecycle.registerDisposer(
  addVillageProps(scene, (x, z, radius) => collisionCircles.push({ x, z, radius }))
);
let activeInterior: HouseInterior | null = null;
function updateInterior() {
  const activeLocal = activeInterior
    ? new THREE.Vector3(hero.position.x - activeInterior.x, 0, hero.position.z - activeInterior.z)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), -activeInterior.rotation)
    : null;
  let entryCandidate: { id: string; localPosition: { x: number; z: number } } | null = null;
  if (!activeInterior) {
    for (let index = 0; index < houseInteriors.length; index += 1) {
      const interior = houseInteriors[index];
      const local = new THREE.Vector3(hero.position.x - interior.x, 0, hero.position.z - interior.z)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), -interior.rotation);
      if (Math.abs(local.x) < 2.4 && local.z > 1.2 && local.z < 4.4) {
        entryCandidate = { id: String(index), localPosition: { x: local.x, z: local.z } };
        break;
      }
    }
  }
  const transition = resolveHouseInteriorTransition(
    activeInterior ? 'active' : null,
    activeLocal ? { x: activeLocal.x, z: activeLocal.z } : null,
    entryCandidate
  );

  if (transition.type === 'exit') {
    activeInterior!.group.visible = false;
    activeInterior = null;
    showMessage('家の外に出ました');
  } else if (transition.type === 'enter') {
    const found = houseInteriors[Number(transition.interiorId)];
    if (!found) return;
    activeInterior = found;
    found.group.visible = true;
    showMessage('家の中に入りました。家具や室内を近くで見られます。');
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
hero.position.set(state.x, activeInterior ? 0 : getTerrainHeightAt(state.x, state.z), state.z);
scene.add(hero);
const seria = createPartyModel('seria');
seria.position.set(state.x + 1.25, activeInterior ? 0 : getTerrainHeightAt(state.x + 1.25, state.z + 1.15), state.z + 1.15);
seria.visible = false;
scene.add(seria);

// Keep the bespoke humanoid dark-fantasy hero as the actual player model.
// The previous remote KayKit GLB silently replaced this model after loading,
// which made the designed character appear unchanged and depended on third-party CORS.
const elder = makeCharacter('#9c805d', '#e2d0a9', 'elder');
elder.position.set(4, getTerrainHeightAt(4, -1), -1);
scene.add(elder);
const gear = createPartyModel('gear');
gear.position.set(34, getTerrainHeightAt(34, -34), -34);
gear.visible = false;
scene.add(gear);
const asha = createPartyModel('asha');
asha.position.set(-34, getTerrainHeightAt(-34, -34), -34);
asha.visible = false;
scene.add(asha);
const zelevan = createPartyModel('zelevan');
zelevan.position.set(0, getTerrainHeightAt(0, -48), -48);
zelevan.visible = false;
scene.add(zelevan);
const rize = createPartyModel('rize');
rize.position.set(-1, getTerrainHeightAt(-1, -26), -26);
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
king.position.set(14, 0.36, -21.3);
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
worldLifecycle.registerDisposer(
  addRoyalTownStreetProps(royalTown, (x, z, radius) => collisionCircles.push({ x, z, radius }))
);
const gran = createPartyModel('gran');
gran.position.set(18, getTerrainHeightAt(18, -12.2), -12.2);
// Preserve Gran's deliberately broad, heavy silhouette from the design bible.
scene.add(gran);
const partyAssetActors: ReadonlyArray<readonly [CharacterDesignId, THREE.Group]> = [
  ['leon', hero], ['seria', seria], ['rize', rize], ['gran', gran],
  ['gear', gear], ['asha', asha], ['zelevan', zelevan]
];
const partyActorsForDebug = new Set(partyAssetActors.map(([, actor]) => actor));
// Register every actor up front so even party members whose GLBs remain lazy-loaded
// have their procedural fallback resources released by the scene lifecycle.
partyAssetActors.forEach(([, actor]) => getCharacterComponent(actor));
const partyAssetLoading = new Set<THREE.Group>();
const partyAssetLoads = new Map<THREE.Group, Promise<void>>();
const partyAssetAttempted = new Set<THREE.Group>();
let partyAssetFailureMessageShown = false;
function ensurePartyAsset(actor: THREE.Group): Promise<void> {
  const pending = partyAssetLoads.get(actor);
  if (pending) return pending;
  if (!CHARACTER_ASSETS_CONFIGURED || actor.userData.animator || actor.userData.glbModel || partyAssetAttempted.has(actor)) {
    return Promise.resolve();
  }
  const entry = partyAssetActors.find(([, group]) => group === actor);
  if (!entry) return Promise.resolve();
  const [id] = entry;
  if (!isBundledCharacterAsset(id)) return Promise.resolve();
  partyAssetAttempted.add(actor);
  partyAssetLoading.add(actor);
  // Normal gameplay still loads lazily; the explicit audit hook awaits assets
  // one at a time so the mobile test does not create a seven-model memory spike.
  const load = isStaticCharacterAsset(id)
    ? loadStaticCharacterIntoGroup(id, actor)
    : loadCharacterIntoGroup(id, actor);
  const request = load.catch((error: unknown) => {
    failCharacterLoading(actor);
    actor.userData.assetLoadError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error(`Failed to load external character asset: ${id}`, error);
    if (!partyAssetFailureMessageShown) {
      partyAssetFailureMessageShown = true;
      showMessage('外部キャラクターを読み込めませんでした。ローカルモデルで続行します。同梱GLBファイルを確認してください。');
    }
  }).then(() => undefined).finally(() => {
    partyAssetLoading.delete(actor);
    partyAssetLoads.delete(actor);
  });
  partyAssetLoads.set(actor, request);
  return request;
}

// Load the controllable protagonist's bundled Meshy GLB immediately after
// registering the shared asset loader. The procedural model remains a fallback
// only while the GLB is loading or if loading fails.
void ensurePartyAsset(hero);

// A reversible 3D gallery exposes every already-authored party design without
// changing chapter progression or replacing the in-world character models.
let characterGalleryOpen = false;
let gallerySelectedId: CharacterDesignId = 'leon';
let galleryView: 'front' | 'right' | 'back' | 'left' = 'front';
let galleryMotion: 'idle' | 'walk' | 'run' | 'attack' | 'hurt' | 'victory' = 'idle';
let galleryCameraTransition: Promise<void> = Promise.resolve();
let galleryCameraRequestId = 0;
let lastGalleryCameraRequest: {
  requestId: number;
  requestedAt: number;
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  controlsActive: boolean;
  view: 'front' | 'right' | 'back' | 'left';
  selectedId: CharacterDesignId;
} | null = null;
let lastGalleryCameraFraming: {
  safeTop: number;
  safeBottom: number;
  distance: number;
  stageCenterNdc: { x: number; y: number };
  stageHalfExtentsNdc: { x: number; y: number };
  targetOffset: { x: number; y: number; z: number };
} | null = null;
const gallerySavedTransforms = new Map<THREE.Group, {
  position: THREE.Vector3; rotation: THREE.Euler; visible: boolean;
}>();
const gallerySavedMotions = new Map<THREE.Group, CharacterMotion>();
const gallerySavedWorldVisibility = new Map<THREE.Object3D, boolean>();
const galleryPanel = $('character-gallery');
const galleryToolbar = galleryPanel.querySelector<HTMLElement>('.character-gallery-toolbar')!;
const galleryActor = (id: CharacterDesignId) => partyAssetActors.find(([candidate]) => candidate === id)?.[1];
function updateGalleryStatus() {
  const actor = galleryActor(gallerySelectedId);
  const loaded = Boolean(actor?.userData.animator || actor?.userData.glbModel);
  const loading = Boolean(actor && partyAssetLoading.has(actor));
  const failed = Boolean(actor && partyAssetAttempted.has(actor) && !loading && !loaded);
  const animator = actor?.userData.animator as CharacterAnimationController | undefined;
  const availableMotions = gallerySelectedId === 'gear' ? [] : ([
    'idle', 'walk', 'run', 'attack', 'hurt', 'victory'
  ] as const).filter((motion) => Boolean(animator?.hasMotion(motion)));

  renderCharacterGalleryPanel({
    selectedCharacterId: gallerySelectedId,
    selectedCharacterName: CHARACTER_DESIGNS[gallerySelectedId].name,
    selectedCharacterRole: CHARACTER_DESIGNS[gallerySelectedId].role,
    loadStatus: loading ? 'モデル読み込み中…' : failed
      ? `読み込み失敗：${String(actor?.userData.assetLoadError ?? '原因不明')}`
      : loaded ? 'モデル読み込み完了（外観の合否は未判定）' : 'モデル未読み込み',
    showStaticNote: gallerySelectedId === 'gear',
    selectedView: galleryView,
    selectedMotion: galleryMotion,
    availableMotions
  }, {
    selectedName: $('character-gallery-selected-name'),
    selectedRole: $('character-gallery-selected-role'),
    loadStatus: $('character-gallery-load-status'),
    staticNote: $('character-gallery-static-note'),
    motionButtons: [...document.querySelectorAll<HTMLButtonElement>('[data-gallery-motion]')]
      .map((element) => ({ motion: element.dataset.galleryMotion ?? '', element })),
    characterButtons: [...document.querySelectorAll<HTMLButtonElement>('[data-gallery-character]')]
      .map((element) => ({ characterId: element.dataset.galleryCharacter ?? '', element })),
    viewButtons: [...document.querySelectorAll<HTMLButtonElement>('[data-gallery-view]')]
      .map((element) => ({ view: element.dataset.galleryView ?? '', element }))
  });
}
function updateGalleryCamera() {
  lastGalleryCameraFraming = null;
  const actor = galleryActor(gallerySelectedId);
  const bounds = actor ? getCharacterModelBounds(actor) : new THREE.Box3();
  const center = bounds.isEmpty()
    ? new THREE.Vector3(0, 1.1, 0)
    : bounds.getCenter(new THREE.Vector3());
  const azimuth = galleryView === 'right' ? Math.PI / 2
    : galleryView === 'back' ? Math.PI
    : galleryView === 'left' ? -Math.PI / 2 : 0;
  // Match the camera-controls polar-angle clamp so fit math uses the actual camera elevation.
  const elevation = Math.PI / 2 - galleryCameraControls.maxPolarAngle;
  let distance: number;
  let target = center.clone();

  if (bounds.isEmpty()) {
    // Keep a stable loading placeholder view until the selected model has bounds.
    distance = Math.max(8, 2.2 * 2.75) * cameraZoom;
  } else {
    const canvasRect = renderer.domElement.getBoundingClientRect();
    const toolbarRect = galleryToolbar.getBoundingClientRect();
    const panelRect = galleryPanel.querySelector<HTMLElement>('.character-gallery-panel')!.getBoundingClientRect();
    const safeTop = Math.max(0, toolbarRect.bottom - canvasRect.top + 14);
    const safeBottom = Math.max(0, canvasRect.bottom - panelRect.top + 14);
    // Skinned bounds shift slightly as idle animation updates bone positions.
    // Add symmetric clearance so a pose change between camera fit and render
    // cannot push a hand, foot, or head outside the inspection stage.
    const framingPadding = bounds.getSize(new THREE.Vector3()).y * 0.04;
    const framingBounds = bounds.clone().expandByScalar(framingPadding);
    const framing = calculateGalleryCameraFraming({
      bounds: {
        min: { x: framingBounds.min.x, y: framingBounds.min.y, z: framingBounds.min.z },
        max: { x: framingBounds.max.x, y: framingBounds.max.y, z: framingBounds.max.z }
      },
      viewport: {
        width: canvasRect.width,
        height: canvasRect.height,
        safeArea: { left: 0, top: safeTop, right: 0, bottom: safeBottom }
      },
      verticalFovRadians: THREE.MathUtils.degToRad(camera.fov),
      azimuthRadians: azimuth,
      elevationRadians: elevation,
      zoom: cameraZoom,
      occupancy: 0.68
    });
    distance = framing.distance;
    lastGalleryCameraFraming = {
      safeTop,
      safeBottom,
      distance: framing.distance,
      stageCenterNdc: framing.stageCenterNdc,
      stageHalfExtentsNdc: framing.stageHalfExtentsNdc,
      targetOffset: framing.targetOffset
    };
    target.add(new THREE.Vector3(
      framing.targetOffset.x,
      framing.targetOffset.y,
      framing.targetOffset.z
    ));
  }

  const direction = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation)
  );
  const position = target.clone().addScaledVector(direction, distance);
  galleryCameraRequestId += 1;
  lastGalleryCameraRequest = {
    requestId: galleryCameraRequestId,
    requestedAt: performance.now(),
    position: { x: position.x, y: position.y, z: position.z },
    target: { x: target.x, y: target.y, z: target.z },
    controlsActive: galleryCameraControls.active,
    view: galleryView,
    selectedId: gallerySelectedId
  };
  // Keep the transition promise so automated review waits for the actual
  // camera-controls completion signal instead of sampling its transient active flag.
  galleryCameraTransition = galleryCameraControls.setLookAt(
    position.x, position.y, position.z,
    target.x, target.y, target.z, true
  );
}
function selectGalleryCharacter(id: CharacterDesignId) {
  if (!characterGalleryOpen) return;
  gallerySelectedId = id;
  const selected = galleryActor(id);
  partyAssetActors.forEach(([candidate, actor]) => {
    actor.visible = candidate === id;
    if (candidate === id) {
      actor.position.set(0, 0, 0);
      actor.rotation.set(0, 0, 0);
    }
  });
  galleryMotion = 'idle';
  if (selected) {
    void ensurePartyAsset(selected).then(() => {
      if (characterGalleryOpen && gallerySelectedId === id) {
        const animator = selected.userData.animator as CharacterAnimationController | undefined;
        animator?.play('idle', 0.22, true);
        updateGalleryStatus();
        updateGalleryCamera();
      }
    });
  }
  updateGalleryStatus();
  updateGalleryCamera();
}
function setGalleryMotion(motion: CharacterMotion) {
  if (!characterGalleryOpen || gallerySelectedId === 'gear') return;
  const actor = galleryActor(gallerySelectedId);
  const animator = actor?.userData.animator as CharacterAnimationController | undefined;
  if (!animator?.hasMotion(motion)) return;
  galleryMotion = motion;
  animator.play(motion, 0.22, true);
  updateGalleryStatus();
}
function openCharacterGallery() {
  if (characterGalleryOpen) return;
  releaseGameControls?.();
  gallerySavedTransforms.clear();
  gallerySavedWorldVisibility.clear();
  const partyActors = new Set(partyAssetActors.map(([, actor]) => actor));
  scene.children.forEach((object) => {
    if (partyActors.has(object as THREE.Group)) return;
    gallerySavedWorldVisibility.set(object, object.visible);
    if (object !== ground && !(object instanceof THREE.Light)) object.visible = false;
  });
  partyAssetActors.forEach(([, actor]) => {
    gallerySavedTransforms.set(actor, {
      position: actor.position.clone(),
      rotation: actor.rotation.clone(),
      visible: actor.visible
    });
    const animator = actor.userData.animator as CharacterAnimationController | undefined;
    const activeMotion = animator?.getActiveMotion();
    if (activeMotion) gallerySavedMotions.set(actor, activeMotion);
    actor.visible = false;
  });
  characterGalleryOpen = true;
  galleryPanel.hidden = false;
  galleryCameraControls.enabled = true;
  galleryView = 'front';
  selectGalleryCharacter('leon');
  $('character-gallery-view-front').focus();
}
function closeCharacterGallery() {
  if (!characterGalleryOpen) return;
  galleryCameraControls.cancel();
  galleryCameraControls.enabled = false;
  gallerySavedTransforms.forEach((saved, actor) => {
    actor.position.copy(saved.position);
    actor.rotation.copy(saved.rotation);
    actor.visible = saved.visible;
  });
  gallerySavedTransforms.clear();
  gallerySavedWorldVisibility.forEach((visible, object) => { object.visible = visible; });
  gallerySavedWorldVisibility.clear();
  partyAssetActors.forEach(([, actor]) => {
    const animator = actor.userData.animator as CharacterAnimationController | undefined;
    if (!animator) return;
    // Actors loaded after the gallery opened have no saved motion, but may have
    // entered preview-locked Idle. Always release the preview lock on close.
    animator.play(gallerySavedMotions.get(actor) ?? 'idle', 0.12, false);
  });
  gallerySavedMotions.clear();
  characterGalleryOpen = false;
  galleryPanel.hidden = true;
  $('character-gallery-toggle').focus();
}
document.querySelectorAll<HTMLButtonElement>('[data-gallery-character]').forEach((button) => {
  button.addEventListener('click', () => selectGalleryCharacter(button.dataset.galleryCharacter as CharacterDesignId));
});
document.querySelectorAll<HTMLButtonElement>('[data-gallery-view]').forEach((button) => {
  button.addEventListener('click', () => {
    galleryView = button.dataset.galleryView as typeof galleryView;
    updateGalleryStatus();
    updateGalleryCamera();
  });
});
document.querySelectorAll<HTMLButtonElement>('[data-gallery-motion]').forEach((button) => {
  button.addEventListener('click', () => setGalleryMotion(button.dataset.galleryMotion as CharacterMotion));
});
$('character-gallery-toggle').addEventListener('click', openCharacterGallery);
$('character-gallery-close').addEventListener('click', closeCharacterGallery);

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
  npc.position.set(person.x, getTerrainHeightAt(person.x, person.z), person.z);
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

// Load the CC0 Quaternius humanoid models used by village residents. Party members
// use their own design-specific GLBs through external-character-runtime.
const characterLoader = new GLTFLoader();
characterLoader.setMeshoptDecoder(MeshoptDecoder);
configureSharedCharacterKTX2Loader(characterLoader);
const buildDressedCharacter = (
  headSource: THREE.Object3D,
  outfitSource: THREE.Object3D,
  outfitPrefix: 'Peasant' | 'Ranger',
  bodyScale: readonly [number, number, number],
  name: string,
  buildScope: CharacterBuildScope
) => {
  const character = buildScope.trackModel(cloneCharacterScene(outfitSource));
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
  const head = buildScope.trackModel(cloneCharacterScene(headSource));
  // Collect before reparenting: Object3D.traverse iterates the live children array,
  // so moving children during traversal can invalidate its index in WebKit.
  const headMeshes: THREE.SkinnedMesh[] = [];
  head.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh) headMeshes.push(object);
  });
  for (const object of headMeshes) {
    object.bind(bodySkeleton!, bodyBindMatrix);
    object.castShadow = true;
    object.receiveShadow = true;
    character.add(object);
  }
  character.scale.set(...bodyScale);
  character.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.frustumCulled = true;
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
  // Do not reparent while traversing; WebKit can observe a shifted children array.
  const selectedMeshes: THREE.SkinnedMesh[] = [];
  accessories.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh && selected.has(object.name)) selectedMeshes.push(object);
  });
  const accessoryTextures = new Map<THREE.Texture, THREE.Texture>();
  for (const object of selectedMeshes) {
    cloneCharacterMeshResources(object, accessoryTextures);
    object.bind(skeleton!, bindMatrix);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((entry) => {
      if (entry instanceof THREE.MeshStandardMaterial) entry.color.multiply(new THREE.Color(tint));
    });
    object.castShadow = true;
    object.receiveShadow = true;
    character.add(object);
  }
};

const loadCharacterModels = async () => {
  const npcActors = [...villagers.map(({ group }) => group), elder, king];
  const sourceAssetScenes: THREE.Object3D[] = [];
  const buildScope = new CharacterBuildScope();
  const commitCharacterModel = (actor: THREE.Group, model: THREE.Object3D): boolean => {
    const component = getCharacterComponent(actor);
    try {
      return component.setReady(model);
    } finally {
      // setReady either transfers ownership or releases a late model itself.
      buildScope.commitModel(model);
    }
  };
  let sourceCleanupStarted = false;
  npcActors.forEach((actor) => getCharacterComponent(actor).beginLoading());
  try {
    // Track each successful source scene immediately. If a sibling request
    // fails, late completions dispose themselves after the finally cleanup.
    const loadTrackedAsset = async (path: string) => {
      const asset = await characterLoader.loadAsync(path);
      if (sourceCleanupStarted) disposeCharacterSourceAsset(asset.scene);
      else sourceAssetScenes.push(asset.scene);
      return asset;
    };
    const loadTrackedAssets = (paths: readonly string[]) =>
      Promise.all(paths.map(loadTrackedAsset));
    // All NPC assets are bundled and served from the same Worker origin.
    const loadNpcAssets = () => {
      const npcAsset = (name: string) => `/assets/characters/${name}.glb`;
      return loadTrackedAssets([
        npcAsset('villager-male'),
        npcAsset('villager-female'),
        npcAsset('man-ranger'),
        npcAsset('man-peasant'),
        npcAsset('woman-ranger'),
        npcAsset('woman-peasant'),
        npcAsset('hair-male'),
        npcAsset('hair-female'),
        npcAsset('headgear-male'),
        npcAsset('animation-source')
      ]);
    };
    const loadedAssets = await loadNpcAssets();
    if (npcActors.some((actor) => getCharacterComponent(actor).state === 'disposed')) return;
    const [
      maleHead, femaleHead, maleRanger, malePeasant, femaleRanger, femalePeasant,
      maleHair, femaleHair, headgear, animationAsset
    ] = loadedAssets;
    // The original Quaternius residents remain the fallback if the optional
    // Leon source-rig preview cannot be fetched on a constrained mobile device.
    const leonAssets = await loadTrackedAssets([
      '/assets/characters/leon-villager.glb',
      '/assets/characters/source/leon/idle.glb',
      '/assets/characters/source/leon/walk.glb',
      '/assets/characters/source/leon/run.glb'
    ]).catch((error: unknown) => {
      console.warn('Leon resident preview unavailable; keeping the Quaternius resident.', error);
      return null;
    });
    const [leonVillagerBase, leonIdleAsset, leonWalkAsset, leonRunAsset] = leonAssets ?? [];
    // If Safari left the page while assets were in flight, do not create new rigs or mixers.
    if (npcActors.some((actor) => getCharacterComponent(actor).state === 'disposed')) return;
    const idleClip = animationAsset.animations.find((clip) => /idle/i.test(clip.name));
    // Named story NPCs use the same authored rigged assets, not generated meshes.
    const elderModel = buildDressedCharacter(maleHead.scene, malePeasant.scene, 'Peasant', [1.02, 1.08, 1.02], 'VillageElder', buildScope);
    normalizeCharacterModel(elderModel, 1.78);
    // The village elder keeps a weathered, recognisable face: side-parted hair
    // and a beard are reused from the existing rigged Quaternius accessory pack.
    attachRiggedAccessories(elderModel, maleHair.scene, ['Hair_Man_SidePart', 'Beard_Stubble'], '#88705b');
    commitCharacterModel(elder, elderModel);

    const kingModel = buildDressedCharacter(maleHead.scene, malePeasant.scene, 'Peasant', [1.12, 1.14, 1.12], 'RoyalKing', buildScope);
    normalizeCharacterModel(kingModel, 1.98);
    // Keep the royal silhouette distinct from the elder without generating a
    // second humanoid: reuse the rigged circlet and add a small gold crown crest.
    attachRiggedAccessories(kingModel, headgear.scene, ['Circlet'], '#d7b65f');
    const royalCrown = new THREE.Group();
    royalCrown.name = 'RoyalCrownCrest';
    royalCrown.position.set(0, 1.91, 0.015);
    const crownGold = material('#d7b65f', 0.34, 0.62);
    const crownGem = material('#8b3e55', 0.28, 0.42);
    addMesh(new THREE.TorusGeometry(0.19, 0.035, 6, 18), crownGold, 0, 0, 0, royalCrown);
    for (let point = 0; point < 5; point += 1) {
      const angle = (point / 5) * Math.PI * 2;
      const spike = addMesh(new THREE.ConeGeometry(0.055, 0.2, 5), crownGold,
        Math.cos(angle) * 0.17, 0.11, Math.sin(angle) * 0.17, royalCrown);
      spike.rotation.z = -Math.cos(angle) * 0.16;
    }
    addMesh(new THREE.OctahedronGeometry(0.075), crownGem, 0, 0.015, 0.2, royalCrown);
    kingModel.add(royalCrown);
    commitCharacterModel(king, kingModel);

    villagers.forEach((person, index) => {
      const appearance = VILLAGER_APPEARANCES[index];
      if (!appearance) return;

      // First resident is the Leon source-rig compatibility preview. It uses
      // the preserved base GLB plus its matching animation exports; the other
      // seven residents retain their distinct Quaternius outfits and props.
      if (index === 0 && leonVillagerBase && leonIdleAsset && leonWalkAsset && leonRunAsset) {
        const resident = buildScope.trackModel(cloneCharacterScene(leonVillagerBase.scene));
        resident.name = 'LeonVillagerBase';
        resident.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          object.frustumCulled = true;
        });
        normalizeCharacterModel(resident, appearance.targetHeight);

        const idleClip = leonIdleAsset.animations[0];
        const walkClip = leonWalkAsset.animations[0];
        const runClip = leonRunAsset.animations[0];
        if (!idleClip || !walkClip || !runClip) {
          throw new Error('Leon villager animation exports are incomplete');
        }
        const mixer = new THREE.AnimationMixer(resident);
        buildScope.trackMixer(mixer, resident);
        const idleAction = mixer.clipAction(idleClip);
        const walkAction = mixer.clipAction(walkClip);
        const runAction = mixer.clipAction(runClip);
        idleAction.setLoop(THREE.LoopRepeat, Infinity).play();
        const residentAnimator: ResidentAnimator = {
          id: 'leon-villager',
          mixer,
          idle: idleAction,
          walk: walkAction,
          run: runAction,
          active: idleAction,
          movementSpeed: new ResidentMovementSpeedTracker(person.group.position)
        };
        // Keep the merchant's silhouette cue at the same world size as the
        // previous actor-root attachment, compensating for the normalized model scale.
        const merchantModelScale = resident.scale.y;
        const satchel = addMesh(
          new THREE.BoxGeometry(
            0.28 / merchantModelScale,
            0.34 / merchantModelScale,
            0.15 / merchantModelScale
          ),
          material('#65432f', 0.78, 0.04),
          -0.38 / merchantModelScale,
          0.86 / merchantModelScale,
          -0.12 / merchantModelScale,
          resident
        );
        satchel.rotation.z = -0.2;
        addMesh(
          new THREE.TorusGeometry(0.2 / merchantModelScale, 0.025 / merchantModelScale, 6, 16),
          material('#c79b52', 0.34, 0.72),
          0, 1.7 / merchantModelScale, 0, resident
        );
        if (commitCharacterModel(person.group, resident)) {
          registerResidentAnimator(residentAnimator, mixer, resident);
          buildScope.commitMixer(mixer);
        } else {
          buildScope.commitMixer(mixer);
          new AnimationMixerOwner(mixer, resident).dispose();
        }
        person.idleArms = [];
        person.idleLegs = [];
        return;
      }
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
        `QuaterniusResident${index + 1}`,
        buildScope
      );
      resident.scale.multiplyScalar(appearance.scale);
      normalizeCharacterModel(resident, appearance.targetHeight);
      const outfitTint = new THREE.Color(appearance.outfitTint);
      resident.traverse((object) => {
        if (!(object instanceof THREE.SkinnedMesh) || !object.name.startsWith(outfitPrefix + '_')) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((entry) => {
          if (entry instanceof THREE.MeshStandardMaterial) entry.color.multiply(outfitTint);
        });
      });
      attachRiggedAccessories(
        resident,
        appearance.isFemale ? femaleHair.scene : maleHair.scene,
        appearance.hairStyles,
        appearance.hairTint
      );
      if (appearance.headgear) {
        attachRiggedAccessories(resident, headgear.scene, [appearance.headgear.name], appearance.headgear.tint);
      }
      let residentMixer: THREE.AnimationMixer | undefined;
      let residentAnimator: ResidentAnimator | undefined;
      const compatibleIdleClip = idleClip ? filterAnimationClipForRig(idleClip, resident) : null;
      if (compatibleIdleClip?.tracks.length) {
        residentMixer = new THREE.AnimationMixer(resident);
        buildScope.trackMixer(residentMixer, resident);
        const idleAction = residentMixer.clipAction(compatibleIdleClip);
        const sourceWalkClip = animationAsset.animations.find((clip) => /walk.*loop/i.test(clip.name));
        const sourceRunClip = animationAsset.animations.find((clip) => /(?:jog|sprint).*loop/i.test(clip.name));
        const compatibleWalkClip = sourceWalkClip ? filterAnimationClipForRig(sourceWalkClip, resident) : null;
        const compatibleRunClip = sourceRunClip ? filterAnimationClipForRig(sourceRunClip, resident) : null;
        const walkAction = compatibleWalkClip?.tracks.length ? residentMixer.clipAction(compatibleWalkClip) : undefined;
        const runAction = compatibleRunClip?.tracks.length ? residentMixer.clipAction(compatibleRunClip) : undefined;
        idleAction.setLoop(THREE.LoopRepeat, Infinity).play();
        residentAnimator = {
          mixer: residentMixer,
          idle: idleAction,
          walk: walkAction,
          run: runAction,
          active: idleAction,
          movementSpeed: new ResidentMovementSpeedTracker(person.group.position)
        };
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
      if (commitCharacterModel(person.group, resident)) {
        if (residentAnimator && residentMixer) {
          registerResidentAnimator(residentAnimator, residentMixer, resident);
          buildScope.commitMixer(residentMixer);
        }
      } else if (residentMixer) {
        buildScope.commitMixer(residentMixer);
        new AnimationMixerOwner(residentMixer, resident).dispose();
      }
      person.idleArms = [];
      person.idleLegs = [];
    });
  } catch (error) {
    npcActors.forEach((actor) => {
      if (getCharacterComponent(actor).state === 'loading') failCharacterLoading(actor);
    });
    console.error('External NPC GLB assets could not be loaded. Local resident models remain active.', error);
    showMessage('村人の外部モデルを読み込めませんでした。ローカルモデルで続行します。');
  } finally {
    // These GLTF scenes are source templates only; every resident owns cloned
    // geometry/material/texture resources after construction, so release the
    // originals on success, failure, and late completion after page teardown.
    sourceCleanupStarted = true;
    const sources = sourceAssetScenes.splice(0);
    try {
      // Uncommitted models and mixers are construction-owned; release mixers
      // first so they cannot retain bindings to models being disposed.
      buildScope.dispose();
    } finally {
      disposeCharacterSourceAssets(sources);
    }
  }
};
type ResidentAnimator = {
  id?: string;
  mixer: THREE.AnimationMixer;
  idle: THREE.AnimationAction;
  walk?: THREE.AnimationAction;
  run?: THREE.AnimationAction;
  active: THREE.AnimationAction;
  movementSpeed: ResidentMovementSpeedTracker;
};
const residentAnimators: ResidentAnimator[] = [];
function registerResidentAnimator(
  animator: ResidentAnimator,
  mixer: THREE.AnimationMixer,
  root: THREE.Object3D
): void {
  residentAnimators.push(animator);
  worldLifecycle.register(new AnimationMixerOwner(mixer, root, () => {
    const index = residentAnimators.indexOf(animator);
    if (index >= 0) residentAnimators.splice(index, 1);
  }));
}
void loadCharacterModels().catch((error: unknown) => {
  console.error('NPC source asset cleanup failed.', error);
});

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
let battleEncounter = createBattleEncounterState();
const forestWolfData = getMonster('forest-wolf');
type BattleMotion = { actor: THREE.Group; action: 'slash' | 'heal' | 'guard' | 'combo' | 'hurt'; elapsed: number; duration: number; origin: THREE.Vector3 };
let battleMotions: BattleMotion[] = [];
let enemyLunge = 0;
let enemyLungeOrigin: THREE.Vector3 | null = null;

type HitEffect = { group: THREE.Group; age: number; duration: number; materials: THREE.Material[] };
const hitEffects: HitEffect[] = [];
function spawnHitEffect() {
  const group = new THREE.Group();
  group.position.copy(forestBeast.position).add(new THREE.Vector3(0, 1.25, 0.65));
  group.rotation.y = -0.45 + battleEncounter.turn * 0.31;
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
const forestBeastFallback = new THREE.Group();
forestBeast.add(forestBeastFallback);
const forestWolfContainer = new THREE.Group();
forestBeast.add(forestWolfContainer);
const forestLifecycle = new CharacterComponent(forestBeast, {
  fallbackNodes: [forestBeastFallback],
  disposeObject: disposeCharacterSourceAsset,
  disposeFallbackOnReady: false
});
forestBeast.userData.characterComponent = forestLifecycle;
worldLifecycle.register(forestLifecycle);
let forestWolfMixer: THREE.AnimationMixer | null = null;
let forestWolfLoadPromise: Promise<void> | null = null;
let forestWolfModelLoaded = false;
const forestWolfActions: Partial<Record<'idle' | 'alert' | 'attack' | 'death', THREE.AnimationAction>> = {};
worldLifecycle.registerDisposer(() => {
  try {
    disposeObject3DResources(forestBeastFallback);
  } finally {
    forestBeastFallback.removeFromParent();
  }
});
function syncForestEnemyVisual() {
  const useWolf = battleEncounter.purpose === 'forest' && forestWolfModelLoaded;
  forestWolfContainer.visible = useWolf;
  forestBeastFallback.visible = !useWolf;
}
function playForestWolfAnimation(name: 'idle' | 'alert' | 'attack' | 'death') {
  const action = forestWolfActions[name];
  if (!action || !forestWolfMixer) return;
  forestWolfMixer.stopAllAction();
  action.reset();
  action.enabled = true;
  action.setLoop(name === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce, name === 'idle' ? Infinity : 1);
  action.clampWhenFinished = name !== 'idle';
  action.fadeIn(0.12).play();
}
async function loadForestWolfModel() {
  forestLifecycle.beginLoading();
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let model: THREE.Object3D | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  let modelCommitted = false;
  const isForestLifecycleDisposed = () => forestLifecycle.state === 'disposed';
  try {
    const gltf = await loader.loadAsync(forestWolfData.modelPath ?? '/assets/monsters/forest/forest-wolf.glb');
    if (releaseLateCharacterAssetIfDisposed(forestLifecycle, gltf.scene)) return;
    model = gltf.scene;
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    const bounds = getStaticModelBounds(model);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 2.8 / Math.max(size.x, size.y, size.z, 0.001);
    model.scale.setScalar(scale);
    const normalizedBounds = getStaticModelBounds(model);
    const center = normalizedBounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -normalizedBounds.min.y, -center.z);
    forestWolfContainer.add(model);
    mixer = new THREE.AnimationMixer(model);
    // Do not let a disposed component release the container before its mixer.
    if (isForestLifecycleDisposed() || !forestLifecycle.setReady(forestWolfContainer)) {
      const uncommittedModel = model;
      const uncommittedMixer = mixer;
      model = null;
      mixer = null;
      disposeUncommittedCharacterModel(uncommittedModel, uncommittedMixer);
      return;
    }
    if (!mixer) throw new Error('Forest wolf mixer was not created');
    const committedMixer = mixer;
    modelCommitted = true;
    forestWolfMixer = committedMixer;
    // Register only after the visual commit succeeds; reverse-order teardown
    // stops/unbinds the mixer before the component releases model GPU resources.
    worldLifecycle.register(new AnimationMixerOwner(committedMixer, model, () => {
      if (forestWolfMixer === committedMixer) forestWolfMixer = null;
      for (const name of Object.keys(forestWolfActions) as Array<keyof typeof forestWolfActions>) {
        delete forestWolfActions[name];
      }
    }));
    forestWolfModelLoaded = true;
    syncForestEnemyVisual();

    const animationEntries = [
      ['idle', forestWolfData.animationPaths?.idle],
      ['alert', forestWolfData.animationPaths?.alert],
      ['attack', forestWolfData.animationPaths?.attack],
      ['death', forestWolfData.animationPaths?.death]
    ] as const;
    await Promise.all(animationEntries.map(async ([name, path]) => {
      if (!path) return;
      try {
        const animationGltf = await loader.loadAsync(path);
        try {
          if (isForestLifecycleDisposed()) return;
          const clip = animationGltf.animations[0];
          if (clip) forestWolfActions[name] = committedMixer.clipAction(clip);
        } finally {
          // Animation clips are independent of their source scene after binding.
          disposeCharacterSourceAsset(animationGltf.scene);
        }
      } catch (error) {
        console.warn(`Forest wolf ${name} animation could not be loaded.`, error);
      }
    }));
    if (isForestLifecycleDisposed()) return;
    committedMixer.addEventListener('finished', (event) => {
      if (event.action === forestWolfActions.alert || event.action === forestWolfActions.attack) {
        playForestWolfAnimation('idle');
      }
    });
    playForestWolfAnimation(battleEncounter.active && battleEncounter.purpose === 'forest' ? 'alert' : 'idle');
  } catch (error) {
    if (!modelCommitted && model) {
      try {
        disposeUncommittedCharacterModel(model, mixer ?? undefined);
      } catch (cleanupError) {
        console.warn('Forest wolf partial model cleanup failed.', cleanupError);
      }
    }
    if (!isForestLifecycleDisposed()) {
      forestLifecycle.fail();
      syncForestEnemyVisual();
    }
    console.warn('Forest wolf model could not be loaded; using the procedural fallback.', error);
  }
}
function ensureForestWolfLoaded() {
  if (!forestWolfLoadPromise) forestWolfLoadPromise = loadForestWolfModel();
  return forestWolfLoadPromise;
}
const beastHide = new THREE.MeshStandardMaterial({ color: '#263d3a', roughness: 0.82, metalness: 0.04 });
const beastFur = new THREE.MeshStandardMaterial({ color: '#40594d', roughness: 0.94 });
const beastBone = new THREE.MeshStandardMaterial({ color: '#b9c7ad', roughness: 0.48 });
const beastGlow = new THREE.MeshStandardMaterial({ color: '#9cf5d2', emissive: '#35d8a2', emissiveIntensity: 2.1, roughness: 0.2 });
const beastBody = addMesh(new THREE.SphereGeometry(0.9, 32, 24), beastHide, 0, 1.25, 0, forestBeastFallback);
beastBody.scale.set(1.25, 0.78, 1.68);
const beastChest = addMesh(new THREE.SphereGeometry(0.72, 24, 18), beastFur, 0, 1.35, 0.86, forestBeastFallback);
beastChest.scale.set(0.94, 1.05, 0.78);
const beastHead = new THREE.Group();
beastHead.position.set(0, 1.78, 1.28);
forestBeastFallback.add(beastHead);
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
      side * (0.42 - i * 0.035), 1.8 - i * 0.13, 0.68 - i * 0.48, forestBeastFallback);
    mane.rotation.z = side * -0.38;
  }
}
// Four articulated-looking legs with broad paws ground the creature's silhouette.
for (const side of [-1, 1]) {
  for (const frontLeg of [true, false]) {
    const z = frontLeg ? 0.92 : -1.05;
    const leg = addMesh(new THREE.CapsuleGeometry(0.19, 0.62, 8, 14), beastHide,
      side * 0.68, 0.58, z, forestBeastFallback);
    leg.rotation.x = frontLeg ? -0.08 : 0.12;
    const paw = addMesh(new THREE.SphereGeometry(0.25, 16, 12), beastFur,
      side * 0.68, 0.17, z + (frontLeg ? 0.12 : -0.12), forestBeastFallback);
    paw.scale.set(1.05, 0.55, 1.35);
    for (let claw = 0; claw < 3; claw += 1) {
      addMesh(new THREE.ConeGeometry(0.045, 0.18, 7), beastBone,
        side * 0.68 + (claw - 1) * 0.12, 0.09, z + (frontLeg ? 0.32 : 0.08), forestBeastFallback);
    }
  }
}
const tail = addMesh(new THREE.CapsuleGeometry(0.12, 0.9, 8, 12), beastFur, 0, 1.25, -1.65, forestBeastFallback);
tail.rotation.x = -0.8;
addMesh(new THREE.SphereGeometry(0.22, 14, 10), beastGlow, 0, 1.65, -2.12, forestBeastFallback);
forestBeast.visible = false;
syncForestEnemyVisual();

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


function isBlocked(x: number, z: number): boolean {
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
  const nearElder = hero.position.distanceTo(elder.position) < 3.8;
  const nearRize = state.chapterStage === 3 && hero.position.distanceTo(rize.position) < 4.2;
  const nearKing = state.chapterStage === 4 && hero.position.distanceTo(king.position) < 4.5;
  const nearGran = state.chapterStage === 5 && hero.position.distanceTo(gran.position) < 4.5;
  const villager = nearestVillager();
  const villagerIndex = villager ? villagers.indexOf(villager) : -1;
  const label = nearElder ? '村長と話す' : nearRize ? 'リゼと話す' : nearKing ? '王に謁見する' : nearGran ? 'グランと話す' : villager ? `${villagerNames[villagerIndex]}と話す` : '調べる';
  $('interact').textContent = label;
}

function updateHud() {
  renderHudPanel({
    hp: String(state.hp),
    mp: String(state.mp),
    memory: String(state.memory),
    objective: [
      '村長に近づいて「話す」',
      '森の青白い結晶に近づいて「調べる」',
      '遺跡の紫色の結晶に近づいて「調べる」',
      '南の道にいるリゼに近づいて「話す」',
      '東の王城前にいる王に近づいて「謁見する」',
      '王都の鍛冶場にいるグランに近づいて「話す」',
      '時環の前で3人の力を試そう',
      '時環を調べて次の時代へ',
      '第1章クリア'
    ][state.chapterStage]
  }, {
    hp: $('hp'),
    mp: $('mp'),
    memory: $('memory'),
    objective: $('objective')
  });
  updateInteractLabel();
  forestMarker.group.visible = state.chapterStage === 1;
  ruinMarker.group.visible = state.chapterStage === 2;
  rize.visible = state.chapterStage >= 3;
  king.visible = state.chapterStage >= 4;
  kingCourt.visible = state.chapterStage >= 4;
  royalTown.visible = state.chapterStage >= 4;
  gran.visible = state.chapterStage >= 5;
  smithAnvil.visible = state.chapterStage >= 4;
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
  narrativeScreens.renderOpening(openingIndex, openingLines);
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
    // On a fresh start, show the complete authored cast before normal play.
    // Closing the gallery restores the opening scene and its story visibility.
    openCharacterGallery();
    updateHud();
  }, 900);
}

const dialogueSession = new DialogueSessionController();
function renderDialogue() {
  narrativeScreens.renderDialogue(dialogueSession.current);
  state = { ...state, dialogueOpen: dialogueSession.isActive };
}
function showDialogue(lines: DialogueLine[]) {
  dialogueSession.start(lines);
  renderDialogue();
}
function advanceDialogueView() {
  if (!dialogueSession.isActive) return;
  dialogueSession.advance();
  renderDialogue();
}

function showMessage(message: string) {
  messageToast.show(message);
}
function updateEnemyHud() {
  const labels: Record<EnemyIntent, string> = {
    claw: '爪撃',
    'time-pulse': '時蝕波',
    'rift-rush': '裂け目突進'
  };
  renderBattleStatusPanel({
    enemyName: battleEncounter.purpose === 'party-trial' ? '時環の守護獣' : '時蝕の獣',
    hp: battleEncounter.enemyHp,
    maxHp: battleEncounter.enemyMaxHp,
    intentLabel: labels[getEnemyIntent(battleEncounter.turn)]
  }, battleStatusPanelElements);
}

function interact() {
  if (dialogueSession.isActive) {
    advanceDialogueView();
    return;
  }
  if (battleEncounter.active) {
    showMessage('時蝕の獣と対峙している。右側の「攻撃」で戦おう。');
    return;
  }
  if (state.chapterStage === 0 && hero.position.distanceTo(elder.position) < 3.8) {
    state = { ...state, chapterStage: 1 };
    showDialogue([
      { speaker: '村長', text: 'レオン、森の奥で時の流れが乱れている。近づいた者の記憶まで奪うほどじゃ。' },
      { speaker: '村長', text: '青白い光を見つけたら、慎重に調べておくれ。村の未来がかかっている。' }
    ]);
  } else if (state.chapterStage === 1 && hero.position.distanceTo(forestPosition) < 3.8) {
    battleEncounter = startBattleEncounter(battleEncounter, 'forest', forestWolfData.stats.hp);
    void ensureForestWolfLoaded();
    syncForestEnemyVisual();
    playForestWolfAnimation('alert');
    forestBeast.position.copy(forestPosition);
    forestBeast.visible = true;
    battleActionPanel.setVisibility({
      leon: false,
      seria: false,
      gran: state.chapterStage < 5,
      combo: state.chapterStage < 5
    });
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
    battleEncounter = startBattleEncounter(battleEncounter, 'party-trial', 150);
    syncForestEnemyVisual();
    forestBeast.position.copy(portalPosition).add(new THREE.Vector3(0, 0, -2));
    forestBeast.visible = true;
    battleActionPanel.setVisibility({ leon: false, seria: false, gran: false, combo: false });
    updateEnemyHud();
    $('objective').textContent = '時環の守護獣を3人で倒す';
    showDialogue([
      { speaker: 'レオン', text: '時環が反応している……何かが向こう側から近づいてくる！' },
      { speaker: 'グラン', text: 'ここは俺たちの力を合わせる時だ。レオン、セリア、準備はいいか！' }
    ]);
  } else if (state.chapterStage === 7 && hero.position.distanceTo(portalPosition) < 5) {
    state = { ...state, chapterStage: 8 };
    showMessage('時環がまばゆい光を放つ—— 第1章「時の目覚め」達成！ 王妃の謎は、まだ誰にも分からない。');
  } else if (nearestVillager()) {
    const person = nearestVillager()!;
    const index = villagers.indexOf(person);
    showDialogue([{ speaker: villagerNames[index] ?? '村人', text: villagerDialogue[index] ?? 'この村に、また穏やかな時間が戻りますように。' }]);
  } else {
    const target = ['村長の近くまで移動して「話す」を押そう', '森の青白い結晶まで移動して「調べる」を押そう', '遺跡の紫色の結晶まで移動して「調べる」を押そう', '南の道にいるリゼまで移動して「話す」を押そう', '東の王城前にいる王に会おう', '王都の鍛冶場にいるグランに会おう', '時環の前で3人の力を試そう', '時環を調べて次の時代へ進もう', '第1章クリア！'][state.chapterStage];
    showMessage(target);
  }
  updateHud();
}

$('zoom-in').addEventListener('click', () => changeCameraZoom(-0.12));
$('zoom-out').addEventListener('click', () => changeCameraZoom(0.12));

const gameControlsBinding = bindGameControls({
  isOpening: () => !$('opening').hidden,
  advanceOpening,
  isCharacterGalleryOpen: () => characterGalleryOpen,
  closeCharacterGallery,
  isDialogueOpen: () => dialogueSession.isActive,
  advanceDialogue: advanceDialogueView,
  interact
});
gameControls = gameControlsBinding.state;
releaseGameControls = gameControlsBinding.releaseAll;
worldLifecycle.registerDisposer(() => {
  gameControlsBinding.dispose();
  releaseGameControls = null;
});
function animatePartyAction(action: 'leon' | 'seria' | 'gran' | 'combo') {
  const actor = action === 'leon' ? hero : action === 'seria' ? seria : action === 'gran' ? gran : hero;
  const motion = action === 'leon' ? 'slash' : action === 'seria' ? 'heal' : action === 'gran' ? 'guard' : 'combo';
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
  if (battleEncounter.enemyHp > 0) return false;
  battleEncounter = endBattleEncounter(battleEncounter);
  if (battleEncounter.purpose === 'forest' && forestWolfModelLoaded) {
    playForestWolfAnimation('death');
    window.setTimeout(() => { if (!battleEncounter.active) forestBeast.visible = false; }, 1400);
  } else {
    forestBeast.visible = false;
  }
  battleActionPanel.setVisibility({ leon: true, seria: true, gran: true, combo: true });
  renderBattleStatusPanel(null, battleStatusPanelElements);
  if (battleEncounter.purpose === 'forest') {
    state = { ...state, chapterStage: 2, memory: 1 };
    showMessage('時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。');
  } else {
    state = { ...state, chapterStage: 7, memory: 4 };
    showDialogue([
      { speaker: 'グラン', text: '今の連携、見事だった。これなら時環の向こうでも戦える。' },
      { speaker: 'セリア', text: '三人の力が重なった時、時環が応えてくれたみたい。' },
      { speaker: 'レオン', text: 'ああ。ここからが本当の旅の始まりだ。行こう！' }
    ]);
  }
  updateHud();
  return true;
}
function performPartyAction(action: 'leon' | 'seria' | 'gran' | 'combo') {
  if (!battleEncounter.active) return;
  const result = resolvePartyBattleTurn({
    playerHp: state.hp,
    playerMp: state.mp,
    enemyHp: battleEncounter.enemyHp,
    enemyMaxHp: battleEncounter.enemyMaxHp,
    turn: battleEncounter.turn
  }, action);
  if (!result.accepted) {
    showMessage(result.actionMessage);
    return;
  }

  state = { ...state, hp: result.state.playerHp, mp: result.state.playerMp };
  battleEncounter = applyBattleEncounterTurn(battleEncounter, {
    accepted: result.accepted,
    enemyHp: result.state.enemyHp,
    turn: result.state.turn
  });
  animatePartyAction(action);
  if (result.damage > 0) spawnHitEffect();
  forestBeast.rotation.y += 0.28;

  if (result.victory && finishBattle()) return;

  if (result.enemyDamage > 0) {
    if (battleEncounter.purpose === 'forest') playForestWolfAnimation('attack');
    battleMotions.push({ actor: hero, action: 'hurt', elapsed: 0, duration: 0.38, origin: hero.position.clone() });
    enemyLunge = 1;
    enemyLungeOrigin = forestBeast.position.clone();
  }
  updateEnemyHud();
  updateHud();
  const enemyResult = result.enemyDamage > 0
    ? `${result.enemyMessage}（HP -${result.enemyDamage}）`
    : result.enemyMessage;
  showMessage(`${result.actionMessage} ${enemyResult}`.trim());
}
const battleActionPanel = new BattleActionPanel({
  leon: () => performPartyAction('leon'),
  seria: () => performPartyAction('seria'),
  gran: () => performPartyAction('gran'),
  combo: () => performPartyAction('combo')
});
worldLifecycle.registerDisposer(() => battleActionPanel.dispose());
function saveGame(showFeedback = false) {
  const saved = saveGameState(() => window.localStorage, { ...state, dialogueOpen: false });
  if (showFeedback) {
    showMessage(saved
      ? '冒険の記録を保存しました'
      : '保存できませんでした。端末の空き容量を確認してください');
  }
  return saved;
}
$('save').addEventListener('click', () => saveGame(true));
// Preserve progress if Safari is closed, backgrounded, or the page is reloaded.
window.addEventListener('pagehide', () => saveGame());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame();
});
let autosaveElapsed = 0;
$('load').addEventListener('click', () => {
  const raw = readGameSave(window.localStorage);
  if (!raw) {
    showMessage('セーブデータがありません');
    return;
  }
  try {
    state = { ...deserializeState(raw), dialogueOpen: false };
    dialogueSession.clear();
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
  const callbackStartedAt = performance.now();
  debugAnimationFrames += 1;
  const callbackTimestamp = callbackStartedAt;
  debugFrameDiagnostics = {
    ...debugFrameDiagnostics,
    callbackCount: debugFrameDiagnostics.callbackCount + 1,
    lastInterval: debugFrameDiagnostics.lastTimestamp > 0
      ? callbackTimestamp - debugFrameDiagnostics.lastTimestamp
      : 0,
    lastTimestamp: callbackTimestamp
  };
  const frameDelta = clock.getDelta();
  debugFrameDiagnostics.rawDelta = frameDelta;
  const delta = Math.min(frameDelta, 0.05);
  debugLastDelta = delta;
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
    forestBeast.position.lerpVectors(enemyLungeOrigin, enemyLungeOrigin.clone().add(new THREE.Vector3(0, 0, 0.7)), Math.sin(lungeProgress * Math.PI));
    if (enemyLunge === 0) {
      forestBeast.position.copy(enemyLungeOrigin);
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
  const movementUpdateStartedAt = performance.now();
  performance.clearMarks('game:movement-update:start');
  performance.clearMarks('game:movement-update:end');
  performance.mark('game:movement-update:start');
  const direction = gameControls?.resolveDirection();
  let isWalking = false;
  debugMovementStatus = !direction ? 'no-input'
    : battleEncounter.active ? 'battle'
    : dialogueSession.isActive ? 'dialogue'
    : state.dialogueOpen ? 'stale-dialogue-state'
    : 'moving';
  if (direction && !battleEncounter.active && !dialogueSession.isActive) {
    const before = { x: state.x, z: state.z };
    const running = gameControls?.isRunning() ?? false;
    const proposed = movePlayer(state, direction, delta, running ? 8.0 : 5.2);
    // Resolve each axis independently so the player can slide along walls.
    const blockedX = isBlocked(proposed.x, state.z);
    const nextX = blockedX ? state.x : proposed.x;
    const blockedZ = isBlocked(nextX, proposed.z);
    const nextZ = blockedZ ? state.z : proposed.z;
    if (blockedX || blockedZ) debugMovementStatus = 'collision';
    state = { ...state, x: nextX, z: nextZ };
    isWalking = Math.abs(state.x - hero.position.x) + Math.abs(state.z - hero.position.z) > 0.0001;
    hero.position.set(state.x, (activeInterior ? 0 : getTerrainHeightAt(state.x, state.z)) + (isWalking ? Math.abs(Math.sin(time * 11)) * 0.045 : 0), state.z);
    hero.rotation.y = ({ up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 })[direction];
    debugFrameDiagnostics = {
      ...debugFrameDiagnostics,
      movementUpdateCount: debugFrameDiagnostics.movementUpdateCount + 1,
      lastMovement: {
        direction,
        before,
        proposed: { x: proposed.x, z: proposed.z },
        blockedX,
        blockedZ,
        after: { x: state.x, z: state.z },
        hero: { x: hero.position.x, z: hero.position.z }
      }
    };
  } else if (!battleMotions.some((motion) => motion.actor === hero)) {
    hero.position.y = activeInterior ? 0 : getTerrainHeightAt(state.x, state.z);
  }
  const movementUpdateEndedAt = performance.now();
  performance.mark('game:movement-update:end');
  residentAnimators.forEach((animator, index) => {
    const person = villagers[index];
    if (!person) return;
    // The sampled displacement was produced during the previous frame, so
    // pair it with that frame's duration rather than the current frame's delta.
    const speed = animator.movementSpeed.update(person.group.position, frameDelta);
    // Keep Leon's walk/run showcase deterministic across desktop and mobile
    // frame pacing; use the same slow patrol cycle to alternate both clips.
    const leonPatrolMode = animator.id === 'leon-villager'
      ? Math.sin(time * 0.42) > 0.15
      : speed > 0.85;
    const next = speed > 0.035
      ? (leonPatrolMode && animator.run ? animator.run : animator.walk ?? animator.idle)
      : animator.idle;
    if (next !== animator.active) {
      next.reset();
      next.enabled = true;
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.fadeIn(0.24).play();
      animator.active.fadeOut(0.24);
      animator.active = next;
    }
    animator.mixer.update(delta);
  });
  forestWolfMixer?.update(delta);
  updateInteractLabel();
  updateInterior();
  // One reusable locomotion component drives every visible party member.
  // Followers are animated from their actual world-space movement, not the
  // protagonist's input, so they naturally ease in/out as they catch up.
  for (const actor of [hero, seria, rize, gran, gear, asha, zelevan]) {
    if (!actor.visible) continue;
    ensurePartyAsset(actor);
    const animator = actor.userData.animator as CharacterAnimationController | undefined;
    if (animator) {
      animator.update(delta);
    } else if (!battleMotions.some((motion) => motion.actor === actor)) {
      const moving = updateCharacterLocomotion(actor, delta);
      if (actor === gear && actor.userData.glbModel) {
        const model = actor.userData.glbModel as THREE.Object3D;
        const baseY = Number(model.userData.baseY ?? 0);
        const phase = time * (moving ? 7.2 : 1.3);
        model.position.y = baseY + (moving
          ? 0.045 + Math.abs(Math.sin(phase)) * 0.035
          : Math.sin(phase) * 0.012);
        model.rotation.z = moving ? Math.sin(phase) * 0.05 : Math.sin(phase) * 0.012;
      }
    }
  }
  const activeHouse = activeInterior
    ? houses[houseInteriors.indexOf(activeInterior)]
    : undefined;
  houses.forEach((house) => {
    // Remove the opaque shell from view while inside; the separate furnished room remains visible.
    house.visible = house !== activeHouse;
  });
  if (characterGalleryOpen) {
    // Runtime systems above may update visibility (for example, house shells).
    // Re-apply the gallery's scene isolation immediately before rendering so
    // world objects cannot reappear while the single-character review is open.
    scene.children.forEach((object) => {
      if (object === ground || object instanceof THREE.Light || partyActorsForDebug.has(object as THREE.Group)) return;
      object.visible = false;
    });
    galleryCameraControls.update(delta);
  } else {
    const cameraOffset = activeInterior
      ? new THREE.Vector3(0, 7.2, 6.0).multiplyScalar(cameraZoom)
      : new THREE.Vector3(4.5, 5.4, 7.6).multiplyScalar(cameraZoom);
    const desiredCamera = hero.position.clone().add(cameraOffset);
    camera.position.lerp(desiredCamera, 1 - Math.pow(0.001, delta));
    const lookTarget = activeInterior
      ? new THREE.Vector3(activeInterior.x, 0.7, activeInterior.z)
      : hero.position.clone().add(new THREE.Vector3(0, 1, -1.8));
    camera.lookAt(lookTarget);
  }
  portal.rotation.y = Math.sin(time * 0.35) * 0.13;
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
  villagers.forEach((person, index) => {
    // The guard patrols a wider loop; other residents take short, unhurried steps.
    const patrol = index === 7 || index === 0;
    const pace = patrol ? 1.15 : 0.34;
    const radius = patrol ? 0.82 : 0.28;
    // Leon's patrol alternates between an easy walk and a brisk run instead of
    // holding one constant speed; the guard keeps the steady patrol pace.
    const patrolPhase = index === 0
      ? time * 0.95 + Math.sin(time * 0.42) * 0.55
      : time * pace;
    person.group.position.x = person.homeX + Math.sin(patrolPhase + person.phase) * radius;
    person.group.position.z = person.homeZ + Math.cos(patrolPhase * 0.85 + person.phase) * radius * 0.78;
    const idle = time * 0.72 + person.phase;
    person.group.position.y = getTerrainHeightAt(person.group.position.x, person.group.position.z) + Math.abs(Math.sin(time * 1.7 + person.phase)) * 0.025;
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
  elder.position.y = getTerrainHeightAt(elder.position.x, elder.position.z) + Math.sin(time * 1.5) * 0.025;
  const granMotionActive = battleMotions.some((motion) => motion.actor === gran);
  const seriaMotionActive = battleMotions.some((motion) => motion.actor === seria);
  if (!characterGalleryOpen && gran.visible && !granMotionActive) {
    const granTargetData = getFollowerTarget(hero.position, hero.rotation.y, [-1.05, 0, -1.55]);
    const granTarget = new THREE.Vector3(granTargetData.x, granTargetData.y, granTargetData.z);
    gran.position.lerp(granTarget, 1 - Math.pow(0.0008, delta));
    gran.position.y = (activeInterior ? 0 : getTerrainHeightAt(gran.position.x, gran.position.z)) + Math.abs(Math.sin(time * 1.45 + 1.1)) * 0.02;
    gran.rotation.y = hero.rotation.y;
  }
  if (!characterGalleryOpen && seria.visible && !seriaMotionActive) {
    const companionTargetData = getFollowerTarget(hero.position, hero.rotation.y, [0.95, 0, -1.65]);
    const companionTarget = new THREE.Vector3(companionTargetData.x, companionTargetData.y, companionTargetData.z);
    seria.position.lerp(companionTarget, 1 - Math.pow(0.0005, delta));
    seria.position.y = (activeInterior ? 0 : getTerrainHeightAt(seria.position.x, seria.position.z)) + Math.abs(Math.sin(time * 1.7 + 0.8)) * 0.025;
    // Party members travel in the same direction as the protagonist instead of
    // staring at the protagonist's previous world position.
    seria.rotation.y = hero.rotation.y;
  }
  if (battleEncounter.active) {
    forestBeast.position.y = 0.035 + Math.abs(Math.sin(time * 2.2)) * 0.045;
  } else {
    forestBeast.position.y = Math.sin(time * 1.6) * 0.025;
  }
  if (!characterGalleryOpen) rize.position.y = getTerrainHeightAt(rize.position.x, rize.position.z) + Math.sin(time * 1.8) * 0.04;
  if (!characterGalleryOpen) gear.position.y = getTerrainHeightAt(gear.position.x, gear.position.z) + (gear.visible ? Math.sin(time * 1.4) * 0.035 : 0);
  if (!characterGalleryOpen) asha.position.y = getTerrainHeightAt(asha.position.x, asha.position.z) + (asha.visible ? Math.abs(Math.sin(time * 1.9)) * 0.018 : 0);
  if (!characterGalleryOpen) zelevan.position.y = getTerrainHeightAt(zelevan.position.x, zelevan.position.z) + (zelevan.visible ? Math.sin(time * 1.1) * 0.06 : 0);
  const renderStartedAt = performance.now();
  performance.clearMarks('game:render:start');
  performance.clearMarks('game:render:end');
  performance.mark('game:render:start');
  renderer.render(scene, camera);
  const renderEndedAt = performance.now();
  performance.mark('game:render:end');
  debugFrameDiagnostics = {
    ...debugFrameDiagnostics,
    frameIndex: debugFrameDiagnostics.frameIndex + 1,
    callbackDuration: renderEndedAt - callbackStartedAt,
    movementUpdateDuration: movementUpdateEndedAt - movementUpdateStartedAt,
    renderDuration: renderEndedAt - renderStartedAt,
    movementToRenderGap: renderStartedAt - movementUpdateEndedAt,
    renderStartedAt,
    renderEndedAt
  };
}
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(renderPixelRatio);
  if (characterGalleryOpen) updateGalleryCamera();
});
boot.remove();
$('hud').hidden = true;
$('opening').hidden = true;
renderOpening();
updateHud();
renderer.setAnimationLoop(animate);
// Reveal the opening only after all controls and the render loop are ready.
// This prevents taps during module startup from being silently discarded.
debugRuntimeReady = true;
$('opening').hidden = false;

renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  renderer.setAnimationLoop(null);
  showMessage('3D描画が一時停止しました。端末の状態を確認しています。');
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  renderer.setAnimationLoop(animate);
  showMessage('3D描画を再開しました。');
});
// The earlier pagehide listener disposes the complete scene scope in dependency order.
