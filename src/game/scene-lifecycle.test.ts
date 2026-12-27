import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AssetComponent } from './asset-component';
import { BuildingComponent } from './building-component';
import { EnvironmentComponent } from './environment-component';
import { PropComponent } from './prop-component';
import { SceneLifecycle } from './scene-lifecycle';

describe('typed world asset components', () => {
  it('uses the common lifecycle contract for buildings, environment assets and props', () => {
    const building = new BuildingComponent(new THREE.Group());
    const environment = new EnvironmentComponent(new THREE.Group());
    const prop = new PropComponent(new THREE.Group());

    for (const component of [building, environment, prop]) {
      expect(component).toBeInstanceOf(AssetComponent);
      component.beginLoading();
      expect(component.state).toBe('loading');
      component.fail();
      expect(component.state).toBe('failed');
    }
  });
});

describe('SceneLifecycle', () => {
  it('disposes registered components in reverse order before shared resource disposers', () => {
    const events: string[] = [];
    const first = { dispose: vi.fn(() => events.push('component:first')) } as unknown as AssetComponent;
    const second = { dispose: vi.fn(() => events.push('component:second')) } as unknown as AssetComponent;
    const lifecycle = new SceneLifecycle();

    lifecycle.register(first);
    lifecycle.register(second);
    lifecycle.registerDisposer(() => events.push('resource:first'));
    lifecycle.registerDisposer(() => events.push('resource:second'));
    lifecycle.dispose();

    expect(events).toEqual([
      'component:second',
      'component:first',
      'resource:second',
      'resource:first'
    ]);
  });

  it('is idempotent and does not release registered resources twice', () => {
    const component = { dispose: vi.fn() } as unknown as AssetComponent;
    const release = vi.fn();
    const lifecycle = new SceneLifecycle();
    lifecycle.register(component);
    lifecycle.registerDisposer(release);

    lifecycle.dispose();
    lifecycle.dispose();

    expect(component.dispose).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledOnce();
  });

  it('immediately disposes components and resources registered after scene disposal', () => {
    const component = { dispose: vi.fn() } as unknown as AssetComponent;
    const release = vi.fn();
    const lifecycle = new SceneLifecycle();
    lifecycle.dispose();

    lifecycle.register(component);
    lifecycle.registerDisposer(release);

    expect(component.dispose).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledOnce();
  });
  it('registers non-visual disposable resources such as animation owners', () => {
    const animationOwner = { dispose: vi.fn() };
    const lifecycle = new SceneLifecycle();

    lifecycle.register(animationOwner);
    lifecycle.dispose();

    expect(animationOwner.dispose).toHaveBeenCalledOnce();
  });

});
