import * as THREE from 'three';
import { normalizeCharacterModel, type CharacterForwardAxis } from './model-bounds';
import { closeImageSourceOnce } from '../asset-manager';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import { CharacterComponent } from './component';
import type { CharacterDesignId } from './designs';
import type { SceneLifecycle } from '../scene-lifecycle';

export type PartyCharacterId = CharacterDesignId;
export type CharacterMotion = 'idle' | 'walk' | 'run' | 'attack' | 'hurt' | 'victory';

const CHARACTER_ASSET_PATH = '/assets/characters';
let characterSceneLifecycle: SceneLifecycle | null = null;
let characterSceneCleanupComplete = false;
const characterImageCleanupLifecycles = new WeakSet<SceneLifecycle>();
const characterRoots = new Set<THREE.Group>();
const disposedCharacterRoots = new WeakSet<THREE.Object3D>();
const inFlight = new Map<PartyCharacterId, Promise<GLTF>>();
const loadedCharacterAssets = new Map<PartyCharacterId, GLTF>();
const characterImageSources = new Set<{ close(): void }>();

function runCharacterCleanup(operations: readonly (() => void)[]): void {
  let hasError = false;
  let firstError: unknown;
  for (const operation of operations) {
    try {
      operation();
    } catch (error) {
      if (!hasError) firstError = error;
      hasError = true;
    }
  }
  if (hasError) throw firstError;
}

function collectCharacterImageSources(root: THREE.Object3D): void {
  const collect = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    const candidate = value as { close?: unknown };
    if (typeof candidate.close === 'function') {
      characterImageSources.add(value as { close(): void });
      return;
    }
    if (Array.isArray(value)) value.forEach(collect);
  };
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const line = object as THREE.Line;
    const points = object as THREE.Points;
    if (!mesh.isMesh && !line.isLine && !points.isPoints) return;
    const textures = new Set<THREE.Texture>();
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      collectCharacterTextures(material, textures, new WeakSet<object>());
    }
    textures.forEach((texture) => collect(texture.image));
  });
}

function closeCharacterImageSources(): void {
  let hasError = false;
  let firstError: unknown;
  for (const source of characterImageSources) {
    try {
      closeImageSourceOnce(source);
    } catch (error) {
      if (!hasError) firstError = error;
      hasError = true;
    }
  }
  characterImageSources.clear();
  if (hasError) throw firstError;
}

/** Releases a GLTF result that arrived after its owning character actor was disposed. */
export function releaseLateCharacterAssetIfDisposed(
  component: CharacterComponent,
  root: THREE.Object3D
): boolean {
  if (component.state !== 'disposed') return false;
  disposeCharacterSourceAsset(root);
  return true;
}

/** Releases every source GLTF even if an individual resource disposer throws. */
export function disposeCharacterSourceAssets(roots: readonly THREE.Object3D[]): void {
  const uniqueRoots = [...new Set(roots)];
  runCharacterCleanup(uniqueRoots.map((root) => () => disposeCharacterSourceAsset(root)));
}

/** Releases a source GLTF after its cloned instances have taken ownership of texture objects. */
export function disposeCharacterSourceAsset(root: THREE.Object3D): void {
  runCharacterCleanup([
    () => collectCharacterImageSources(root),
    () => disposeCharacter(root),
    ...(!characterSceneLifecycle || characterSceneCleanupComplete ? [closeCharacterImageSources] : [])
  ]);
}

/** Registers ImageBitmap closure as the final scene teardown operation. */
export function registerCharacterImageSourceCleanup(lifecycle: SceneLifecycle): void {
  if (characterImageCleanupLifecycles.has(lifecycle)) return;
  characterImageCleanupLifecycles.add(lifecycle);
  lifecycle.registerDisposer(() => {
    characterSceneCleanupComplete = true;
    closeCharacterImageSources();
  });
}

