import * as THREE from 'three';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';

export interface AssetLoader {
  loadAsync(url: string): Promise<{
    scene: THREE.Object3D;
    animations?: readonly THREE.AnimationClip[];
  }>;
}

export interface AssetTemplate {
  readonly scene: THREE.Object3D;
  readonly animations: readonly THREE.AnimationClip[];
}

export interface AssetManagerOptions {
  /** Skeleton-safe clone function. Production uses SkeletonUtils.clone. */
  cloneScene?: (template: THREE.Object3D) => THREE.Object3D;
}

export interface AssetInstanceOptions {
  /** Clone materials only when an instance needs independent material edits. Textures remain template-owned. */
  cloneMaterials?: boolean;
}

interface AssetInstanceRecord {
  readonly materials: Set<THREE.Material>;
  readonly skeletons: Set<THREE.Skeleton>;
  readonly instancedMeshes: Set<THREE.InstancedMesh>;
  readonly animations: readonly THREE.AnimationClip[];
}

const closedImageSources = new WeakSet<object>();

/** Closes a shared ImageBitmap source at most once across independent resource owners. */
export function closeImageSourceOnce(source: { close(): void }): void {
  if (closedImageSources.has(source)) return;
  closedImageSources.add(source);
  source.close();
}

function runDisposals(operations: readonly (() => void)[]): void {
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

function collectCloseableImageSources(
  value: unknown,
  images: Set<{ close(): void }>,
  visited: WeakSet<object>
): void {
  if (!value || typeof value !== 'object') return;
  const closeable = value as { close?: unknown };
  if (typeof closeable.close === 'function') {
    images.add(value as { close(): void });
    return;
  }
  if (visited.has(value)) return;
  visited.add(value);
  if (Array.isArray(value)) {
    value.forEach((entry) => collectCloseableImageSources(entry, images, visited));
    return;
  }
  if (value instanceof Map) {
    value.forEach((entry) => collectCloseableImageSources(entry, images, visited));
  }
}

function collectTextures(
  value: unknown,
  textures: Set<THREE.Texture>,
  visited: WeakSet<object>
): void {
  if (!value || typeof value !== 'object') return;
  const candidate = value as { isTexture?: boolean };
  if (candidate.isTexture) {
    textures.add(value as THREE.Texture);
    return;
  }
  if (visited.has(value)) return;
  visited.add(value);

  if (Array.isArray(value)) {
    value.forEach((entry) => collectTextures(entry, textures, visited));
    return;
  }
  if (value instanceof Map) {
    value.forEach((entry) => collectTextures(entry, textures, visited));
    return;
  }
  for (const entry of Object.values(value)) {
    collectTextures(entry, textures, visited);
  }
}

/** Releases only per-object GPU buffers owned by InstancedMesh nodes. */
export function disposeObject3DInstanceResources(root: THREE.Object3D): void {
  const instancedMeshes = new Set<THREE.InstancedMesh>();
  root.traverse((object) => {
    const instanced = object as THREE.InstancedMesh;
    if (instanced.isInstancedMesh) instancedMeshes.add(instanced);
  });
  runDisposals([...instancedMeshes].map((mesh) => () => mesh.dispose()));
}

/** Disposes each GPU-backed resource once, even when multiple meshes share it. */
export function disposeObject3DResources(
  rootOrRoots: THREE.Object3D | readonly THREE.Object3D[]
): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  const instancedMeshes = new Set<THREE.InstancedMesh>();
  const roots: readonly THREE.Object3D[] = Array.isArray(rootOrRoots)
    ? rootOrRoots
    : [rootOrRoots as THREE.Object3D];

  roots.forEach((root) => root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const line = object as THREE.Line;
    const points = object as THREE.Points;
    if (!mesh.isMesh && !line.isLine && !points.isPoints) return;
    geometries.add(mesh.geometry);
    const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    meshMaterials.forEach((material) => materials.add(material));
    const skinned = object as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skeletons.add(skinned.skeleton);
    const instanced = object as THREE.InstancedMesh;
    if (instanced.isInstancedMesh) instancedMeshes.add(instanced);
  }));

  const visited = new WeakSet<object>();
  materials.forEach((material) => collectTextures(material, textures, visited));
  const imageSources = new Set<{ close(): void }>();
  const visitedImages = new WeakSet<object>();
  textures.forEach((texture) => collectCloseableImageSources(texture.image, imageSources, visitedImages));
  runDisposals([
    ...[...instancedMeshes].map((mesh) => () => mesh.dispose()),
    ...[...textures].map((texture) => () => texture.dispose()),
    ...[...imageSources].map((image) => () => closeImageSourceOnce(image)),
    ...[...materials].map((material) => () => material.dispose()),
    ...[...skeletons].map((skeleton) => () => skeleton.dispose()),
    ...[...geometries].map((geometry) => () => geometry.dispose())
  ]);
}

/**
 * Caches complete GLTF payloads by URL and creates independently owned scene instances.
 * Template Geometry / Material / Texture / image sources remain template-owned until
 * manager disposal. Each instance lease releases its own Skeletons, InstancedMesh buffers
 * and optional Material clones without touching shared template resources.
 */
