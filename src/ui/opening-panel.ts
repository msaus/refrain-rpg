export interface OpeningPanelLine {
  readonly speaker: string;
  readonly text: string;
}

interface TextElement {
  textContent: string | null;
}

export interface OpeningPanelElements {
  readonly speaker: TextElement;
  readonly text: TextElement;
  readonly progress: TextElement;
  readonly nextButton: TextElement;
}

/** Renders the current opening line without owning story progression state. */
export function renderOpeningPanel(
  openingIndex: number,
  openingLines: readonly OpeningPanelLine[],
  elements: OpeningPanelElements
): void {
  const line = openingLines[openingIndex];
  elements.speaker.textContent = line.speaker;
  elements.text.textContent = line.text;
  elements.progress.textContent =
    String(openingIndex + 1) + ' / ' + String(openingLines.length);
  elements.nextButton.textContent =
    openingIndex === openingLines.length - 1 ? '時代を越える' : '次へ　▼';
}
