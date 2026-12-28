import { describe, expect, it, vi } from 'vitest';
import { GameControlsState, handleGameKeyDown } from './game-controls';

function createActions(overrides: Partial<{
  isOpening: () => boolean;
  advanceOpening: () => void;
  isCharacterGalleryOpen: () => boolean;
  closeCharacterGallery: () => void;
  isDialogueOpen: () => boolean;
  advanceDialogue: () => void;
  interact: () => void;
}> = {}) {
  return {
    isOpening: () => false,
    advanceOpening: vi.fn(),
    isCharacterGalleryOpen: () => false,
    closeCharacterGallery: vi.fn(),
    isDialogueOpen: () => false,
    advanceDialogue: vi.fn(),
    interact: vi.fn(),
    ...overrides
  };
}

function keyEvent(key: string) {
  return { key, preventDefault: vi.fn() };
}

describe('GameControlsState', () => {
  it('normalizes pressed keys and releases them case-insensitively', () => {
    const controls = new GameControlsState();
    controls.pressKey('W');
    expect([...controls.keys]).toEqual(['w']);
    controls.releaseKey('SHIFT');
    controls.pressKey('Shift');
    controls.releaseKey('SHIFT');
    expect(controls.keys.has('shift')).toBe(false);
  });

  it('resolves held directions in the established up, down, left, right priority', () => {
    const controls = new GameControlsState();
    controls.pressDirection('right');
    controls.pressDirection('left');
    controls.pressDirection('down');
    controls.pressDirection('up');
    expect(controls.resolveDirection()).toBe('up');
    controls.releaseDirection('up');
    expect(controls.resolveDirection()).toBe('down');
    controls.releaseDirection('down');
    expect(controls.resolveDirection()).toBe('left');
  });

  it('resolves WASD and arrow-key aliases alongside pointer directions', () => {
    const controls = new GameControlsState();
    controls.pressKey('ArrowLeft');
    controls.pressDirection('right');
    expect(controls.resolveDirection()).toBe('left');
    controls.releaseKey('ArrowLeft');
    controls.pressKey('W');
    expect(controls.resolveDirection()).toBe('up');
    controls.releaseKey('w');
    expect(controls.resolveDirection()).toBe('right');
  });

  it('combines the run toggle and Shift without conflating their state', () => {
    const controls = new GameControlsState();
    expect(controls.isRunning()).toBe(false);
    controls.setRunEnabled(true);
    expect(controls.isRunEnabled()).toBe(true);
    expect(controls.isRunning()).toBe(true);
    controls.setRunEnabled(false);
    controls.pressKey('Shift');
    expect(controls.isRunEnabled()).toBe(false);
    expect(controls.isRunning()).toBe(true);
    controls.releaseKey('shift');
    expect(controls.isRunning()).toBe(false);
  });

  it('releases all held input and disables the run toggle', () => {
    const controls = new GameControlsState();
    controls.pressKey('w');
    controls.pressKey('shift');
    controls.pressDirection('up');
    controls.setRunEnabled(true);
    controls.releaseAll();
    expect([...controls.keys]).toEqual([]);
    expect([...controls.heldDirections]).toEqual([]);
    expect(controls.isRunEnabled()).toBe(false);
    expect(controls.isRunning()).toBe(false);
    expect(controls.resolveDirection()).toBeUndefined();
  });
});

describe('game keyboard routing', () => {
  it('advances the opening for Space, E, or Enter without retaining movement input', () => {
    for (const key of [' ', 'e', 'Enter']) {
      const controls = new GameControlsState();
      const actions = createActions({ isOpening: () => true });
      const event = keyEvent(key);
      handleGameKeyDown(event, controls, actions);
      expect(event.preventDefault).toHaveBeenCalledOnce();
      expect(actions.advanceOpening).toHaveBeenCalledOnce();
      expect([...controls.keys]).toEqual([]);
    }
  });

  it('ignores movement keys while the opening overlay is active', () => {
    const controls = new GameControlsState();
    const actions = createActions({ isOpening: () => true });
    const event = keyEvent('w');
    handleGameKeyDown(event, controls, actions);
    expect([...controls.keys]).toEqual([]);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(actions.interact).not.toHaveBeenCalled();
  });

  it('closes the character gallery on Escape and consumes other keys while it is open', () => {
    const controls = new GameControlsState();
    const actions = createActions({ isCharacterGalleryOpen: () => true });
    const event = keyEvent('Escape');
    handleGameKeyDown(event, controls, actions);
    expect(actions.closeCharacterGallery).toHaveBeenCalledOnce();
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect([...controls.keys]).toEqual([]);

    const movement = keyEvent('w');
    handleGameKeyDown(movement, controls, actions);
    expect(movement.preventDefault).toHaveBeenCalledOnce();
    expect([...controls.keys]).toEqual([]);
  });

  it('advances dialogue instead of interacting with the world when dialogue is open', () => {
    const controls = new GameControlsState();
    const actions = createActions({ isDialogueOpen: () => true });
    const event = keyEvent('e');
    handleGameKeyDown(event, controls, actions);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(actions.advanceDialogue).toHaveBeenCalledOnce();
    expect(actions.interact).not.toHaveBeenCalled();
  });

  it('uses the world interaction callback when no dialogue is open', () => {
    const controls = new GameControlsState();
    const actions = createActions();
    const event = keyEvent('Enter');
    handleGameKeyDown(event, controls, actions);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(actions.interact).toHaveBeenCalledOnce();
    expect(actions.advanceDialogue).not.toHaveBeenCalled();
  });

  it('retains normal movement keys while gameplay is active', () => {
    const controls = new GameControlsState();
    const actions = createActions();
    handleGameKeyDown(keyEvent('W'), controls, actions);
    expect(controls.keys.has('w')).toBe(true);
    expect(actions.interact).not.toHaveBeenCalled();
  });
});
