import { afterEach, describe, expect, it, vi } from 'vitest';
import { bindGameControls, GameControlsState, handleGameKeyDown } from './game-controls';

afterEach(() => {
  vi.unstubAllGlobals();
});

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


class TestGameControlButton extends EventTarget {
  readonly tagName = 'BUTTON';
  readonly classList = {
    add: vi.fn(),
    remove: vi.fn(),
    toggle: vi.fn()
  };
  readonly dataset: { dir?: string };
  readonly setAttribute = vi.fn();
  readonly hasPointerCapture = vi.fn(() => false);
  readonly setPointerCapture = vi.fn();
  readonly releasePointerCapture = vi.fn();
  textContent = '';

  constructor(direction?: string) {
    super();
    this.dataset = direction ? { dir: direction } : {};
  }
}

class TestVisibilityTarget extends EventTarget {
  hidden = false;
}

function createBindingFixture() {
  const runButton = new TestGameControlButton();
  const interactButton = new TestGameControlButton();
  const dialogueNextButton = new TestGameControlButton();
  const openingNextButton = new TestGameControlButton();
  const directionButton = new TestGameControlButton('up');
  const keyboardTarget = new EventTarget();
  const blurTarget = new EventTarget();
  const visibilityTarget = new TestVisibilityTarget();
  const actions = createActions();
  const elements = {
    runButton: runButton as unknown as HTMLButtonElement,
    interactButton: interactButton as unknown as HTMLButtonElement,
    dialogueNextButton: dialogueNextButton as unknown as HTMLButtonElement,
    openingNextButton: openingNextButton as unknown as HTMLButtonElement,
    directionButtons: [directionButton as unknown as HTMLButtonElement]
  };
  const eventTargets = { keyboardTarget, blurTarget, visibilityTarget };

  return {
    runButton,
    interactButton,
    dialogueNextButton,
    openingNextButton,
    directionButton,
    keyboardTarget,
    blurTarget,
    visibilityTarget,
    actions,
    elements,
    eventTargets
  };
}


function stubLegacyBrowserGlobals(fixture: ReturnType<typeof createBindingFixture>): void {
  const elements = new Map<string, HTMLButtonElement>([
    ['run-toggle', fixture.elements.runButton],
    ['interact', fixture.elements.interactButton],
    ['dialogue-next', fixture.elements.dialogueNextButton],
    ['opening-next', fixture.elements.openingNextButton]
  ]);
  const documentTarget = Object.assign(new EventTarget(), {
    hidden: false,
    getElementById: (id: string) => elements.get(id) ?? null,
    querySelectorAll: () => fixture.elements.directionButtons
  });
  const windowTarget = new EventTarget();

  vi.stubGlobal('HTMLButtonElement', TestGameControlButton);
  vi.stubGlobal('document', documentTarget);
  vi.stubGlobal('window', windowTarget);
}

const bindInjectedGameControls = bindGameControls as unknown as (
  elements: ReturnType<typeof createBindingFixture>['elements'] & ReturnType<typeof createActions>,
  eventTargets: ReturnType<typeof createBindingFixture>['eventTargets'],
  actions: ReturnType<typeof createActions>
) => ReturnType<typeof bindGameControls>;

