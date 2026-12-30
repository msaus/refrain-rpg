import type { DialogueSession } from '../../game/dialogue';
import { renderDialoguePanel, type DialoguePanelElements } from './dialogue-panel';
import { renderOpeningPanel, type OpeningPanelElements, type OpeningPanelLine } from './opening-panel';

export interface NarrativeScreenCompositionElements {
  readonly opening: OpeningPanelElements;
  readonly dialogue: DialoguePanelElements;
}

export interface NarrativeScreenComposition {
  renderOpening(index: number, lines: readonly OpeningPanelLine[]): void;
  renderDialogue(session: DialogueSession | null): void;
}

/** Composes narrative screen presentation without owning story or application state. */
export function createNarrativeScreenComposition(
  elements: NarrativeScreenCompositionElements
): NarrativeScreenComposition {
  return {
    renderOpening: (index, lines) => renderOpeningPanel(index, lines, elements.opening),
    renderDialogue: (session) => renderDialoguePanel(session, elements.dialogue)
  };
}
