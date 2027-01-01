import { describe, expect, it, vi } from 'vitest';
import { registerRendererContextLifecycle } from './index';
import type { RendererContextLifecycleTarget } from './index';

describe('registerRendererContextLifecycle', () => {
  it('stops the render loop and reports a lost WebGL context', () => {
    const domElement = new EventTarget();
    const setAnimationLoop = vi.fn();
    const renderer: RendererContextLifecycleTarget = { domElement, setAnimationLoop };
    const showMessage = vi.fn();
    const animate = () => {};

    registerRendererContextLifecycle(
      renderer,
      animate,
      showMessage
    );

    const event = new Event('webglcontextlost', { cancelable: true });
    domElement.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(setAnimationLoop).toHaveBeenCalledWith(null);
    expect(showMessage).toHaveBeenCalledWith('3D描画が一時停止しました。端末の状態を確認しています。');
  });

  it('restarts the render loop and reports a restored WebGL context', () => {
    const domElement = new EventTarget();
    const setAnimationLoop = vi.fn();
    const showMessage = vi.fn();
    const animate = () => {};

    registerRendererContextLifecycle(
      { domElement, setAnimationLoop },
      animate,
      showMessage
    );
    domElement.dispatchEvent(new Event('webglcontextrestored'));

    expect(setAnimationLoop).toHaveBeenCalledWith(animate);
    expect(showMessage).toHaveBeenCalledWith('3D描画を再開しました。');
  });

  it('removes both context listeners when the app lifecycle is disposed', () => {
    const domElement = new EventTarget();
    const setAnimationLoop = vi.fn();
    const showMessage = vi.fn();
    const animate = () => {};
    const dispose = registerRendererContextLifecycle(
      { domElement, setAnimationLoop },
      animate,
      showMessage
    );

    dispose();
    domElement.dispatchEvent(new Event('webglcontextrestored'));

    expect(setAnimationLoop).not.toHaveBeenCalled();
    expect(showMessage).not.toHaveBeenCalled();
  });
});
