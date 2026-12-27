export interface SceneDisposable {
  dispose(): void;
}

/**
 * Owns scene-scoped visual and non-visual resources.
 * Registered resources are invalidated in reverse order before shared-resource
 * disposers run, so async completions cannot attach to a dead scene.
 */
export class SceneLifecycle {
  private readonly components: SceneDisposable[] = [];
  private readonly componentSet = new Set<SceneDisposable>();
  private readonly disposers: Array<() => void> = [];
  private disposed = false;

  register<T extends SceneDisposable>(resource: T): T {
    if (this.disposed) {
      resource.dispose();
      return resource;
    }
    if (!this.componentSet.has(resource)) {
      this.componentSet.add(resource);
      this.components.push(resource);
    }
    return resource;
  }

  registerDisposer(disposer: () => void): void {
    if (this.disposed) {
      disposer();
      return;
    }
    this.disposers.push(disposer);
  }

  get isDisposed(): boolean {
    return this.disposed;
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

    for (const resource of [...this.components].reverse()) {
      run(() => resource.dispose());
    }
    for (const disposer of [...this.disposers].reverse()) {
      run(disposer);
    }

    this.components.length = 0;
    this.componentSet.clear();
    this.disposers.length = 0;
    if (hasError) throw firstError;
  }
}
