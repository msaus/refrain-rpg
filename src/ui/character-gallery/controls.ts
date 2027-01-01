export interface CharacterGalleryControlButton {
  addEventListener(type: 'click', listener: () => void): void;
  removeEventListener(type: 'click', listener: () => void): void;
}

export interface CharacterGalleryControlElements {
  readonly characterButtons: readonly {
    readonly characterId: string;
    readonly element: CharacterGalleryControlButton;
  }[];
  readonly viewButtons: readonly {
    readonly view: string;
    readonly element: CharacterGalleryControlButton;
  }[];
  readonly motionButtons: readonly {
    readonly motion: string;
    readonly element: CharacterGalleryControlButton;
  }[];
  readonly openButton: CharacterGalleryControlButton;
  readonly closeButton: CharacterGalleryControlButton;
}

export interface CharacterGalleryControlActions {
  selectCharacter(characterId: string): void;
  selectView(view: string): void;
  selectMotion(motion: string): void;
  openGallery(): void;
  closeGallery(): void;
}

/** Binds gallery DOM controls to runtime-owned actions and returns their cleanup. */
export function bindCharacterGalleryControls(
  elements: CharacterGalleryControlElements,
  actions: CharacterGalleryControlActions
): { dispose(): void } {
  const removers: Array<() => void> = [];
  const bind = (button: CharacterGalleryControlButton, action: () => void): void => {
    button.addEventListener('click', action);
    removers.push(() => button.removeEventListener('click', action));
  };

  elements.characterButtons.forEach(({ characterId, element }) => {
    bind(element, () => actions.selectCharacter(characterId));
  });
  elements.viewButtons.forEach(({ view, element }) => {
    bind(element, () => actions.selectView(view));
  });
  elements.motionButtons.forEach(({ motion, element }) => {
    bind(element, () => actions.selectMotion(motion));
  });
  bind(elements.openButton, actions.openGallery);
  bind(elements.closeButton, actions.closeGallery);

  let disposed = false;
  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      removers.forEach((remove) => remove());
    }
  };
}
