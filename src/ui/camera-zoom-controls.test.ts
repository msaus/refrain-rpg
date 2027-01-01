import { describe, expect, it, vi } from 'vitest';
import { bindCameraZoomControls } from './camera-zoom-controls';

function createButton(): HTMLButtonElement {
  return new EventTarget() as HTMLButtonElement;
}

describe('bindCameraZoomControls', () => {
  it('delegates the zoom-in button to its injected callback', () => {
    const zoomInButton = createButton();
    const zoomOutButton = createButton();
    const zoomIn = vi.fn();
    const zoomOut = vi.fn();

    bindCameraZoomControls({ zoomInButton, zoomOutButton }, { zoomIn, zoomOut });
    zoomInButton.dispatchEvent(new Event('click'));

    expect(zoomIn).toHaveBeenCalledOnce();
    expect(zoomOut).not.toHaveBeenCalled();
  });

  it('delegates the zoom-out button to its injected callback', () => {
    const zoomInButton = createButton();
    const zoomOutButton = createButton();
    const zoomIn = vi.fn();
    const zoomOut = vi.fn();

    bindCameraZoomControls({ zoomInButton, zoomOutButton }, { zoomIn, zoomOut });
    zoomOutButton.dispatchEvent(new Event('click'));

    expect(zoomOut).toHaveBeenCalledOnce();
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it('removes both listeners when disposed, including repeated disposal', () => {
    const zoomInButton = createButton();
    const zoomOutButton = createButton();
    const zoomIn = vi.fn();
    const zoomOut = vi.fn();
    const binding = bindCameraZoomControls({ zoomInButton, zoomOutButton }, { zoomIn, zoomOut });

    binding.dispose();
    binding.dispose();
    zoomInButton.dispatchEvent(new Event('click'));
    zoomOutButton.dispatchEvent(new Event('click'));

    expect(zoomIn).not.toHaveBeenCalled();
    expect(zoomOut).not.toHaveBeenCalled();
  });

  it('does not require either button to exist', () => {
    const zoomIn = vi.fn();
    const zoomOut = vi.fn();

    const binding = bindCameraZoomControls(
      { zoomInButton: null, zoomOutButton: null },
      { zoomIn, zoomOut }
    );

    expect(() => binding.dispose()).not.toThrow();
    expect(() => binding.dispose()).not.toThrow();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(zoomOut).not.toHaveBeenCalled();
  });

  it('binds the available button when the other button is missing', () => {
    const zoomOutButton = createButton();
    const zoomIn = vi.fn();
    const zoomOut = vi.fn();

    const binding = bindCameraZoomControls(
      { zoomInButton: null, zoomOutButton },
      { zoomIn, zoomOut }
    );
    zoomOutButton.dispatchEvent(new Event('click'));
    binding.dispose();
    zoomOutButton.dispatchEvent(new Event('click'));

    expect(zoomIn).not.toHaveBeenCalled();
    expect(zoomOut).toHaveBeenCalledOnce();
  });
});
