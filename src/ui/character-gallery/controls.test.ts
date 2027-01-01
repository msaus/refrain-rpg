import { describe, expect, it, vi } from 'vitest';
import { bindCharacterGalleryControls } from './controls';

class FakeButton {
  private readonly listeners = new Map<string, Set<() => void>>();

  addEventListener(type: string, listener: () => void): void {
    const listeners = this.listeners.get(type) ?? new Set<() => void>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  click(): void {
    this.listeners.get('click')?.forEach((listener) => listener());
  }
}

function createElements() {
  const character = new FakeButton();
  const view = new FakeButton();
  const motion = new FakeButton();
  const open = new FakeButton();
  const close = new FakeButton();
  return {
    characterButtons: [{ characterId: 'leon', element: character }],
    viewButtons: [{ view: 'back', element: view }],
    motionButtons: [{ motion: 'walk', element: motion }],
    openButton: open,
    closeButton: close,
    buttons: { character, view, motion, open, close }
  };
}

describe('bindCharacterGalleryControls', () => {
  it('routes each gallery control click to its matching action with the configured value', () => {
    const elements = createElements();
    const actions = {
      selectCharacter: vi.fn(),
      selectView: vi.fn(),
      selectMotion: vi.fn(),
      openGallery: vi.fn(),
      closeGallery: vi.fn()
    };

    const binding = bindCharacterGalleryControls(elements, actions);

    elements.buttons.character.click();
    elements.buttons.view.click();
    elements.buttons.motion.click();
    elements.buttons.open.click();
    elements.buttons.close.click();

    expect(actions.selectCharacter).toHaveBeenCalledExactlyOnceWith('leon');
    expect(actions.selectView).toHaveBeenCalledExactlyOnceWith('back');
    expect(actions.selectMotion).toHaveBeenCalledExactlyOnceWith('walk');
    expect(actions.openGallery).toHaveBeenCalledOnce();
    expect(actions.closeGallery).toHaveBeenCalledOnce();

    binding.dispose();
  });

  it('removes all listeners when disposed and allows repeated disposal', () => {
    const elements = createElements();
    const actions = {
      selectCharacter: vi.fn(),
      selectView: vi.fn(),
      selectMotion: vi.fn(),
      openGallery: vi.fn(),
      closeGallery: vi.fn()
    };

    const binding = bindCharacterGalleryControls(elements, actions);
    binding.dispose();
    binding.dispose();

    Object.values(elements.buttons).forEach((button) => button.click());

    expect(actions.selectCharacter).not.toHaveBeenCalled();
    expect(actions.selectView).not.toHaveBeenCalled();
    expect(actions.selectMotion).not.toHaveBeenCalled();
    expect(actions.openGallery).not.toHaveBeenCalled();
    expect(actions.closeGallery).not.toHaveBeenCalled();
  });
});
