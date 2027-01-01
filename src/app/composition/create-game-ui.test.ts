import { describe, expect, it } from 'vitest';
import { createGameUiComposition } from './create-game-ui';

function createFixture() {
  const ids = [
    'opening-speaker',
    'opening-text',
    'opening-progress',
    'opening-next',
    'dialogue',
    'dialogue-speaker',
    'dialogue-text',
    'dialogue-progress',
    'enemy-status',
    'enemy-name',
    'enemy-hp',
    'enemy-hp-fill',
    'enemy-intent',
    'zoom-in',
    'zoom-out',
    'zoom-level',
    'save',
    'load'
  ] as const;
  const elements = new Map<string, HTMLElement>(
    ids.map((id) => [
      id,
      {
        textContent: '',
        hidden: id === 'dialogue' || id === 'enemy-status',
        style: { width: '' }
      } as unknown as HTMLElement
    ])
  );
  const requestedIds: string[] = [];
  const root = {
    getElementById(id: string): HTMLElement | null {
      requestedIds.push(id);
      return elements.get(id) ?? null;
    }
  };

  return { elements, requestedIds, root };
}

describe('createGameUiComposition', () => {
  it('wires existing narrative and battle status elements by their DOM ids', () => {
    const { elements, requestedIds, root } = createFixture();

    const composition = createGameUiComposition(root);

    expect(requestedIds).toEqual([
      'opening-speaker',
      'opening-text',
      'opening-progress',
      'opening-next',
      'dialogue',
      'dialogue-speaker',
      'dialogue-text',
      'dialogue-progress',
      'enemy-status',
      'enemy-name',
      'enemy-hp',
      'enemy-hp-fill',
      'enemy-intent',
      'zoom-in',
      'zoom-out',
      'zoom-level',
      'save',
      'load'
    ]);
    expect(composition.zoomControls).toEqual({
      zoomInButton: elements.get('zoom-in'),
      zoomOutButton: elements.get('zoom-out'),
      zoomLevel: elements.get('zoom-level')
    });
    expect(composition.battleStatusPanelElements).toEqual({
      panel: elements.get('enemy-status'),
      enemyName: elements.get('enemy-name'),
      hpLabel: elements.get('enemy-hp'),
      hpFill: elements.get('enemy-hp-fill'),
      intentLabel: elements.get('enemy-intent')
    });
    expect(composition.saveLoadControls).toEqual({
      saveButton: elements.get('save'),
      loadButton: elements.get('load')
    });
  });

  it('preserves null results when every requested DOM element is missing', () => {
    const root = {
      getElementById: () => null
    };

    expect(() => createGameUiComposition(root)).not.toThrow();

    const composition = createGameUiComposition(root);
    expect(composition.zoomControls).toEqual({
      zoomInButton: null,
      zoomOutButton: null,
      zoomLevel: null
    });
    expect(composition.battleStatusPanelElements).toEqual({
      panel: null,
      enemyName: null,
      hpLabel: null,
      hpFill: null,
      intentLabel: null
    });
    expect(composition.saveLoadControls).toEqual({
      saveButton: null,
      loadButton: null
    });
  });

  it('preserves a missing save button without losing the load button', () => {
    const { elements, root } = createFixture();
    const composition = createGameUiComposition({
      getElementById: (id) => id === 'save' ? null : root.getElementById(id)
    });

    expect(composition.saveLoadControls).toEqual({
      saveButton: null,
      loadButton: elements.get('load')
    });
  });

  it('preserves a missing load button without losing the save button', () => {
    const { elements, root } = createFixture();
    const composition = createGameUiComposition({
      getElementById: (id) => id === 'load' ? null : root.getElementById(id)
    });

    expect(composition.saveLoadControls).toEqual({
      saveButton: elements.get('save'),
      loadButton: null
    });
  });

  it('forwards opening and dialogue rendering through the existing narrative composition', () => {
    const { elements, root } = createFixture();

    const { narrativeScreens } = createGameUiComposition(root);
    narrativeScreens.renderOpening(0, [
      { speaker: 'ナレーション', text: '時環が開く。' },
      { speaker: 'セリア', text: 'レオン、行こう！' }
    ]);
    expect(elements.get('opening-speaker')?.textContent).toBe('ナレーション');
    expect(elements.get('opening-text')?.textContent).toBe('時環が開く。');
    expect(elements.get('opening-progress')?.textContent).toBe('1 / 2');

    narrativeScreens.renderDialogue({
      lines: [{ speaker: 'レオン', text: 'ここが騎士の世界か。' }],
      index: 0
    });
    expect(elements.get('dialogue')?.hidden).toBe(false);
    expect(elements.get('dialogue-speaker')?.textContent).toBe('レオン');
    expect(elements.get('dialogue-text')?.textContent).toBe('ここが騎士の世界か。');
    expect(elements.get('dialogue-progress')?.textContent).toBe('1 / 1');
  });
});
