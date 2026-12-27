import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AssetComponent } from './asset-component';
import { EnvironmentComponent } from './environment-component';
import { CharacterComponent } from './character-component';
import { CharacterAnimationController } from './external-character-runtime';
import { SceneLifecycle } from './scene-lifecycle';

describe('environment visual lifecycle', () => {
  it('uses the common asset lifecycle for tree and foliage presentation', () => {
    const environment = new EnvironmentComponent(new THREE.Group());

    expect(environment).toBeInstanceOf(AssetComponent);
    environment.beginLoading();
    expect(environment.state).toBe('loading');
    environment.fail();
    expect(environment.state).toBe('failed');
  });
});

describe('character scene ownership', () => {
  it('stops animation owners before releasing the character visual component', () => {
    const root = new THREE.Group();
    const component = new CharacterComponent(root);
    const animator = new CharacterAnimationController(root, []);
    const events: string[] = [];
    const originalComponentDispose = component.dispose.bind(component);
    const originalAnimatorDispose = animator.dispose.bind(animator);
    const componentDispose = vi.spyOn(component, 'dispose').mockImplementation(() => {
      events.push('component');
      originalComponentDispose();
    });
    const animatorDispose = vi.spyOn(animator, 'dispose').mockImplementation(() => {
      events.push('animator');
      originalAnimatorDispose();
    });
    const lifecycle = new SceneLifecycle();

    lifecycle.register(component);
    lifecycle.register(animator);
    lifecycle.dispose();

    expect(animatorDispose).toHaveBeenCalledOnce();
    expect(componentDispose).toHaveBeenCalledOnce();
    expect(events).toEqual(['animator', 'component']);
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


describe('SceneLifecycle failure handling', () => {
  it('disposes a duplicate registration only once', () => {
    const resource = { dispose: vi.fn() };
    const lifecycle = new SceneLifecycle();

    lifecycle.register(resource);
    lifecycle.register(resource);
    lifecycle.dispose();

    expect(resource.dispose).toHaveBeenCalledOnce();
  });

  it('continues releasing later resources when an earlier disposer throws', () => {
    const events: string[] = [];
    const first = { dispose: vi.fn(() => { events.push('first'); throw new Error('first failure'); }) };
    const second = { dispose: vi.fn(() => { events.push('second'); }) };
    const lifecycle = new SceneLifecycle();

    lifecycle.register(first);
    lifecycle.register(second);
    lifecycle.registerDisposer(() => { events.push('resource:first'); throw new Error('resource failure'); });
    lifecycle.registerDisposer(() => { events.push('resource:second'); });

    expect(() => lifecycle.dispose()).toThrow('resource failure');
    expect(events).toEqual(['second', 'first', 'resource:second', 'resource:first']);
    expect(second.dispose).toHaveBeenCalledOnce();
    expect(first.dispose).toHaveBeenCalledOnce();
  });
});
