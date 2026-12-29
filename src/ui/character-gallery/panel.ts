export interface CharacterGalleryPanelPresentation {
  readonly selectedCharacterId: string;
  readonly selectedCharacterName: string;
  readonly selectedCharacterRole: string;
  readonly loadStatus: string;
  readonly showStaticNote: boolean;
  readonly selectedView: string;
  readonly selectedMotion: string;
  readonly availableMotions: readonly string[];
}

interface TextElement {
  textContent: string | null;
}

interface HiddenElement {
  hidden: boolean;
}

interface ButtonElement {
  disabled: boolean;
  setAttribute(name: string, value: string): void;
}

export interface CharacterGalleryPanelElements {
  readonly selectedName: TextElement;
  readonly selectedRole: TextElement;
  readonly loadStatus: TextElement;
  readonly staticNote: HiddenElement;
  readonly motionButtons: readonly { readonly motion: string; readonly element: ButtonElement }[];
  readonly characterButtons: readonly { readonly characterId: string; readonly element: ButtonElement }[];
  readonly viewButtons: readonly { readonly view: string; readonly element: ButtonElement }[];
}

/** Renders the character gallery panel without owning game or animation state. */
export function renderCharacterGalleryPanel(
  presentation: CharacterGalleryPanelPresentation,
  elements: CharacterGalleryPanelElements
): void {
  elements.selectedName.textContent = presentation.selectedCharacterName;
  elements.selectedRole.textContent = presentation.selectedCharacterRole;
  elements.loadStatus.textContent = presentation.loadStatus;
  elements.staticNote.hidden = !presentation.showStaticNote;

  for (const { motion, element } of elements.motionButtons) {
    const available = presentation.availableMotions.includes(motion);
    element.disabled = !available;
    element.setAttribute(
      'aria-pressed',
      String(available && presentation.selectedMotion === motion)
    );
  }

  for (const { characterId, element } of elements.characterButtons) {
    element.setAttribute(
      'aria-pressed',
      String(characterId === presentation.selectedCharacterId)
    );
  }

  for (const { view, element } of elements.viewButtons) {
    element.setAttribute('aria-pressed', String(view === presentation.selectedView));
  }
}
