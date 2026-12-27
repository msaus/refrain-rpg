import type { AssetComponent } from './asset-component';

/**
 * Coordinates scene-scoped visual owners and shared-resource disposers.
 * Components are invalidated first so late async completions are rejected;
 * shared resources are released only after every component has been invalidated.
 */
export class SceneLifecycle {
  private readonly components: AssetComponent[] = [];
  private readonly componentSet = new Set<AssetComponent>();
  private readonly disposers: Array<() => void> = [];
  private disposed = false;

  register<T extends AssetComponent>(component: T): T {
    if (this.disposed) {
      component.dispose();
      return component;
    }
    if (!this.componentSet.has(component)) {
      this.componentSet.add(component);
      this.components.push(component);
    }
    return component;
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

    for (const component of [...this.components].reverse()) {
      run(() => component.dispose());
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
