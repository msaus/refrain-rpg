import type { DialogueSession } from '../game/dialogue';

export interface DialoguePanelElements {
  panel: { hidden: boolean };
  speaker: { textContent: string | null };
  text: { textContent: string | null };
  progress: { textContent: string | null };
}

export function renderDialoguePanel(
  session: DialogueSession | null,
  elements: DialoguePanelElements
): void {
  if (!session) {
    elements.panel.hidden = true;
    return;
  }

  const line = session.lines[session.index];
  elements.speaker.textContent = line.speaker;
  elements.text.textContent = line.text;
  elements.progress.textContent = `${session.index + 1} / ${session.lines.length}`;
  elements.panel.hidden = false;
}