/** Connects character visual, animation and cached source-asset owners to the active world scene scope. */
export function configureCharacterSceneLifecycle(lifecycle: SceneLifecycle): void {
  characterSceneLifecycle = lifecycle;
  characterSceneCleanupComplete = false;
  registerCharacterImageSourceCleanup(lifecycle);
  // KTX2Loader owns a worker pool; release it after all scene assets and instances.
  lifecycle.registerDisposer(() => {
    const loaderToDispose = ktx2Loader;
    ktx2Loader = null;
    loaderToDispose?.dispose();
  });
  lifecycle.registerDisposer(() => {
    const roots = [...characterRoots];
    runCharacterCleanup([
      ...roots.map((root) => () => disposeCharacter(root)),
      () => characterRoots.clear()
    ]);
  });
  lifecycle.registerDisposer(() => {
    const cleanup: Array<() => void> = [];
    for (const gltf of loadedCharacterAssets.values()) {
      cleanup.push(
        () => collectCharacterImageSources(gltf.scene),
        () => disposeCharacter(gltf.scene)
      );
    }
    cleanup.push(
      () => loadedCharacterAssets.clear(),
      () => inFlight.clear()
    );
    runCharacterCleanup(cleanup);
  });
}
// Character GLBs are bundled with Vite's public assets and served by the same
// Cloudflare Workers static-assets deployment as the game. No external bucket is used.
// The generated manifest exposes only verified party GLBs; no external model host is used.
export const CHARACTER_ASSETS_CONFIGURED = true;
const TARGET_HEIGHT: Record<PartyCharacterId, number> = {
  leon: 2.42, seria: 1.92, rize: 1.48, gran: 2.18, gear: 1.55, asha: 1.82, zelevan: 2.08
};
// Keep source-axis metadata per static character; future static assets must declare their authored forward axis here.
const STATIC_CHARACTER_FORWARD_AXIS: Readonly<Record<'gear', CharacterForwardAxis>> = {
  gear: '+X'
};
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
let ktx2Loader: KTX2Loader | null = null;

/** Configure GPU-native Basis/KTX2 texture decoding after WebGLRenderer creation. */
export function configureCharacterAssetLoaders(renderer: THREE.WebGLRenderer): void {
  if (ktx2Loader) return;
  ktx2Loader = new KTX2Loader()
    .setTranscoderPath(`${import.meta.env.BASE_URL}basis/`)
    .setWorkerLimit(2)
    .detectSupport(renderer);
  loader.setKTX2Loader(ktx2Loader);
}

/**
 * Creates an independently disposable instance from a cached GLTF scene.
 * SkeletonUtils.clone() intentionally shares geometry and materials; clone
 * those resources (and their textures) so disposing one actor cannot invalidate
 * the cached source or another actor created from the same GLTF.
 */
type CharacterRenderable = THREE.Mesh | THREE.Line | THREE.Points;

interface CharacterCloneResourceScope {
  readonly geometries: Set<THREE.BufferGeometry>;
  readonly materials: Set<THREE.Material>;
  readonly textures: Set<THREE.Texture>;
  readonly skeletons: Set<THREE.Skeleton>;
  readonly instancedMeshes: Set<THREE.InstancedMesh>;
}

function createCharacterCloneResourceScope(): CharacterCloneResourceScope {
  return {
    geometries: new Set(),
    materials: new Set(),
    textures: new Set(),
    skeletons: new Set(),
    instancedMeshes: new Set()
  };
}

/** Releases only resources created by an incomplete character clone. */
function disposeCharacterCloneResourceScope(scope: CharacterCloneResourceScope): void {
  runCharacterCleanup([
    ...[...scope.instancedMeshes].map((mesh) => () => mesh.dispose()),
    ...[...scope.geometries].map((geometry) => () => geometry.dispose()),
    ...[...scope.skeletons].map((skeleton) => () => skeleton.dispose()),
    ...[...scope.materials].map((material) => () => material.dispose()),
    ...[...scope.textures].map((texture) => () => texture.dispose())
  ]);
}

function cloneCharacterMeshResourcesWithScope(
  mesh: CharacterRenderable,
  textures: Map<THREE.Texture, THREE.Texture>,
  scope: CharacterCloneResourceScope
): void {
  const texturesCreatedHere: Array<readonly [THREE.Texture, THREE.Texture]> = [];
  try {
    const geometry = mesh.geometry.clone();
    scope.geometries.add(geometry);

    const cloneTexture = (texture: THREE.Texture): THREE.Texture => {
      const cached = textures.get(texture);
      if (cached) return cached;
      const cloned = texture.clone();
      textures.set(texture, cloned);
      texturesCreatedHere.push([texture, cloned]);
      scope.textures.add(cloned);
      return cloned;
    };

    const cloneMaterial = (sourceMaterial: THREE.Material): THREE.Material => {
      const material = sourceMaterial.clone();
      scope.materials.add(material);
      for (const [key, value] of Object.entries(material)) {
        if (value instanceof THREE.Texture) {
          (material as unknown as Record<string, unknown>)[key] = cloneTexture(value);
        }
      }
      return material;
    };

    const material = Array.isArray(mesh.material)
      ? mesh.material.map(cloneMaterial)
      : cloneMaterial(mesh.material);
    // Transfer ownership only after every clone operation for this mesh succeeds.
    mesh.geometry = geometry;
    mesh.material = material;
  } catch (error) {
    for (const [source, cloned] of texturesCreatedHere) {
      if (textures.get(source) === cloned) textures.delete(source);
    }
    throw error;
  }
}

