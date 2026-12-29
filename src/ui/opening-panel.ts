import { renderNarrativePanel, type NarrativePanelTextElement } from './narrative-panel';

export interface OpeningPanelLine {
  readonly speaker: string;
  readonly text: string;
}

export interface OpeningPanelElements {
  readonly speaker: NarrativePanelTextElement;
  readonly text: NarrativePanelTextElement;
  readonly progress: NarrativePanelTextElement;
  readonly nextButton: NarrativePanelTextElement;
}

/** Maps opening story data to the shared narrative presentation renderer. */
export function renderOpeningPanel(
  openingIndex: number,
  openingLines: readonly OpeningPanelLine[],
  elements: OpeningPanelElements
): void {
  const line = openingLines[openingIndex];

  renderNarrativePanel({
    speaker: line.speaker,
    text: line.text,
    progressLabel: String(openingIndex + 1) + ' / ' + String(openingLines.length),
    actionLabel: openingIndex === openingLines.length - 1 ? '時代を越える' : '次へ　▼'
  }, {
    speaker: elements.speaker,
    text: elements.text,
    progress: elements.progress,
    actionLabel: elements.nextButton
  });
}
