import type * as THREE from 'three';

export type AssetLifecycleState = 'ready' | 'loading' | 'failed' | 'disposed';

export interface AssetComponentOptions {
  /** Existing procedural or placeholder children to hide while a replacement loads. */
  fallbackNodes?: readonly THREE.Object3D[];
  /** Default release operation for models and fallbacks owned by this component. */
  disposeObject?: (object: THREE.Object3D) => void;
  /** Whether a failed replacement should restore the original fallback. */
  showFallbackOnFailure?: boolean;
  /** Keep the hidden fallback attached for contexts that intentionally reuse it. */
  disposeFallbackOnReady?: boolean;
}

/**
 * Owns only one Object3D root's visual replacement lifecycle.
 * Movement transforms, actor visibility, animation and gameplay state remain
 * owned by their existing systems. Shared template resources are released by
 * their AssetManager, not by this instance-level lifecycle owner.
 */
export class AssetComponent {
  private readonly fallbackNodes: readonly THREE.Object3D[];
  private readonly fallbackVisibility = new Map<THREE.Object3D, boolean>();
  private readonly disposeObject: (object: THREE.Object3D) => void;
  private readonly showFallbackOnFailure: boolean;
  private readonly disposeFallbackOnReady: boolean;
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
    if (this.activeModel) this.activeModel.visible = false;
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
    if (this.activeModel) this.activeModel.visible = false;
    if (this.showFallbackOnFailure) {
      this.fallbackNodes.forEach((fallback) => {
        if (fallback.parent === this.root) {
          fallback.visible = this.fallbackVisibility.get(fallback) ?? true;
        }
      });
    }
  }

  /** Mark unavailable before the owning scene or actor releases its resources. */
  dispose(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'disposed';
    this.fallbackNodes.forEach((fallback) => { fallback.visible = false; });
    if (this.activeModel) this.activeModel.visible = false;
  }
}
