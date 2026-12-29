import { describe, expect, it } from 'vitest';
import { renderNarrativePanel, type NarrativePanelElements } from './narrative-panel';

function createElements(): NarrativePanelElements {
  return {
    panel: { hidden: true },
    speaker: { textContent: '前の話者' },
    text: { textContent: '前の本文' },
    progress: { textContent: '1 / 3' },
    actionLabel: { textContent: '前の操作' }
  };
}

describe('renderNarrativePanel', () => {
  it('renders narrative content and optional labels before showing the panel', () => {
    const elements = createElements();

    renderNarrativePanel({
      speaker: 'セリア',
      text: 'レオン、準備はいい？',
      progressLabel: '2 / 2',
      actionLabel: '時代を越える'
    }, elements);

    expect(elements.speaker.textContent).toBe('セリア');
    expect(elements.text.textContent).toBe('レオン、準備はいい？');
    expect(elements.progress?.textContent).toBe('2 / 2');
    expect(elements.actionLabel?.textContent).toBe('時代を越える');
    expect(elements.panel?.hidden).toBe(false);
  });

  it('hides a nullable panel without clearing the previous narrative content', () => {
    const elements = createElements();

    renderNarrativePanel(null, elements);

    expect(elements.panel?.hidden).toBe(true);
    expect(elements.speaker.textContent).toBe('前の話者');
    expect(elements.text.textContent).toBe('前の本文');
    expect(elements.progress?.textContent).toBe('1 / 3');
    expect(elements.actionLabel?.textContent).toBe('前の操作');
  });

  it('supports screens that do not render progress, action labels, or panel visibility', () => {
    const elements: NarrativePanelElements = {
      speaker: { textContent: '' },
      text: { textContent: '' }
    };

    renderNarrativePanel({
      speaker: 'ナレーション',
      text: '新しい時代が始まる。'
    }, elements);

    expect(elements.speaker.textContent).toBe('ナレーション');
    expect(elements.text.textContent).toBe('新しい時代が始まる。');
  });
  
  it('leaves optional elements unchanged when optional labels are omitted', () => {
    const elements = createElements();

    renderNarrativePanel({
      speaker: 'レオン',
      text: 'ここが騎士の世界か……。'
    }, elements);

    expect(elements.progress?.textContent).toBe('1 / 3');
    expect(elements.actionLabel?.textContent).toBe('前の操作');
    expect(elements.panel?.hidden).toBe(false);
  });
});
