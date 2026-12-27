import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AssetComponent } from './asset-component';

describe('AssetComponent', () => {
  it('hides the fallback while loading without changing the root transform or visibility', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    root.position.set(2, 3, 4);
    root.visible = false;
    const component = new AssetComponent(root);

    component.beginLoading();

    expect(fallback.visible).toBe(false);
    expect(root.visible).toBe(false);
    expect(root.position.toArray()).toEqual([2, 3, 4]);
    expect(component.state).toBe('loading');
  });

  it('commits a ready model and disposes the replaced fallback exactly once', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    const dispose = vi.fn();
    root.add(fallback);
    const component = new AssetComponent(root, { disposeObject: dispose });

    component.beginLoading();
    expect(component.setReady(model)).toBe(true);

    expect(model.parent).toBe(root);
    expect(fallback.parent).toBeNull();
    expect(component.state).toBe('ready');
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(fallback);
  });

  it('restores the configured fallback after a failed load', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root);

    component.beginLoading();
    component.fail();

    expect(fallback.visible).toBe(true);
    expect(component.fallbackVisible).toBe(true);
    expect(component.state).toBe('failed');
  });

  it('disposes a late model and refuses to reconnect it after disposal', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const lateModel = new THREE.Group();
    const dispose = vi.fn();
    root.add(fallback);
    const component = new AssetComponent(root, { disposeObject: dispose });

    component.beginLoading();
    component.dispose();

    expect(component.setReady(lateModel)).toBe(false);
    expect(lateModel.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(lateModel);
    expect(component.state).toBe('disposed');
  });

  it('can commit an existing fallback node without disposing or hiding it', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const dispose = vi.fn();
    const component = new AssetComponent(root, { disposeObject: dispose });

    expect(component.setReady(fallback)).toBe(true);

    expect(fallback.parent).toBe(root);
    expect(fallback.visible).toBe(true);
    expect(component.state).toBe('ready');
    expect(dispose).not.toHaveBeenCalled();
  });

  it('keeps a promoted fallback visible while its replacement is loading or fails', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root);

    component.setReady(fallback);
    component.beginLoading();
    expect(fallback.visible).toBe(true);

    component.fail();

    expect(fallback.visible).toBe(true);
    expect(fallback.parent).toBe(root);
    expect(component.state).toBe('failed');
  });

  it('releases a promoted fallback only through its active-model owner on replacement', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const replacement = new THREE.Group();
    root.add(fallback);
    const disposeFallback = vi.fn();
    const component = new AssetComponent(root, { disposeObject: disposeFallback });

    component.setReady(fallback);
    component.setReady(replacement);

    expect(fallback.parent).toBeNull();
    expect(replacement.parent).toBe(root);
    expect(disposeFallback).toHaveBeenCalledOnce();
    expect(disposeFallback).toHaveBeenCalledWith(fallback);
  });

  it('retains a detached fallback until it is attached and replaced', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const replacement = new THREE.Group();
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, {
      fallbackNodes: [fallback],
      disposeObject: dispose
    });

    component.beginLoading();
    root.add(fallback);
    component.fail();

    expect(fallback.visible).toBe(true);
    component.beginLoading();
    expect(fallback.visible).toBe(false);
    expect(component.setReady(replacement)).toBe(true);

    expect(fallback.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(fallback);
  });

  it('deduplicates fallback nodes before releasing them', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, {
      fallbackNodes: [fallback, fallback],
      disposeObject: dispose
    });

    expect(component.setReady(new THREE.Group())).toBe(true);

    expect(dispose).toHaveBeenCalledOnce();
    expect(fallback.parent).toBeNull();
    expect(component.setReady(fallback)).toBe(false);
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('releases the replaced fallback and active model exactly once', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    root.add(fallback);
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, { disposeObject: dispose });

    component.beginLoading();
    expect(component.setReady(model)).toBe(true);

    expect(fallback.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenNthCalledWith(1, fallback);
    component.dispose();
    expect(dispose).toHaveBeenCalledTimes(2);
    expect(dispose).toHaveBeenNthCalledWith(2, model);
  });

  it('retains a hidden fallback when configured to reuse it', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root, { disposeFallbackOnReady: false });

    component.beginLoading();
    expect(component.setReady(model)).toBe(true);

    expect(fallback.parent).toBe(root);
    expect(fallback.visible).toBe(false);
    expect(model.parent).toBe(root);
  });

  it('uses an instance-specific release callback when replacing a model', () => {
    const root = new THREE.Group();
    const first = new THREE.Group();
    const second = new THREE.Group();
    const releaseFirst = vi.fn();
    const component = new AssetComponent(root);

    component.setReady(first, releaseFirst);
    component.setReady(second);

    expect(first.parent).toBeNull();
    expect(releaseFirst).toHaveBeenCalledOnce();
    expect(releaseFirst).toHaveBeenCalledWith(first);
    expect(second.parent).toBe(root);
  });

  it('does not reveal fallbacks after disposal even if fail is called later', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root);

    component.beginLoading();
    component.dispose();
    component.fail();

    expect(fallback.visible).toBe(false);
    expect(component.fallbackVisible).toBe(false);
    expect(component.state).toBe('disposed');
  });
  it('releases fallback references after the component is disposed', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root);
    const internals = component as unknown as {
      fallbackNodes: THREE.Object3D[];
      fallbackVisibility: Map<THREE.Object3D, boolean>;
    };

    component.dispose();

    expect(internals.fallbackNodes).toHaveLength(0);
    expect(internals.fallbackVisibility.size).toBe(0);
  });

  it('releases the active instance exactly once when disposed', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const release = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root);

    component.setReady(model, release);
    component.dispose();
    component.dispose();

    expect(model.parent).toBeNull();
    expect(release).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledWith(model);
    expect(component.state).toBe('disposed');
  });

  it('keeps the current model visible while a replacement loads and when it fails', () => {
    const root = new THREE.Group();
    const currentModel = new THREE.Group();
    const component = new AssetComponent(root);

    component.setReady(currentModel);
    component.beginLoading();

    expect(currentModel.visible).toBe(true);

    component.fail();

    expect(currentModel.parent).toBe(root);
    expect(currentModel.visible).toBe(true);
    expect(component.state).toBe('failed');
  });

  it('preserves the active instance release callback when the same model is recommitted', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const release = vi.fn();
    const component = new AssetComponent(root);

    component.setReady(model, release);
    component.beginLoading();
    component.setReady(model);
    component.dispose();

    expect(release).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledWith(model);
  });

  it('releases the same late model only once when completion is delivered repeatedly', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const release = vi.fn();
    const component = new AssetComponent(root);

    component.dispose();
    expect(component.setReady(model, release)).toBe(false);
    expect(component.setReady(model, release)).toBe(false);

    expect(release).toHaveBeenCalledOnce();
    expect(model.parent).toBeNull();
  });
});

