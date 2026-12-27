import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CharacterComponent } from './character-component';

describe('CharacterComponent', () => {
  it('clears actor references to its active model and animator on dispose', () => {
    const root = new THREE.Group();
    const model = new THREE.Group();
    const animator = { dispose: vi.fn() };
    root.add(model);
    root.userData.glbModel = model;
    root.userData.animator = animator;
    const component = new CharacterComponent(root);

    component.setReady(model, (active) => active.removeFromParent());
    component.dispose();

    expect(root.userData.glbModel).toBeUndefined();
    expect(root.userData.animator).toBeUndefined();
    expect(animator.dispose).toHaveBeenCalledOnce();
  });

  it('hides the captured fallback while a replacement is loading without changing actor visibility or transform', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    root.position.set(2, 3, 4);
    root.visible = false;
    const component = new CharacterComponent(root);

    component.beginLoading();

    expect(fallback.visible).toBe(false);
    expect(root.visible).toBe(false);
    expect(root.position.toArray()).toEqual([2, 3, 4]);
    expect(component.state).toBe('loading');
  });

  it('replaces and disposes the fallback only after a ready model is committed', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    root.add(fallback);
    const dispose = vi.fn();
    const component = new CharacterComponent(root, { disposeObject: dispose });

    component.beginLoading();
    expect(fallback.parent).toBe(root);
    expect(dispose).not.toHaveBeenCalled();

    expect(component.setReady(model)).toBe(true);
    expect(model.parent).toBe(root);
    expect(fallback.parent).toBeNull();
    expect(component.state).toBe('ready');
    expect(dispose).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledWith(fallback);
  });

  it('restores only the configured fallback after a load failure', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new CharacterComponent(root);

    component.beginLoading();
    component.fail();

    expect(fallback.visible).toBe(true);
    expect(component.fallbackVisible).toBe(true);
    expect(component.state).toBe('failed');
  });

  it('disposes a model that arrives after the component has been disposed', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const lateModel = new THREE.Group();
    root.add(fallback);
    const dispose = vi.fn();
    const component = new CharacterComponent(root, { disposeObject: dispose });

    component.beginLoading();
    component.dispose();

    expect(component.setReady(lateModel)).toBe(false);
    expect(lateModel.parent).toBeNull();
    expect(dispose).toHaveBeenCalledWith(lateModel);
    expect(component.state).toBe('disposed');
  });

  it('does not reconnect or reveal a fallback after disposal', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    root.add(fallback);
    const component = new CharacterComponent(root);

    component.beginLoading();
    component.dispose();
    component.fail();

    expect(fallback.visible).toBe(false);
    expect(component.fallbackVisible).toBe(false);
    expect(component.state).toBe('disposed');
  });
  it('can retain a hidden fallback for a context that may reuse it later', () => {
    const root = new THREE.Group();
    const fallback = new THREE.Group();
    const model = new THREE.Group();
    root.add(fallback);
    const component = new CharacterComponent(root, { disposeFallbackOnReady: false });

    component.beginLoading();
    expect(component.setReady(model)).toBe(true);

    expect(fallback.parent).toBe(root);
    expect(fallback.visible).toBe(false);
    expect(model.parent).toBe(root);
    expect(component.state).toBe('ready');
  });

});