describe('bindGameControls injected dependencies', () => {
  it('registers keyboard listeners on the injected keyboard target', () => {
    const fixture = createBindingFixture();
    stubLegacyBrowserGlobals(fixture);
    const binding = bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions);
    const keydown = Object.assign(new Event('keydown'), { key: 'W' });
    const keyup = Object.assign(new Event('keyup'), { key: 'W' });

    fixture.keyboardTarget.dispatchEvent(keydown);
    expect(binding.state.keys.has('w')).toBe(true);
    fixture.keyboardTarget.dispatchEvent(keyup);
    expect(binding.state.keys.has('w')).toBe(false);

    binding.dispose();
  });

  it('releases keyboard and pointer state and resets the run toggle on injected blur', () => {
    const fixture = createBindingFixture();
    stubLegacyBrowserGlobals(fixture);
    const binding = bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions);
    fixture.runButton.dispatchEvent(new Event('click'));
    fixture.keyboardTarget.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }));
    fixture.directionButton.dispatchEvent(Object.assign(new Event('pointerdown'), {
      pointerId: 1,
      pointerType: 'touch',
      button: 0,
      preventDefault: vi.fn()
    }));

    fixture.blurTarget.dispatchEvent(new Event('blur'));

    expect(binding.state.keys.size).toBe(0);
    expect(binding.state.heldDirections.size).toBe(0);
    expect(binding.state.isRunEnabled()).toBe(false);
    expect(fixture.directionButton.classList.remove).toHaveBeenCalledWith('pressed');
    binding.dispose();
  });

  it('releases all input when the injected visibility target becomes hidden', () => {
    const fixture = createBindingFixture();
    stubLegacyBrowserGlobals(fixture);
    const binding = bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions);
    binding.state.pressKey('w');
    fixture.visibilityTarget.hidden = true;

    fixture.visibilityTarget.dispatchEvent(new Event('visibilitychange'));

    expect(binding.state.keys.size).toBe(0);
    expect(binding.state.isRunEnabled()).toBe(false);
    binding.dispose();
  });

  it('rejects direction buttons with an invalid data-dir value', () => {
    const fixture = createBindingFixture();
    fixture.elements.directionButtons = [new TestGameControlButton('diagonal') as unknown as HTMLButtonElement];
    stubLegacyBrowserGlobals(fixture);

    expect(() => bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions))
      .toThrow('Unknown direction control value: diagonal');
  });

  it('validates all direction values before attaching any pointer listeners', () => {
    const fixture = createBindingFixture();
    const firstButton = new TestGameControlButton('up');
    fixture.elements.directionButtons = [
      firstButton as unknown as HTMLButtonElement,
      new TestGameControlButton('diagonal') as unknown as HTMLButtonElement
    ];
    stubLegacyBrowserGlobals(fixture);

    expect(() => bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions))
      .toThrow('Unknown direction control value: diagonal');

    firstButton.dispatchEvent(Object.assign(new Event('pointerdown'), {
      pointerId: 1,
      pointerType: 'touch',
      button: 0,
      preventDefault: vi.fn()
    }));
    expect(firstButton.classList.add).not.toHaveBeenCalled();
  });

  it('removes listeners from every injected target and is safe to dispose twice', () => {
    const fixture = createBindingFixture();
    stubLegacyBrowserGlobals(fixture);
    const binding = bindInjectedGameControls({ ...fixture.elements, ...fixture.actions }, fixture.eventTargets, fixture.actions);
    fixture.keyboardTarget.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }));
    expect(binding.state.keys.has('w')).toBe(true);

    binding.dispose();
    binding.dispose();

    binding.state.pressKey('w');
    binding.state.setRunEnabled(true);
    fixture.keyboardTarget.dispatchEvent(Object.assign(new Event('keydown'), { key: 'e' }));
    fixture.directionButton.dispatchEvent(Object.assign(new Event('pointerdown'), {
      pointerId: 2,
      pointerType: 'touch',
      button: 0,
      preventDefault: vi.fn()
    }));
    fixture.blurTarget.dispatchEvent(new Event('blur'));
    fixture.visibilityTarget.hidden = true;
    fixture.visibilityTarget.dispatchEvent(new Event('visibilitychange'));
    fixture.interactButton.dispatchEvent(new Event('click'));
    fixture.dialogueNextButton.dispatchEvent(new Event('click'));
    fixture.openingNextButton.dispatchEvent(new Event('click'));
    fixture.runButton.dispatchEvent(new Event('click'));

    expect(binding.state.keys.has('w')).toBe(true);
    expect(binding.state.keys.has('e')).toBe(false);
    expect(binding.state.heldDirections.size).toBe(0);
    expect(binding.state.isRunEnabled()).toBe(true);
    expect(fixture.actions.interact).not.toHaveBeenCalled();
    expect(fixture.actions.advanceDialogue).not.toHaveBeenCalled();
    expect(fixture.actions.advanceOpening).not.toHaveBeenCalled();
  });
});
