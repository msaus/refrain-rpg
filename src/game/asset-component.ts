import type * as THREE from 'three';

function runAssetCleanup(operations: readonly (() => void)[]): void {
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

export type AssetLifecycleState = 'ready' | 'loading' | 'failed' | 'disposed';

export interface AssetComponentOptions {
  /** Existing procedural or placeholder children to hide while a replacement loads. */
  fallbackNodes?: readonly THREE.Object3D[];
  /** Release operation; defaults to detaching only, so GPU owners must supply their own cleanup callback. */
  disposeObject?: (object: THREE.Object3D) => void;
  /** Release a set of fallback roots together when their resources may be shared. */
  disposeFallbackNodes?: (nodes: readonly THREE.Object3D[]) => void;
  /** Whether a failed replacement should restore the original fallback. */
  showFallbackOnFailure?: boolean;
  /** Keep the hidden fallback attached for contexts that intentionally reuse it. */
  disposeFallbackOnReady?: boolean;
}

/**
 * Owns the visual replacement lifecycle for one Three.js Object3D root.
 * Movement transforms, root visibility, animation and gameplay state stay
 * outside this class. Shared GLTF templates remain owned by AssetManager.
 */
export class AssetComponent {
  private readonly fallbackNodes: THREE.Object3D[];
  private readonly fallbackVisibility = new Map<THREE.Object3D, boolean>();
  private readonly disposeObject: (object: THREE.Object3D) => void;
  private readonly disposeFallbackNodes: (nodes: readonly THREE.Object3D[]) => void;
  private readonly showFallbackOnFailure: boolean;
  private readonly disposeFallbackOnReady: boolean;
  private activeModel: THREE.Object3D | null = null;
  private releaseActiveModel: ((object: THREE.Object3D) => void) | null = null;
  private readonly releasedModels = new WeakSet<THREE.Object3D>();
  private lifecycleState: AssetLifecycleState = 'ready';

  constructor(
    private readonly root: THREE.Object3D,
    options: AssetComponentOptions = {}
  ) {
    this.fallbackNodes = [...new Set(options.fallbackNodes ?? [...root.children])];
    this.disposeObject = options.disposeObject ?? ((object) => object.removeFromParent());
    this.disposeFallbackNodes = options.disposeFallbackNodes
      ?? ((nodes) => runAssetCleanup(nodes.map((node) => () => this.disposeObject(node))));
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
    this.fallbackNodes.forEach((fallback) => { if (fallback !== this.activeModel) fallback.visible = false; });
    // Keep a previously committed model visible until its replacement is ready.
  }

  setReady(
    model: THREE.Object3D,
    release?: (object: THREE.Object3D) => void
  ): boolean {
    if (this.releasedModels.has(model)) {
      model.removeFromParent();
      return false;
    }
    if (this.lifecycleState === 'disposed') {
      runAssetCleanup([
        () => model.removeFromParent(),
        () => this.releaseModelOnce(model, release ?? this.disposeObject)
      ]);
      return false;
    }

    const previousModel = this.activeModel;
    const previousRelease = this.releaseActiveModel;
    model.visible = true;
    if (model.parent !== this.root) {
      try {
        this.root.add(model);
      } catch (error) {
        if (previousModel === model) {
          this.fail();
          throw error;
        }
        let cleanupFailed = false;
        let cleanupError: unknown;
        try {
          runAssetCleanup([
            () => model.removeFromParent(),
            () => this.releaseModelOnce(model, release ?? this.disposeObject)
          ]);
        } catch (failure) {
          cleanupFailed = true;
          cleanupError = failure;
        }
        this.fail();
        if (cleanupFailed) {
          throw new AggregateError([error, cleanupError], 'Model attachment and cleanup both failed');
        }
        throw error;
      }
    }
    this.activeModel = model;
    this.releaseActiveModel = release ?? (previousModel === model ? previousRelease : null) ?? this.disposeObject;
    this.lifecycleState = 'ready';

    const cleanup: Array<() => void> = [];
    const fallbacksToDispose = this.disposeFallbackOnReady
      ? this.fallbackNodes.filter((fallback) =>
          fallback !== model && fallback !== previousModel && fallback.parent !== null
        )
      : [];
    const forgottenFallbacks = this.fallbackNodes.filter((fallback) =>
      fallback === model || fallback === previousModel || fallbacksToDispose.includes(fallback)
    );
    fallbacksToDispose.forEach((fallback) => this.releasedModels.add(fallback));
    for (const fallback of this.fallbackNodes) {
      if (fallback === model || fallback === previousModel) continue;
      fallback.visible = false;
    }
    cleanup.push(
      ...fallbacksToDispose.map((fallback) => () => fallback.removeFromParent())
    );
    if (fallbacksToDispose.length > 0) {
      cleanup.push(() => this.disposeFallbackNodes(fallbacksToDispose));
    }
    if (previousModel && previousModel !== model) {
      cleanup.push(
        () => previousModel.removeFromParent(),
        () => this.releaseModelOnce(previousModel, previousRelease ?? this.disposeObject)
      );
    }
    // A promoted fallback is now the active model, and replaced fallbacks are
    // no longer reusable. Drop their CPU-side references even if disposal fails.
    cleanup.push(() => {
      for (const fallback of forgottenFallbacks) {
        const index = this.fallbackNodes.indexOf(fallback);
        if (index >= 0) this.fallbackNodes.splice(index, 1);
        this.fallbackVisibility.delete(fallback);
      }
    });
    runAssetCleanup(cleanup);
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

  private releaseModelOnce(
    model: THREE.Object3D,
    release: (object: THREE.Object3D) => void
  ): void {
    if (this.releasedModels.has(model)) return;
    this.releasedModels.add(model);
    release(model);
  }

  /** Mark unavailable before the owning actor or scene releases its resources. */
  dispose(): void {
    if (this.lifecycleState === 'disposed') return;
    this.lifecycleState = 'disposed';
    const activeModel = this.activeModel;
    const releaseActiveModel = this.releaseActiveModel;
    this.activeModel = null;
    this.releaseActiveModel = null;
    const cleanup: Array<() => void> = [
      ...this.fallbackNodes.map((fallback) => () => { fallback.visible = false; })
    ];
    if (activeModel) {
      cleanup.push(
        () => { activeModel.visible = false; },
        () => activeModel.removeFromParent(),
        () => this.releaseModelOnce(activeModel, releaseActiveModel ?? this.disposeObject)
      );
    }
    cleanup.push(
      () => { this.fallbackNodes.length = 0; },
      () => this.fallbackVisibility.clear()
    );
    runAssetCleanup(cleanup);
  }
}
