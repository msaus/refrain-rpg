import { describe, expect, it, vi } from 'vitest';
import { bindSaveLoadControls } from './save-load-controls';

type ClickListener = EventListenerOrEventListenerObject;

function createButton() {
  const listeners = new Set<ClickListener>();
  const addEventListener = vi.fn((type: string, listener: ClickListener) => {
    if (type === 'click') listeners.add(listener);
  });
  const removeEventListener = vi.fn((type: string, listener: ClickListener) => {
    if (type === 'click') listeners.delete(listener);
  });

  const button = {
    addEventListener,
    removeEventListener,
    click() {
      for (const listener of [...listeners]) {
        if (typeof listener === 'function') listener(new Event('click'));
        else listener.handleEvent(new Event('click'));
      }
    }
  } as unknown as HTMLButtonElement;

  return { button, addEventListener, removeEventListener };
}

describe('bindSaveLoadControls', () => {
  it('dispatches only the save callback when the save button is clicked', () => {
    const save = createButton();
    const load = createButton();
    const onSave = vi.fn();
    const onLoad = vi.fn();

    const binding = bindSaveLoadControls(
      { saveButton: save.button, loadButton: load.button },
      { save: onSave, load: onLoad }
    );

    save.button.click();

    expect(onSave).toHaveBeenCalledOnce();
    expect(onLoad).not.toHaveBeenCalled();
    binding.dispose();
  });

  it('dispatches only the load callback when the load button is clicked', () => {
    const save = createButton();
    const load = createButton();
    const onSave = vi.fn();
    const onLoad = vi.fn();

    const binding = bindSaveLoadControls(
      { saveButton: save.button, loadButton: load.button },
      { save: onSave, load: onLoad }
    );

    load.button.click();

    expect(onLoad).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
    binding.dispose();
  });

  it('does not throw when both buttons are missing', () => {
    const binding = bindSaveLoadControls(
      { saveButton: null, loadButton: null },
      { save: vi.fn(), load: vi.fn() }
    );

    expect(() => {
      binding.dispose();
      binding.dispose();
    }).not.toThrow();
  });

  it('keeps the load button active when the save button is missing', () => {
    const load = createButton();
    const onLoad = vi.fn();

    const binding = bindSaveLoadControls(
      { saveButton: null, loadButton: load.button },
      { save: vi.fn(), load: onLoad }
    );

    load.button.click();

    expect(onLoad).toHaveBeenCalledOnce();
    expect(load.addEventListener).toHaveBeenCalledOnce();
    binding.dispose();
  });

  it('keeps the save button active when the load button is missing', () => {
    const save = createButton();
    const onSave = vi.fn();

    const binding = bindSaveLoadControls(
      { saveButton: save.button, loadButton: null },
      { save: onSave, load: vi.fn() }
    );

    save.button.click();

    expect(onSave).toHaveBeenCalledOnce();
    expect(save.addEventListener).toHaveBeenCalledOnce();
    binding.dispose();
  });

  it('removes listeners on disposal and makes repeated disposal safe', () => {
    const save = createButton();
    const load = createButton();
    const onSave = vi.fn();
    const onLoad = vi.fn();

    const binding = bindSaveLoadControls(
      { saveButton: save.button, loadButton: load.button },
      { save: onSave, load: onLoad }
    );

    binding.dispose();
    binding.dispose();
    save.button.click();
    load.button.click();

    expect(save.removeEventListener).toHaveBeenCalledOnce();
    expect(load.removeEventListener).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
    expect(onLoad).not.toHaveBeenCalled();
  });
});
