import * as THREE from 'three';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';

export interface AssetLoader {
  loadAsync(url: string): Promise<{ scene: THREE.Object3D }>;
}

export interface AssetManagerOptions {
  /** Skeleton-safe clone function. Production uses SkeletonUtils.clone. */
  cloneScene?: (template: THREE.Object3D) => THREE.Object3D;
}

export interface AssetInstanceOptions {
  /** Clone materials only when an instance needs independent material edits. Textures remain shared. */
  cloneMaterials?: boolean;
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

/** Disposes each GPU-backed resource once, even when multiple meshes share it. */
export function disposeObject3DResources(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    meshMaterials.forEach((material) => materials.add(material));
    const skinned = object as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skeletons.add(skinned.skeleton);
  });

  const visited = new WeakSet<object>();
  materials.forEach((material) => collectTextures(material, textures, visited));
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  skeletons.forEach((skeleton) => skeleton.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

/**
 * Caches GLTF templates by URL and creates independently owned scene instances.
 * Template Geometry / Material / Texture resources remain shared until the
 * manager is disposed; releasing an instance only releases instance-owned
 * material clones and detaches that instance.
 */
export class AssetManager {
  private readonly templateLoads = new Map<string, Promise<THREE.Object3D>>();
  private readonly templates = new Set<THREE.Object3D>();
  private readonly instances = new Map<THREE.Object3D, Set<THREE.Material>>();
  private readonly cloneScene: (template: THREE.Object3D) => THREE.Object3D;
  private disposed = false;

  constructor(
    private readonly loader: AssetLoader,
    options: AssetManagerOptions = {}
  ) {
    this.cloneScene = options.cloneScene ?? ((template) => cloneSkinnedModel(template));
  }

  loadTemplate(url: string): Promise<THREE.Object3D> {
    if (this.disposed) {
      return Promise.reject(new Error('AssetManager has been disposed'));
    }
    const cached = this.templateLoads.get(url);
    if (cached) return cached;

    let loadPromise: Promise<{ scene: THREE.Object3D }>;
    try {
      loadPromise = this.loader.loadAsync(url);
    } catch (error) {
      return Promise.reject(error);
    }

    let request: Promise<THREE.Object3D>;
    request = Promise.resolve(loadPromise)
      .then(({ scene }) => {
        if (this.disposed) {
          disposeObject3DResources(scene);
          throw new Error('AssetManager has been disposed');
        }
        this.templates.add(scene);
        return scene;
      })
      .catch((error: unknown) => {
        if (this.templateLoads.get(url) === request) this.templateLoads.delete(url);
        throw error;
      });
    this.templateLoads.set(url, request);
    return request;
  }

  async createInstance(
    url: string,
    options: AssetInstanceOptions = {}
  ): Promise<THREE.Object3D> {
    const template = await this.loadTemplate(url);
    if (this.disposed) throw new Error('AssetManager has been disposed');

    const instance = this.cloneScene(template);
    const ownedMaterials = options.cloneMaterials
      ? this.cloneInstanceMaterials(instance)
      : new Set<THREE.Material>();
    this.instances.set(instance, ownedMaterials);
    return instance;
  }

  releaseInstance(instance: THREE.Object3D): void {
    const ownedMaterials = this.instances.get(instance);
    if (!ownedMaterials) return;
    this.instances.delete(instance);
    instance.removeFromParent();
    ownedMaterials.forEach((material) => material.dispose());
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    for (const instance of [...this.instances.keys()]) {
      this.releaseInstance(instance);
    }
    this.templates.forEach((template) => disposeObject3DResources(template));
    this.templates.clear();
    this.templateLoads.clear();
  }

  private cloneInstanceMaterials(instance: THREE.Object3D): Set<THREE.Material> {
    const clones = new Map<THREE.Material, THREE.Material>();
    const owned = new Set<THREE.Material>();
    const cloneMaterial = (source: THREE.Material): THREE.Material => {
      const cached = clones.get(source);
      if (cached) return cached;
      const clone = source.clone();
      clones.set(source, clone);
      owned.add(clone);
      return clone;
    };

    instance.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(cloneMaterial)
        : cloneMaterial(mesh.material);
    });
    return owned;
  }
}
