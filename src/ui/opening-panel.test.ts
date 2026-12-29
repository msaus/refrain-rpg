import { describe, expect, it } from 'vitest';
import { renderOpeningPanel, type OpeningPanelElements } from './opening-panel';

function createElements(): OpeningPanelElements {
  return {
    speaker: { textContent: '' },
    text: { textContent: '' },
    progress: { textContent: '' },
    nextButton: { textContent: '' }
  };
}

describe('renderOpeningPanel', () => {
  const lines = [
    { speaker: 'ナレーション', text: '超未来の物語。' },
    { speaker: 'セリア', text: 'レオン、準備はいい？' }
  ];

  it('renders the selected opening line and one-based progress', () => {
    const elements = createElements();

    renderOpeningPanel(1, lines, elements);

    expect(elements.speaker.textContent).toBe('セリア');
    expect(elements.text.textContent).toBe('レオン、準備はいい？');
    expect(elements.progress.textContent).toBe('2 / 2');
    expect(elements.nextButton.textContent).toBe('時代を越える');
  });

  it('shows the continue label before the final opening line', () => {
    const elements = createElements();

    renderOpeningPanel(0, lines, elements);

    expect(elements.progress.textContent).toBe('1 / 2');
    expect(elements.nextButton.textContent).toBe('次へ　▼');
  });
});
