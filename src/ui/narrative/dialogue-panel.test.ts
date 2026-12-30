import { describe, expect, it } from 'vitest';
import { renderDialoguePanel } from './dialogue-panel';
import type { DialogueSession } from '../../game/dialogue';

function createElements() {
  return {
    panel: { hidden: true },
    speaker: { textContent: '前の話者' as string | null },
    text: { textContent: '前の台詞' as string | null },
    progress: { textContent: '2 / 3' as string | null }
  };
}

describe('renderDialoguePanel', () => {
  it('hides the panel without clearing the previous dialogue when the session is null', () => {
    const elements = createElements();

    renderDialoguePanel(null, elements);

    expect(elements.panel.hidden).toBe(true);
    expect(elements.speaker.textContent).toBe('前の話者');
    expect(elements.text.textContent).toBe('前の台詞');
    expect(elements.progress.textContent).toBe('2 / 3');
  });

  it('renders the active line and progress before showing the panel', () => {
    const elements = createElements();
    const session: DialogueSession = {
      lines: [
        { speaker: 'レオン', text: 'ここは騎士の世界か……。' },
        { speaker: 'セリア', text: 'レオン、無事でよかった！' }
      ],
      index: 1
    };

    renderDialoguePanel(session, elements);

    expect(elements.speaker.textContent).toBe('セリア');
    expect(elements.text.textContent).toBe('レオン、無事でよかった！');
    expect(elements.progress.textContent).toBe('2 / 2');
    expect(elements.panel.hidden).toBe(false);
  });
});
