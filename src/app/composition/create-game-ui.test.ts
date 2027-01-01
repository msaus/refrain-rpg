import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameUiComposition } from './create-game-ui';

class TestButton extends EventTarget {
  readonly tagName = 'BUTTON';
}

beforeEach(() => {
  vi.stubGlobal('HTMLButtonElement', TestButton);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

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
    'load',
    'battle-action',
    'seria-skill',
    'gran-skill',
    'combo-skill',
    'hp',
    'mp',
    'memory',
    'objective',
    'interact',
    'message',
    'opening',
    'hud',
    'era'
  ] as const;
  const elements = new Map<string, HTMLElement>(
    ids.map((id) => [
      id,
      ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill'].includes(id)
        ? new TestButton() as unknown as HTMLElement
        : {
            textContent: '',
            hidden: id === 'dialogue' || id === 'enemy-status',
            style: { width: '' },
            tagName: 'DIV'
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
      'load',
      'battle-action',
      'seria-skill',
      'gran-skill',
      'combo-skill',
      'hp',
      'mp',
      'memory',
      'objective',
      'interact',
      'message',
      'opening',
      'hud',
      'era'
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
    expect(composition.battleActionPanelElements).toEqual({
      leonButton: elements.get('battle-action'),
      seriaButton: elements.get('seria-skill'),
      granButton: elements.get('gran-skill'),
      comboButton: elements.get('combo-skill')
    });
    expect(composition.hudPanelElements).toEqual({
      hp: elements.get('hp'),
      mp: elements.get('mp'),
      memory: elements.get('memory'),
      objective: elements.get('objective')
    });
    expect(composition.interactionLabelElement).toBe(elements.get('interact'));
    expect(composition.messageToastElement).toBe(elements.get('message'));
    expect(composition.openingElement).toBe(elements.get('opening'));
    expect(composition.hudElement).toBe(elements.get('hud'));
    expect(composition.eraLabelElement).toBe(elements.get('era'));
  });

  it('preserves null results when optional DOM elements are missing', () => {
    const requiredElements = new Map<string, HTMLElement>(
      ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill'].map((id) => [
        id,
        new TestButton() as unknown as HTMLElement
      ])
    );
    for (const id of ['opening', 'hud', 'era']) {
      requiredElements.set(id, { tagName: 'DIV' } as unknown as HTMLElement);
    }
    const root = {
      getElementById: (id: string) => requiredElements.get(id) ?? null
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
    expect(composition.hudPanelElements).toEqual({
      hp: null,
      mp: null,
      memory: null,
      objective: null
    });
    expect(composition.interactionLabelElement).toBeNull();
    expect(composition.messageToastElement).toBeNull();
    expect(composition.openingElement).toBe(requiredElements.get('opening'));
    expect(composition.hudElement).toBe(requiredElements.get('hud'));
    expect(composition.eraLabelElement).toBe(requiredElements.get('era'));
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

  it('requires every core composition element and reports the missing selector', () => {
    const requiredIds = ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill', 'opening', 'hud', 'era'] as const;
    for (const missingId of requiredIds) {
      const { root } = createFixture();
      expect(() => createGameUiComposition({
        getElementById: (id) => id === missingId ? null : root.getElementById(id)
      })).toThrow(`#${missingId}`);
    }
  });

  it('rejects a battle action element that is not a button', () => {
    const { elements, root } = createFixture();
    elements.set('gran-skill', { tagName: 'DIV' } as unknown as HTMLElement);
    expect(() => createGameUiComposition(root)).toThrow('#gran-skill');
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
