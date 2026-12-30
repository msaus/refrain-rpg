import { describe, expect, it } from 'vitest';
import { createNarrativeScreenComposition } from './narrative-screen-composition';
import type { DialogueSession } from '../../game/dialogue';

describe('createNarrativeScreenComposition', () => {
  it('renders opening content through the supplied screen elements', () => {
    const elements = {
      opening: {
        speaker: { textContent: '' as string | null },
        text: { textContent: '' as string | null },
        progress: { textContent: '' as string | null },
        nextButton: { textContent: '' as string | null }
      },
      dialogue: {
        panel: { hidden: true },
        speaker: { textContent: '' as string | null },
        text: { textContent: '' as string | null },
        progress: { textContent: '' as string | null }
      }
    };
    const screens = createNarrativeScreenComposition(elements);

    screens.renderOpening(1, [
      { speaker: 'ナレーション', text: '超未来の物語。' },
      { speaker: 'セリア', text: 'レオン、準備はいい？' }
    ]);

    expect(elements.opening.speaker.textContent).toBe('セリア');
    expect(elements.opening.text.textContent).toBe('レオン、準備はいい？');
    expect(elements.opening.progress.textContent).toBe('2 / 2');
    expect(elements.opening.nextButton.textContent).toBe('時代を越える');
  });

  it('renders dialogue sessions and hides without clearing the last line', () => {
    const elements = {
      opening: {
        speaker: { textContent: '' as string | null },
        text: { textContent: '' as string | null },
        progress: { textContent: '' as string | null },
        nextButton: { textContent: '' as string | null }
      },
      dialogue: {
        panel: { hidden: true },
        speaker: { textContent: '' as string | null },
        text: { textContent: '' as string | null },
        progress: { textContent: '' as string | null }
      }
    };
    const screens = createNarrativeScreenComposition(elements);
    const session: DialogueSession = {
      lines: [
        { speaker: 'レオン', text: 'ここは騎士の世界か……。' },
        { speaker: 'セリア', text: 'レオン、無事でよかった！' }
      ],
      index: 1
    };

    screens.renderDialogue(session);
    expect(elements.dialogue.panel.hidden).toBe(false);
    expect(elements.dialogue.speaker.textContent).toBe('セリア');
    expect(elements.dialogue.text.textContent).toBe('レオン、無事でよかった！');
    expect(elements.dialogue.progress.textContent).toBe('2 / 2');

    screens.renderDialogue(null);
    expect(elements.dialogue.panel.hidden).toBe(true);
    expect(elements.dialogue.speaker.textContent).toBe('セリア');
    expect(elements.dialogue.text.textContent).toBe('レオン、無事でよかった！');
    expect(elements.dialogue.progress.textContent).toBe('2 / 2');
  });
});
