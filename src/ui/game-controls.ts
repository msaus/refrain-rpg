import type { Direction } from '../game/state';

export interface GameControlsActions {
  isOpening: () => boolean;
  advanceOpening: () => void;
  isCharacterGalleryOpen: () => boolean;
  closeCharacterGallery: () => void;
  isDialogueOpen: () => boolean;
  advanceDialogue: () => void;
  interact: () => void;
}

export class GameControlsState {
  readonly keys = new Set<string>();
  readonly heldDirections = new Set<Direction>();
  private runEnabled = false;

  pressKey(key: string): void {
    this.keys.add(key.toLowerCase());
  }

  releaseKey(key: string): void {
    this.keys.delete(key.toLowerCase());
  }

  pressDirection(direction: Direction): void {
    this.heldDirections.add(direction);
  }

  releaseDirection(direction: Direction): void {
    this.heldDirections.delete(direction);
  }

  setRunEnabled(enabled: boolean): void {
    this.runEnabled = enabled;
  }

  isRunEnabled(): boolean {
    return this.runEnabled;
  }

  isRunning(): boolean {
    return this.runEnabled || this.keys.has('shift');
  }

  resolveDirection(): Direction | undefined {
    if (this.heldDirections.has('up') || this.keys.has('w') || this.keys.has('arrowup')) return 'up';
    if (this.heldDirections.has('down') || this.keys.has('s') || this.keys.has('arrowdown')) return 'down';
    if (this.heldDirections.has('left') || this.keys.has('a') || this.keys.has('arrowleft')) return 'left';
    if (this.heldDirections.has('right') || this.keys.has('d') || this.keys.has('arrowright')) return 'right';
    return undefined;
  }

  releaseAll(): void {
    this.keys.clear();
    this.heldDirections.clear();
    this.runEnabled = false;
  }
}

export function handleGameKeyDown(
  event: Pick<KeyboardEvent, 'key' | 'preventDefault'>,
  state: GameControlsState,
  actions: GameControlsActions
): void {
  const key = event.key.toLowerCase();
  if (actions.isOpening()) {
    if (key === ' ' || key === 'e' || key === 'enter') {
      event.preventDefault();
      actions.advanceOpening();
    }
    return;
  }
  if (actions.isCharacterGalleryOpen()) {
    if (key === 'escape') actions.closeCharacterGallery();
    event.preventDefault();
    return;
  }

  state.pressKey(key);
  if (key === ' ' || key === 'e' || key === 'enter') {
    event.preventDefault();
    if (actions.isDialogueOpen()) actions.advanceDialogue();
    else actions.interact();
  }
}

export interface BoundGameControls {
  state: GameControlsState;
  releaseAll: () => void;
  dispose: () => void;
}

function requireButton(id: string): HTMLButtonElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLButtonElement)) {
    throw new Error(`Required game control button "#${id}" was not found.`);
  }
  return element;
}

function isDirection(value: string | undefined): value is Direction {
  return value === 'up' || value === 'down' || value === 'left' || value === 'right';
}

export function bindGameControls(actions: GameControlsActions): BoundGameControls {
  const state = new GameControlsState();
  const runButton = requireButton('run-toggle');
  const interactButton = requireButton('interact');
  const dialogueNextButton = requireButton('dialogue-next');
  const openingNextButton = requireButton('opening-next');
  const directionButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-dir]')];

  const renderRunButton = (): void => {
    const enabled = state.isRunEnabled();
    runButton.classList.toggle('active', enabled);
    runButton.setAttribute('aria-pressed', String(enabled));
    runButton.textContent = enabled ? '走る：ON' : '走る';
  };
  const setRunEnabled = (enabled: boolean): void => {
    state.setRunEnabled(enabled);
    renderRunButton();
  };
  const handleRunToggle = (): void => setRunEnabled(!state.isRunEnabled());

  const handleKeyDown = (event: KeyboardEvent): void => handleGameKeyDown(event, state, actions);
  const handleKeyUp = (event: KeyboardEvent): void => state.releaseKey(event.key);
  const releaseAll = (): void => {
    state.releaseAll();
    renderRunButton();
    directionButtons.forEach((button) => button.classList.remove('pressed'));
  };
  const handleVisibilityChange = (): void => {
    if (document.hidden) releaseAll();
  };

  const directionListeners = directionButtons.map((button) => {
    const value = button.dataset.dir;
    if (!isDirection(value)) throw new Error(`Unknown direction control value: ${String(value)}`);
    const direction = value;
    const down = (event: PointerEvent): void => {
      event.preventDefault();
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      state.pressDirection(direction);
      button.classList.add('pressed');
      if (event.isTrusted && !button.hasPointerCapture(event.pointerId)) button.setPointerCapture(event.pointerId);
    };
    const up = (event: PointerEvent): void => {
      event.preventDefault();
      state.releaseDirection(direction);
      button.classList.remove('pressed');
      if (event.isTrusted && button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
    return () => {
      button.removeEventListener('pointerdown', down);
      button.removeEventListener('pointerup', up);
      button.removeEventListener('pointercancel', up);
      button.removeEventListener('lostpointercapture', up);
    };
  });

  runButton.addEventListener('click', handleRunToggle);
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  interactButton.addEventListener('click', actions.interact);
  dialogueNextButton.addEventListener('click', actions.advanceDialogue);
  openingNextButton.addEventListener('click', actions.advanceOpening);
  renderRunButton();

  const dispose = (): void => {
    runButton.removeEventListener('click', handleRunToggle);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', releaseAll);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    interactButton.removeEventListener('click', actions.interact);
    dialogueNextButton.removeEventListener('click', actions.advanceDialogue);
    openingNextButton.removeEventListener('click', actions.advanceOpening);
    directionListeners.forEach((removeListeners) => removeListeners());
    releaseAll();
  };

  return { state, releaseAll, dispose };
}