describe('AssetComponent cleanup failure handling', () => {
  it('releases a candidate model when attaching it to the root fails', () => {
    const root = new THREE.Group();
    const previousModel = new THREE.Group();
    const candidateModel = new THREE.Group();
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, { disposeObject: dispose });

    expect(component.setReady(previousModel)).toBe(true);
    component.beginLoading();
    const originalAdd = root.add.bind(root);
    const add = vi.spyOn(root, 'add').mockImplementation((...objects: THREE.Object3D[]) => {
      originalAdd(...objects);
      throw new Error('model attachment failed');
    });

    expect(() => component.setReady(candidateModel)).toThrow('model attachment failed');

    expect(candidateModel.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(candidateModel);
    expect(previousModel.parent).toBe(root);
    expect(component.state).toBe('failed');

    add.mockRestore();
    component.dispose();
    expect(dispose).toHaveBeenCalledTimes(2);
    expect(dispose).toHaveBeenNthCalledWith(2, previousModel);
  });

  it('retains ownership of an active model when reattachment fails', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, { disposeObject: dispose });

    expect(component.setReady(model)).toBe(true);
    model.removeFromParent();
    const add = vi.spyOn(root, 'add').mockImplementation(() => {
      throw new Error('model reattachment failed');
    });

    expect(() => component.setReady(model)).toThrow('model reattachment failed');

    expect(model.parent).toBeNull();
    expect(dispose).not.toHaveBeenCalled();
    expect(component.state).toBe('failed');

    add.mockRestore();
    component.dispose();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(model);
  });

  it('restores its fallback when attaching the first model fails', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const candidateModel = new THREE.Group();
    const dispose = vi.fn((object: THREE.Object3D) => object.removeFromParent());
    const component = new AssetComponent(root, {
      fallbackNodes: [fallback],
      disposeObject: dispose
    });
    component.beginLoading();
    expect(fallback.visible).toBe(false);
    const originalAdd = root.add.bind(root);
    const add = vi.spyOn(root, 'add').mockImplementation((...objects: THREE.Object3D[]) => {
      originalAdd(...objects);
      throw new Error('model attachment failed');
    });

    expect(() => component.setReady(candidateModel)).toThrow('model attachment failed');

    expect(candidateModel.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(candidateModel);
    expect(fallback.parent).toBe(root);
    expect(fallback.visible).toBe(true);
    expect(component.state).toBe('failed');

    add.mockRestore();
    component.dispose();
  });

  it('releases the previous active model even when fallback disposal throws', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const previous = new THREE.Group();
    const replacement = new THREE.Group();
    const releasePrevious = vi.fn();
    const component = new AssetComponent(root, {
      fallbackNodes: [fallback],
      disposeObject: (object) => {
        if (object === fallback) throw new Error('fallback disposal failure');
      }
    });

    component.setReady(previous, releasePrevious);
    root.add(fallback);

    expect(() => component.setReady(replacement)).toThrow('fallback disposal failure');
    expect(releasePrevious).toHaveBeenCalledOnce();
    expect(releasePrevious).toHaveBeenCalledWith(previous);
    expect(replacement.parent).toBe(root);
  });

  it('clears fallback references even when active model release throws', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    root.add(fallback);
    const component = new AssetComponent(root, {
      disposeFallbackOnReady: false,
      disposeObject: () => { throw new Error('active model release failure'); }
    });
    component.setReady(model);
    const internals = component as unknown as {
      fallbackNodes: THREE.Object3D[];
      fallbackVisibility: Map<THREE.Object3D, boolean>;
    };

    expect(() => component.dispose()).toThrow('active model release failure');
    expect(internals.fallbackNodes).toHaveLength(0);
    expect(internals.fallbackVisibility.size).toBe(0);
    expect(component.state).toBe('disposed');
  });
});
