export interface BattleActionPanelActions {
  readonly leon: () => void;
  readonly seria: () => void;
  readonly gran: () => void;
  readonly combo: () => void;
}

export interface BattleActionPanelVisibility {
  /** Whether the corresponding action button should be hidden. */
  readonly leon: boolean;
  readonly seria: boolean;
  readonly gran: boolean;
  readonly combo: boolean;
}

export interface BattleActionPanelElements {
  readonly leonButton: HTMLButtonElement;
  readonly seriaButton: HTMLButtonElement;
  readonly granButton: HTMLButtonElement;
  readonly comboButton: HTMLButtonElement;
}

/** Owns battle action button presentation and listener lifecycle, not battle rules. */
export class BattleActionPanel {
  private readonly buttons: Record<keyof BattleActionPanelActions, HTMLButtonElement>;
  private readonly listeners: Array<{
    button: HTMLButtonElement;
    listener: EventListener;
  }> = [];
  private disposed = false;

  constructor(
    actions: BattleActionPanelActions,
    elements: BattleActionPanelElements
  ) {
    this.buttons = {
      leon: elements.leonButton,
      seria: elements.seriaButton,
      gran: elements.granButton,
      combo: elements.comboButton
    };

    const bindings: Array<[keyof BattleActionPanelActions, () => void]> = [
      ['leon', actions.leon],
      ['seria', actions.seria],
      ['gran', actions.gran],
      ['combo', actions.combo]
    ];
    for (const [action, callback] of bindings) {
      const button = this.buttons[action];
      const listener: EventListener = () => callback();
      button.addEventListener('click', listener);
      this.listeners.push({ button, listener });
    }
  }

  /** Applies hidden-state booleans computed by the battle composition owner. */
  setVisibility(visibility: BattleActionPanelVisibility): void {
    if (this.disposed) return;
    this.buttons.leon.hidden = visibility.leon;
    this.buttons.seria.hidden = visibility.seria;
    this.buttons.gran.hidden = visibility.gran;
    this.buttons.combo.hidden = visibility.combo;
  }

  /** Removes all listeners registered by this panel. Safe to call repeatedly. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const { button, listener } of this.listeners) {
      button.removeEventListener('click', listener);
    }
    this.listeners.length = 0;
  }
}