export class AssetManager {
  private readonly templateLoads = new Map<string, Promise<AssetTemplate>>();
  private readonly templates = new Set<AssetTemplate>();
  private readonly instances = new Map<THREE.Object3D, AssetInstanceRecord>();
  private readonly cloneScene: (template: THREE.Object3D) => THREE.Object3D;
  private disposed = false;

  constructor(
    private readonly loader: AssetLoader,
    options: AssetManagerOptions = {}
  ) {
    this.cloneScene = options.cloneScene ?? ((template) => cloneSkinnedModel(template));
  }

  loadAsset(url: string): Promise<AssetTemplate> {
    if (this.disposed) {
      return Promise.reject(new Error('AssetManager has been disposed'));
    }
    const cached = this.templateLoads.get(url);
    if (cached) return cached;

    let loadPromise: Promise<{
      scene: THREE.Object3D;
      animations?: readonly THREE.AnimationClip[];
    }>;
    try {
      // Start synchronously so same-tick requests share the promise below.
      loadPromise = this.loader.loadAsync(url);
    } catch (error) {
      return Promise.reject(error);
    }

    let request: Promise<AssetTemplate>;
    request = Promise.resolve(loadPromise)
      .then(({ scene, animations }) => {
        if (this.disposed) {
          disposeObject3DResources(scene);
          throw new Error('AssetManager has been disposed');
        }
        const template: AssetTemplate = {
          scene,
          animations: animations ? [...animations] : []
        };
        this.templates.add(template);
        return template;
      })
      .catch((error: unknown) => {
        if (this.templateLoads.get(url) === request) this.templateLoads.delete(url);
        throw error;
      });
    this.templateLoads.set(url, request);
    return request;
  }

  /** Compatibility helper for consumers that only need the shared scene template. */
  async loadTemplate(url: string): Promise<THREE.Object3D> {
    return (await this.loadAsset(url)).scene;
  }

  async createInstance(
    url: string,
    options: AssetInstanceOptions = {}
  ): Promise<THREE.Object3D> {
    const template = await this.loadAsset(url);
    if (this.disposed) throw new Error('AssetManager has been disposed');

    const instance = this.cloneScene(template.scene);
    const materials = new Set<THREE.Material>();
    const skeletons = new Set<THREE.Skeleton>();
    const instancedMeshes = new Set<THREE.InstancedMesh>();
    try {
      instance.traverse((object) => {
        const skinned = object as THREE.SkinnedMesh;
        if (skinned.isSkinnedMesh) skeletons.add(skinned.skeleton);
        const instanced = object as THREE.InstancedMesh;
        if (instanced.isInstancedMesh) instancedMeshes.add(instanced);
      });
      if (options.cloneMaterials) this.cloneInstanceMaterials(instance, materials);
      this.instances.set(instance, { materials, skeletons, instancedMeshes, animations: template.animations });
      return instance;
    } catch (error) {
      try {
        runDisposals([
          () => instance.removeFromParent(),
          ...[...instancedMeshes].map((mesh) => () => mesh.dispose()),
          ...[...materials].map((material) => () => material.dispose()),
          ...[...skeletons].map((skeleton) => () => skeleton.dispose())
        ]);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Asset instance creation and partial cleanup both failed'
        );
      }
      throw error;
    }
  }

  /** Returns the immutable clip list associated with a live instance lease. */
  getAnimations(instance: THREE.Object3D): readonly THREE.AnimationClip[] {
    return this.instances.get(instance)?.animations ?? [];
  }

  releaseInstance(instance: THREE.Object3D): void {
    const record = this.instances.get(instance);
    if (!record) return;
    this.instances.delete(instance);
    runDisposals([
      () => instance.removeFromParent(),
      ...[...record.instancedMeshes].map((mesh) => () => mesh.dispose()),
      ...[...record.materials].map((material) => () => material.dispose()),
      ...[...record.skeletons].map((skeleton) => () => skeleton.dispose())
    ]);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    let hasError = false;
    let firstError: unknown;
    const run = (operation: () => void) => {
      try {
        operation();
      } catch (error) {
        if (!hasError) firstError = error;
        hasError = true;
      }
    };
    for (const instance of [...this.instances.keys()]) {
      run(() => this.releaseInstance(instance));
    }
    run(() => disposeObject3DResources([...this.templates].map((template) => template.scene)));
    this.templates.clear();
    this.templateLoads.clear();
    if (hasError) throw firstError;
  }

  private cloneInstanceMaterials(instance: THREE.Object3D, owned: Set<THREE.Material>): void {
    const clones = new Map<THREE.Material, THREE.Material>();
    instance.traverse((object) => {
      const mesh = object as THREE.Mesh;
      const line = object as THREE.Line;
      const points = object as THREE.Points;
      if (!mesh.isMesh && !line.isLine && !points.isPoints) return;
      const cloneMaterial = (source: THREE.Material): THREE.Material => {
        const existing = clones.get(source);
        if (existing) return existing;
        const clone = source.clone();
        clones.set(source, clone);
        owned.add(clone);
        // Material clones own their material state; texture maps remain shared
        // with the template and are released by the template owner.
        return clone;
      };
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(cloneMaterial)
        : cloneMaterial(mesh.material);
    });
  }}