export function cloneCharacterMeshResources(
  mesh: CharacterRenderable,
  textures: Map<THREE.Texture, THREE.Texture> = new Map()
): void {
  const scope = createCharacterCloneResourceScope();
  try {
    cloneCharacterMeshResourcesWithScope(mesh, textures, scope);
  } catch (error) {
    try {
      disposeCharacterCloneResourceScope(scope);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Character mesh clone and cleanup both failed');
    }
    throw error;
  }
}

/**
 * Creates a fully independent character instance from a cached GLTF scene.
 * SkeletonUtils.clone() intentionally shares geometry and materials; clone
 * those resources (and their textures) so disposing one actor cannot invalidate
 * the cached source or another actor created from the same GLTF.
 */
export function cloneCharacterScene(source: THREE.Object3D): THREE.Object3D {
  const instance = cloneSkinnedModel(source);
  const scope = createCharacterCloneResourceScope();
  const textures = new Map<THREE.Texture, THREE.Texture>();

  try {
    // Collect every per-instance skeleton/buffer before cloning can fail partway
    // through the renderable tree.
    instance.traverse((object) => {
      if (object instanceof THREE.SkinnedMesh) scope.skeletons.add(object.skeleton);
      const instanced = object as THREE.InstancedMesh;
      if (instanced.isInstancedMesh) scope.instancedMeshes.add(instanced);
    });
    instance.traverse((object) => {
      const mesh = object as THREE.Mesh;
      const line = object as THREE.Line;
      const points = object as THREE.Points;
      if (mesh.isMesh || line.isLine || points.isPoints) {
        cloneCharacterMeshResourcesWithScope(object as CharacterRenderable, textures, scope);
      }
    });
    return instance;
  } catch (error) {
    try {
      runCharacterCleanup([
        () => disposeCharacterCloneResourceScope(scope),
        () => instance.removeFromParent()
      ]);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Character scene clone and cleanup both failed');
    }
    throw error;
  }
}

function loadGLTF(id: PartyCharacterId): Promise<GLTF> {
  if (!CHARACTER_ASSETS_CONFIGURED) return Promise.reject(new Error('Bundled character assets are disabled'));
  if (characterSceneLifecycle?.isDisposed) {
    return Promise.reject(new Error('Character scene has been disposed'));
  }
  const cached = inFlight.get(id);
  if (cached) return cached;
  const request = loader.loadAsync(`${CHARACTER_ASSET_PATH}/${id}.glb`).then((gltf) => {
    if (characterSceneLifecycle?.isDisposed) {
      disposeCharacterSourceAsset(gltf.scene);
      throw new Error('Character scene has been disposed');
    }
    loadedCharacterAssets.set(id, gltf);
    return gltf;
  });
  inFlight.set(id, request);
  request.catch(() => inFlight.delete(id));
  return request;
}

/** Returns a clip containing only bindings resolvable by the destination rig. */
export function filterAnimationClipForRig(
  clip: THREE.AnimationClip,
  root: THREE.Object3D
): THREE.AnimationClip {
  const nodeNames = new Set<string>();
  root.traverse((object) => nodeNames.add(object.name));
  const tracks = clip.tracks.filter((track) => {
    try {
      const { nodeName } = THREE.PropertyBinding.parseTrackName(track.name);
      return nodeNames.has(nodeName);
    } catch {
      return false;
    }
  });
  return tracks.length === clip.tracks.length
    ? clip
    : new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
}

/** Attach the character runtime's shared KTX2 worker pool to another GLTF loader. */
export function configureSharedCharacterKTX2Loader(target: GLTFLoader): void {
  if (ktx2Loader) target.setKTX2Loader(ktx2Loader);
}

export function classifyCharacterMotion(name: string): CharacterMotion | null {
  if (/idle|stand|breath/i.test(name)) return 'idle';
  if (/walk|walking/i.test(name)) return 'walk';
  if (/run|jog|sprint/i.test(name)) return 'run';
  if (/attack|slash|cast|skill|punch|kick/i.test(name)) return 'attack';
  if (/hurt|hit|damage|stagger/i.test(name)) return 'hurt';
  if (/victory|win|cheer/i.test(name)) return 'victory';
  return null;
}

