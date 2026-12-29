export interface NarrativePanelTextElement {
  textContent: string | null;
}

export interface NarrativePanelVisibilityElement {
  hidden: boolean;
}

export interface NarrativePanelContent {
  readonly speaker: string;
  readonly text: string;
  readonly progressLabel?: string;
  readonly actionLabel?: string;
}

export interface NarrativePanelElements {
  readonly panel?: NarrativePanelVisibilityElement;
  readonly speaker: NarrativePanelTextElement;
  readonly text: NarrativePanelTextElement;
  readonly progress?: NarrativePanelTextElement;
  readonly actionLabel?: NarrativePanelTextElement;
}

/** Renders shared narrative presentation without owning screen or game state. */
export function renderNarrativePanel(
  content: NarrativePanelContent | null,
  elements: NarrativePanelElements
): void {
  if (content === null) {
    if (elements.panel) elements.panel.hidden = true;
    return;
  }

  elements.speaker.textContent = content.speaker;
  elements.text.textContent = content.text;

  if (content.progressLabel !== undefined && elements.progress) {
    elements.progress.textContent = content.progressLabel;
  }
  if (content.actionLabel !== undefined && elements.actionLabel) {
    elements.actionLabel.textContent = content.actionLabel;
  }

  if (elements.panel) elements.panel.hidden = false;
}
