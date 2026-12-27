import type * as THREE from 'three';

export type CharacterLifecycleState = 'ready' | 'loading' | 'failed' | 'disposed';

export interface CharacterComponentOptions {
  /** Existing procedural or placeholder children to hide while a replacement loads. */
  fallbackNodes?: readonly THREE.Object3D[];
  /** Resource-aware disposer supplied by the runtime that owns the model. */
  disposeObject?: (object: THREE.Object3D) => void;
  /** Whether a failed replacement should restore the original fallback. */
  showFallbackOnFailure?: boolean;
  /** Keep the hidden fallback attached for contexts that intentionally reuse it. */
  disposeFallbackOnReady?: boolean;
}

/**
 * Owns only the visual replacement lifecycle for one actor Group.
 * Movement transforms, actor visibility, animation and gameplay state remain
 * owned by their existing systems.
 */
export class CharacterComponent {
  private readonly fallbackNodes: readonly THREE.Object3D[];
  private readonly fallbackVisibility = new Map<THREE.Object3D, boolean>();
  private readonly disposeObject: (object: THREE.Object3D) => void;
  private readonly showFallbackOnFailure: boolean;
  private readonly disposeFallbackOnReady: boolean;
  private activeModel: THREE.Object3D | null = null;
  private lifecycleState: CharacterLifecycleState = 'ready';

  constructor(
    private readonly root: THREE.Group,
    options: CharacterComponentOptions = {}
  ) {
    this.fallbackNodes = options.fallbackNodes ?? [...root.children];
    this.disposeObject = options.disposeObject ?? ((object) => object.removeFromParent());
    this.showFallbackOnFailure = options.showFallbackOnFailure ?? true;
    this.disposeFallbackOnReady = options.disposeFallbackOnReady ?? true;
    for (const fallback of this.fallbackNodes) {
      this.fallbackVisibility.set(fallback, fallback.visible);
    }
  }

  get state(): CharacterLifecycleState {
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

  setReady(model: THREE.Object3D): boolean {
    if (this.lifecycleState === 'disposed') {
      model.removeFromParent();
      this.disposeObject(model);
      return false;
    }

    const previousModel = this.activeModel;
    model.visible = true;
    this.root.add(model);
    this.activeModel = model;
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
      this.disposeObject(previousModel);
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

  /** Mark the actor as unavailable before its root resources are released. */
  dispose(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'disposed';
    this.fallbackNodes.forEach((fallback) => { fallback.visible = false; });
    if (this.activeModel) this.activeModel.visible = false;
  }
}