export function selectLocomotionMotion(
  speed: number,
  hasWalk: boolean,
  hasRun: boolean
): 'idle' | 'walk' | 'run' {
  if (!Number.isFinite(speed) || speed < 0.15) return 'idle';
  if (speed >= 6.5 && hasRun) return 'run';
  return hasWalk ? 'walk' : 'idle';
}

function makeInPlace(clip: THREE.AnimationClip): THREE.AnimationClip {
  const copy = clip.clone();
  // Keep exported node names intact: GLTFLoader binds tracks by exact node name.
  const hips = copy.tracks.find((track) => /(?:^|[.:])(?:mixamorig)?hips\.position$/i.test(track.name));
  if (hips && hips.values.length >= 3) {
    const values = hips.values;
    const x = values[0];
    const z = values[2];
    for (let i = 0; i < values.length; i += 3) {
      values[i] = x;
      values[i + 2] = z;
    }
  }
  return copy;
}

function collectCharacterTextures(
  value: unknown,
  textures: Set<THREE.Texture>,
  visited: WeakSet<object>
): void {
  if (!value || typeof value !== 'object') return;
  const candidate = value as THREE.Texture;
  if (candidate.isTexture) {
    textures.add(candidate);
    return;
  }
  if (visited.has(value)) return;
  visited.add(value);
  const children = Array.isArray(value)
    ? value
    : Object.values(value as Record<string, unknown>);
  children.forEach((child) => collectCharacterTextures(child, textures, visited));
}

function disposeMaterial(material: THREE.Material, textures: Set<THREE.Texture>): void {
  collectCharacterTextures(material, textures, new WeakSet<object>());
  material.dispose();
}

/** Disposes unique GPU resources across a group of roots without detaching them. */
export function disposeCharacterResources(roots: readonly THREE.Object3D[]): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  const instancedMeshes = new Set<THREE.InstancedMesh>();
  roots.forEach((root) => root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const line = object as THREE.Line;
    const points = object as THREE.Points;
    if (!mesh.isMesh && !line.isLine && !points.isPoints) return;
    geometries.add(mesh.geometry);
    if (mesh instanceof THREE.SkinnedMesh) skeletons.add(mesh.skeleton);
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) instancedMeshes.add(mesh as THREE.InstancedMesh);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
  }));
  const cleanup: Array<() => void> = [
    ...[...instancedMeshes].map((mesh) => () => mesh.dispose()),
    ...[...geometries].map((geometry) => () => geometry.dispose()),
    ...[...skeletons].map((skeleton) => () => skeleton.dispose()),
    ...[...materials].map((material) => () => disposeMaterial(material, textures)),
    // Materials populate the texture set during cleanup, so enumerate it only
    // after every material has had its disposal attempt.
    () => runCharacterCleanup([...textures].map((texture) => () => texture.dispose()))
  ];
  runCharacterCleanup(cleanup);
}

export function disposeCharacter(root: THREE.Object3D): void {
  if (disposedCharacterRoots.has(root)) return;
  // Character roots are terminal after release; guard overlapping lifecycle and
  // explicit cleanup paths from disposing the same GPU resources more than once.
  disposedCharacterRoots.add(root);
  const component = root.userData.characterComponent as CharacterComponent | undefined;
  const animator = root.userData.animator as CharacterAnimationController | undefined;
  runCharacterCleanup([
    () => component?.dispose(),
    () => animator?.dispose(),
    () => { delete root.userData.animator; },
    () => { delete root.userData.glbModel; },
    () => disposeCharacterResources([root]),
    () => root.removeFromParent(),
    () => characterRoots.delete(root as THREE.Group)
  ]);
}

