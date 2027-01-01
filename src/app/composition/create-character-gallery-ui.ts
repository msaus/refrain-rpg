import type { CharacterGalleryPanelElements } from '../../ui/character-gallery';

export interface CharacterGalleryUiCompositionRoot {
  querySelector<T extends Element>(selectors: string): T | null;
  querySelectorAll<T extends Element>(selectors: string): NodeListOf<T>;
}

/** Resolves the existing gallery panel DOM contract once for the UI renderer. */
export function createCharacterGalleryUiComposition(
  root: CharacterGalleryUiCompositionRoot = document
): CharacterGalleryPanelElements & {
  readonly openButton: HTMLButtonElement;
  readonly closeButton: HTMLButtonElement;
} {
  const required = <T extends Element>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Missing required character gallery element: ${selector}`);
    }
    return element;
  };

  const mapButtons = <T extends HTMLButtonElement>(
    selector: string,
    readValue: (element: T) => string | undefined,
    attributeName: string
  ) => Array.from(root.querySelectorAll<T>(selector)).map((element, index) => {
    const value = readValue(element);
    if (!value || value.trim().length === 0) {
      throw new Error(
        `Missing ${attributeName} value on character gallery button at index ${index}`
      );
    }
    return { value, element };
  });

  return {
    selectedName: required<HTMLElement>('#character-gallery-selected-name'),
    selectedRole: required<HTMLElement>('#character-gallery-selected-role'),
    loadStatus: required<HTMLElement>('#character-gallery-load-status'),
    staticNote: required<HTMLElement>('#character-gallery-static-note'),
    openButton: required<HTMLButtonElement>('#character-gallery-toggle'),
    closeButton: required<HTMLButtonElement>('#character-gallery-close'),
    motionButtons: mapButtons(
      '[data-gallery-motion]',
      (element) => element.dataset.galleryMotion,
      'data-gallery-motion'
    ).map(({ value, element }) => ({ motion: value, element })),
    characterButtons: mapButtons(
      '[data-gallery-character]',
      (element) => element.dataset.galleryCharacter,
      'data-gallery-character'
    ).map(({ value, element }) => ({ characterId: value, element })),
    viewButtons: mapButtons(
      '[data-gallery-view]',
      (element) => element.dataset.galleryView,
      'data-gallery-view'
    ).map(({ value, element }) => ({ view: value, element }))
  };
}
