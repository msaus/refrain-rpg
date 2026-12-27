import type * as THREE from 'three';

export type AssetLifecycleState = 'ready' | 'loading' | 'failed' | 'disposed';

export interface AssetComponentOptions {
  /** Existing procedural or placeholder children to hide while a replacement loads. */
  fallbackNodes?: readonly THREE.Object3D[];
  /** Release operation; defaults to detaching only, so GPU owners must supply their own cleanup callback. */
  disposeObject?: (object: THREE.Object3D) => void;
  /** Whether a failed replacement should restore the original fallback. */
  showFallbackOnFailure?: boolean;
  /** Release fallback nodes on dispose when this component owns their resources. */
  disposeFallbackOnDispose?: boolean;
  /** Keep the hidden fallback attached for contexts that intentionally reuse it. */
  disposeFallbackOnReady?: boolean;
}

/**
 * Owns the visual replacement lifecycle for one Three.js Object3D root.
 * Movement transforms, root visibility, animation and gameplay state stay
 * outside this class. Shared GLTF templates remain owned by AssetManager.
 */
export class AssetComponent {
  private readonly fallbackNodes: readonly THREE.Object3D[];
  private readonly fallbackVisibility = new Map<THREE.Object3D, boolean>();
  private readonly disposeObject: (object: THREE.Object3D) => void;
  private readonly showFallbackOnFailure: boolean;
  private readonly disposeFallbackOnReady: boolean;
  private readonly disposeFallbackOnDispose: boolean;
  private activeModel: THREE.Object3D | null = null;
  private releaseActiveModel: ((object: THREE.Object3D) => void) | null = null;
  private lifecycleState: AssetLifecycleState = 'ready';

  constructor(
    private readonly root: THREE.Object3D,
    options: AssetComponentOptions = {}
  ) {
    this.fallbackNodes = options.fallbackNodes ?? [...root.children];
    this.disposeObject = options.disposeObject ?? ((object) => object.removeFromParent());
    this.showFallbackOnFailure = options.showFallbackOnFailure ?? true;
    this.disposeFallbackOnReady = options.disposeFallbackOnReady ?? true;
    this.disposeFallbackOnDispose = options.disposeFallbackOnDispose ?? false;
    for (const fallback of this.fallbackNodes) {
      this.fallbackVisibility.set(fallback, fallback.visible);
    }
  }

  get state(): AssetLifecycleState {
    return this.lifecycleState;
  }

  get fallbackVisible(): boolean {
    return this.fallbackNodes.some((fallback) => fallback.parent === this.root && fallback.visible);
  }

  beginLoading(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'loading';
    this.fallbackNodes.forEach((fallback) => { fallback.visible = false; });
    // Keep a previously committed model visible until its replacement is ready.
  }

  setReady(
    model: THREE.Object3D,
    release: (object: THREE.Object3D) => void = this.disposeObject
  ): boolean {
    if (this.lifecycleState === 'disposed') {
      model.removeFromParent();
      release(model);
      return false;
    }

    const previousModel = this.activeModel;
    const previousRelease = this.releaseActiveModel;
    model.visible = true;
    this.root.add(model);
    this.activeModel = model;
    this.releaseActiveModel = release;
    this.lifecycleState = 'ready';

    for (const fallback of this.fallbackNodes) {
      fallback.visible = false;
      if (this.disposeFallbackOnReady && fallback.parent) {
        fallback.removeFromParent();
        this.disposeObject(fallback);
      }
    }
    if (previousModel && previousModel !== model) {
      previousModel.removeFromParent();
      previousRelease?.(previousModel);
    }
    return true;
  }

  fail(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'failed';
    // A failed refresh must not blank a model that was already committed.
    if (this.activeModel) return;
    if (this.showFallbackOnFailure) {
      this.fallbackNodes.forEach((fallback) => {
        if (fallback.parent === this.root) {
          fallback.visible = this.fallbackVisibility.get(fallback) ?? true;
        }
      });
    }
  }

  /** Mark unavailable before the owning actor or scene releases its resources. */
  dispose(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'disposed';
    this.fallbackNodes.forEach((fallback) => { fallback.visible = false; });

    const activeModel = this.activeModel;
    const releaseActiveModel = this.releaseActiveModel;
    this.activeModel = null;
    this.releaseActiveModel = null;
    if (activeModel) {
      activeModel.visible = false;
      activeModel.removeFromParent();
      releaseActiveModel?.(activeModel);
    }
    if (this.disposeFallbackOnDispose) {
      for (const fallback of this.fallbackNodes) {
        if (!fallback.parent) continue;
        fallback.removeFromParent();
        this.disposeObject(fallback);
      }
    }
  }
}