export class CharacterAnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<CharacterMotion, THREE.AnimationAction>();
  private active: THREE.AnimationAction | null = null;
  private lastPosition = new THREE.Vector3();
  private disposed = false;
  private oneShotActive = false;
  private previewLocked = false;

  constructor(readonly root: THREE.Object3D, clips: THREE.AnimationClip[], private readonly motionRoot: THREE.Object3D = root) {
    this.mixer = new THREE.AnimationMixer(root);
    try {
      for (const sourceClip of clips) {
        const motion = classifyCharacterMotion(sourceClip.name);
        if (!motion || this.actions.has(motion)) continue;
        const action = this.mixer.clipAction(makeInPlace(sourceClip));
        this.actions.set(motion, action);
      }
      this.lastPosition.copy(motionRoot.position);
      this.mixer.addEventListener('finished', (event) => {
        if (event.action === this.active) {
          this.oneShotActive = false;
          this.play('idle');
        }
      });
      this.play('idle', 0);
    } catch (error) {
      // A partially constructed controller must not leave mixer bindings alive.
      try {
        this.dispose();
      } catch {
        // Preserve the construction error after attempting every cleanup step.
      }
      throw error;
    }
  }

  hasMotion(motion: CharacterMotion): boolean {
    return this.actions.has(motion);
  }

  getActiveMotion(): CharacterMotion | null {
    for (const [motion, action] of this.actions) {
      if (action === this.active) return motion;
    }
    return null;
  }

  play(motion: CharacterMotion, fadeSeconds = 0.22, preview = false): void {
    if (this.disposed) return;
    this.previewLocked = preview;
    const next = this.actions.get(motion)
      ?? (motion === 'run' ? this.actions.get('walk') : undefined)
      ?? (motion === 'idle' ? undefined : this.actions.get('idle'));
    if (!next || next === this.active) return;
    const oneShot = motion === 'attack' || motion === 'hurt' || motion === 'victory';
    this.oneShotActive = oneShot;
    next.reset();
    next.enabled = true;
    next.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
    next.clampWhenFinished = oneShot;
    next.fadeIn(fadeSeconds).play();
    if (this.active) this.active.fadeOut(fadeSeconds);
    this.active = next;
  }

  update(delta: number): void {
    if (this.disposed) return;
    const dx = this.motionRoot.position.x - this.lastPosition.x;
    const dz = this.motionRoot.position.z - this.lastPosition.z;
    const distance = Math.hypot(dx, dz);
    const speed = delta > 0 ? distance / delta : 0;
    this.lastPosition.copy(this.motionRoot.position);
    if (!this.oneShotActive && !this.previewLocked) {
      const motion = selectLocomotionMotion(speed, this.actions.has('walk'), this.actions.has('run'));
      const next = this.actions.get(motion);
      if (this.active !== next) this.play(motion);
    }
    this.mixer.update(delta);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    runCharacterCleanup([
      () => this.mixer.stopAllAction(),
      () => this.mixer.uncacheRoot(this.root),
      () => this.actions.clear(),
      () => { this.active = null; }
    ]);
  }
}

/** Get the visual lifecycle owner for an actor, preserving existing fallback children. */
export function getCharacterComponent(target: THREE.Group): CharacterComponent {
  const existing = target.userData.characterComponent as CharacterComponent | undefined;
  if (existing) return existing;
  const component = new CharacterComponent(target, {
    disposeObject: disposeCharacter,
    disposeFallbackNodes: disposeCharacterResources
  });
  target.userData.characterComponent = component;
  if (characterSceneLifecycle?.isDisposed) {
    // A component created after scene teardown must be terminal immediately;
    // otherwise a late GLTF completion could attach a model to the dead actor.
    component.dispose();
    disposeCharacter(target);
    return component;
  }
  if (characterSceneLifecycle) {
    characterRoots.add(target);
    characterSceneLifecycle.register(component);
  }
  return component;
}

export function failCharacterLoading(target: THREE.Group): void {
  getCharacterComponent(target).fail();
}

/** Loads one bundled, rigged GLB into an existing gameplay transform. */
export async function loadCharacterIntoGroup(
  id: PartyCharacterId,
  target: THREE.Group
): Promise<CharacterAnimationController> {
  const lifecycle = getCharacterComponent(target);
  lifecycle.beginLoading();
  const gltf = await loadGLTF(id);
  const model = cloneCharacterScene(gltf.scene);
  model.name = `${id}_glb`;
  let hasSkinnedMesh = false;
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh instanceof THREE.SkinnedMesh) hasSkinnedMesh = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
  });

  // Reject incomplete exports before replacing the visible local character.
  const availableClips = gltf.animations;
  const hasLocomotionClip = availableClips.some((clip) =>
    /idle|stand|breath|walk|walking/i.test(clip.name)
  );
  if (!hasSkinnedMesh) {
    disposeCharacter(model);
    throw new Error(`${id}.glb does not contain a skinned mesh`);
  }
  if (!hasLocomotionClip) {
    disposeCharacter(model);
    throw new Error(`${id}.glb has no named idle or walk animation`);
  }

  try {
    // Keep the gameplay actor as the movement root; normalize only the child GLB.
    model.scale.setScalar(1);
    normalizeCharacterModel(model, TARGET_HEIGHT[id]);
  } catch (error) {
    disposeCharacter(model);
    throw error;
  }
  // The authored local model remains visible until the external rig is fully
  // validated. Only now is it safe to attach the GLB and hide the fallback.
  let animator: CharacterAnimationController;
  try {
    animator = new CharacterAnimationController(model, availableClips, target);
  } catch (error) {
    disposeCharacter(model);
    throw error;
  }
  model.userData.animator = animator;
  if (!lifecycle.setReady(model)) return animator;
  // Register only committed animation owners; failed late commits dispose their
  // controller with the model and do not leave a stale owner in the scene scope.
  characterSceneLifecycle?.register(animator);
  target.userData.animator = animator;
  target.userData.glbModel = model;
  return animator;
}

