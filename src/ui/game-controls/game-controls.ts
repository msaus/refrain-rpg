import type { Direction } from '../../game/state';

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

export interface GameControlsElements {
  readonly runButton: HTMLButtonElement;
  readonly interactButton: HTMLButtonElement;
  readonly dialogueNextButton: HTMLButtonElement;
  readonly openingNextButton: HTMLButtonElement;
  readonly directionButtons: readonly HTMLButtonElement[];
}

type GameControlsEventTarget = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

export interface GameControlsEventTargets {
  readonly keyboardTarget: GameControlsEventTarget;
  readonly blurTarget: GameControlsEventTarget;
  readonly visibilityTarget: GameControlsEventTarget & Pick<Document, 'hidden'>;
}

export interface BoundGameControls {
  state: GameControlsState;
  releaseAll: () => void;
  dispose: () => void;
}

function isDirection(value: string | undefined): value is Direction {
  return value === 'up' || value === 'down' || value === 'left' || value === 'right';
}

export function bindGameControls(
  elements: GameControlsElements,
  eventTargets: GameControlsEventTargets,
  actions: GameControlsActions
): BoundGameControls {
  const state = new GameControlsState();
  const {
    runButton,
    interactButton,
    dialogueNextButton,
    openingNextButton,
    directionButtons
  } = elements;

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

  const handleKeyDown = (event: Event): void => handleGameKeyDown(event as KeyboardEvent, state, actions);
  const handleKeyUp = (event: Event): void => state.releaseKey((event as KeyboardEvent).key);
  const releaseAll = (): void => {
    state.releaseAll();
    renderRunButton();
    directionButtons.forEach((button) => button.classList.remove('pressed'));
  };
  const handleVisibilityChange = (): void => {
    if (eventTargets.visibilityTarget.hidden) releaseAll();
  };

  const validatedDirections = directionButtons.map((button) => {
    const value = button.dataset.dir;
    if (!isDirection(value)) throw new Error(`Unknown direction control value: ${String(value)}`);
    return { button, direction: value };
  });

  const directionListeners = validatedDirections.map(({ button, direction }) => {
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
  eventTargets.keyboardTarget.addEventListener('keydown', handleKeyDown);
  eventTargets.keyboardTarget.addEventListener('keyup', handleKeyUp);
  eventTargets.blurTarget.addEventListener('blur', releaseAll);
  eventTargets.visibilityTarget.addEventListener('visibilitychange', handleVisibilityChange);
  interactButton.addEventListener('click', actions.interact);
  dialogueNextButton.addEventListener('click', actions.advanceDialogue);
  openingNextButton.addEventListener('click', actions.advanceOpening);
  renderRunButton();

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    runButton.removeEventListener('click', handleRunToggle);
    eventTargets.keyboardTarget.removeEventListener('keydown', handleKeyDown);
    eventTargets.keyboardTarget.removeEventListener('keyup', handleKeyUp);
    eventTargets.blurTarget.removeEventListener('blur', releaseAll);
    eventTargets.visibilityTarget.removeEventListener('visibilitychange', handleVisibilityChange);
    interactButton.removeEventListener('click', actions.interact);
    dialogueNextButton.removeEventListener('click', actions.advanceDialogue);
    openingNextButton.removeEventListener('click', actions.advanceOpening);
    directionListeners.forEach((removeListeners) => removeListeners());
    releaseAll();
  };

  return { state, releaseAll, dispose };
}
