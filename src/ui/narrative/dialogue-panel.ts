import type { DialogueSession } from '../../game/dialogue';
import { renderNarrativePanel, type NarrativePanelTextElement, type NarrativePanelVisibilityElement } from './narrative-panel';

export interface DialoguePanelElements {
  readonly panel: NarrativePanelVisibilityElement;
  readonly speaker: NarrativePanelTextElement;
  readonly text: NarrativePanelTextElement;
  readonly progress: NarrativePanelTextElement;
}

export function renderDialoguePanel(
  session: DialogueSession | null,
  elements: DialoguePanelElements
): void {
  if (!session) {
    renderNarrativePanel(null, elements);
    return;
  }

  const line = session.lines[session.index];
  renderNarrativePanel({
    speaker: line.speaker,
    text: line.text,
    progressLabel: String(session.index + 1) + ' / ' + String(session.lines.length)
  }, elements);
}