export function loadPartyCharacters(
  entries: ReadonlyArray<readonly [PartyCharacterId, THREE.Group]>,
  onFailure: (id: PartyCharacterId, error: unknown) => void
): Promise<void> {
  return Promise.all(entries.map(async ([id, group]) => {
    try {
      if (id === 'gear') await loadStaticCharacterIntoGroup(id, group);
      else await loadCharacterIntoGroup(id, group);
    } catch (error) {
      getCharacterComponent(group).fail();
      onFailure(id, error);
    }
  })).then(() => undefined);
}


/** Loads the non-humanoid Gear model while retaining procedural chassis motion. */
export async function loadStaticCharacterIntoGroup(
  id: 'gear',
  target: THREE.Group
): Promise<THREE.Object3D> {
  const lifecycle = getCharacterComponent(target);
  lifecycle.beginLoading();
  const gltf = await loadGLTF(id);
  const model = cloneCharacterScene(gltf.scene);
  model.name = `${id}_glb`;
  let hasMesh = false;
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    hasMesh = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
  });
  if (!hasMesh) {
    disposeCharacter(model);
    throw new Error(`${id}.glb does not contain renderable geometry`);
  }

  try {
    model.scale.setScalar(1);
    normalizeCharacterModel(model, TARGET_HEIGHT[id], { forwardAxis: STATIC_CHARACTER_FORWARD_AXIS[id] });
    model.userData.baseY = model.position.y;
  } catch (error) {
    disposeCharacter(model);
    throw error;
  }

  if (!lifecycle.setReady(model)) return model;
  target.userData.glbModel = model;
  return model;
}


/** Scene-owned cleanup for mixers that are not wrapped by CharacterAnimationController. */
export class AnimationMixerOwner {
  private disposed = false;

  constructor(
    private readonly mixer: THREE.AnimationMixer,
    private readonly root: THREE.Object3D,
    private readonly onDispose?: () => void
  ) {}

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    runCharacterCleanup([
      () => this.mixer.stopAllAction(),
      () => this.mixer.uncacheRoot(this.root),
      () => this.onDispose?.()
    ]);
  }
}

/** Releases a model that never transferred to a CharacterComponent. */
export function disposeUncommittedCharacterModel(
  model: THREE.Object3D,
  mixer?: THREE.AnimationMixer
): void {
  runCharacterCleanup([
    ...(mixer ? [() => new AnimationMixerOwner(mixer, model).dispose()] : []),
    () => disposeCharacterSourceAsset(model)
  ]);
}

/** Owns character models and mixers until a scene component accepts them. */
export class CharacterBuildScope {
  private readonly models = new Set<THREE.Object3D>();
  private readonly mixers = new Map<THREE.AnimationMixer, THREE.Object3D>();
  private disposed = false;

  trackModel<T extends THREE.Object3D>(model: T): T {
    if (this.disposed) {
      disposeCharacter(model);
      return model;
    }
    this.models.add(model);
    return model;
  }

  commitModel(model: THREE.Object3D): void {
    this.models.delete(model);
  }

  trackMixer(mixer: THREE.AnimationMixer, root: THREE.Object3D): void {
    if (this.disposed) {
      new AnimationMixerOwner(mixer, root).dispose();
      return;
    }
    this.mixers.set(mixer, root);
  }

  commitMixer(mixer: THREE.AnimationMixer): void {
    this.mixers.delete(mixer);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const mixers = [...this.mixers.entries()];
    const models = [...this.models];
    this.mixers.clear();
    this.models.clear();
    runCharacterCleanup([
      ...mixers.map(([mixer, root]) => () => new AnimationMixerOwner(mixer, root).dispose()),
      ...models.map((model) => () => disposeCharacter(model))
    ]);
  }
}
