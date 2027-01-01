import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameUiComposition } from './index';
import type { GameUiComposition, GameUiCompositionRoot } from './index';

class TestButton extends EventTarget {
  readonly tagName = 'BUTTON';
  readonly dataset: { dir?: string };

  constructor(direction?: string) {
    super();
    this.dataset = direction ? { dir: direction } : {};
  }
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
    'era',
    'run-toggle',
    'dialogue-next'
  ] as const;
  const elements = new Map<string, HTMLElement>(
    ids.map((id) => [
      id,
      ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill', 'opening-next', 'dialogue-next', 'run-toggle', 'interact'].includes(id)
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
  const requestedSelectors: string[] = [];
  const directionButtons = [new TestButton('up'), new TestButton('down')];
  const root = {
    getElementById(id: string): HTMLElement | null {
      requestedIds.push(id);
      return elements.get(id) ?? null;
    },
    querySelectorAll(selector: string): HTMLButtonElement[] {
      requestedSelectors.push(selector);
      return directionButtons as unknown as HTMLButtonElement[];
    }
  };

  return { elements, requestedIds, requestedSelectors, directionButtons, root };
}

describe('createGameUiComposition', () => {
  it('wires existing narrative and battle status elements by their DOM ids', () => {
    const { elements, requestedIds, requestedSelectors, directionButtons, root } = createFixture();
    const compositionRoot: GameUiCompositionRoot = root;

    const composition: GameUiComposition = createGameUiComposition(compositionRoot);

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
      'era',
      'run-toggle',
      'dialogue-next'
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
    const requiredInteractionButton: HTMLButtonElement = composition.interactionLabelElement;
    expect(requiredInteractionButton).toBe(elements.get('interact'));
    expect(composition.messageToastElement).toBe(elements.get('message'));
    const gameControlsElements = composition.gameControlsElements;
    expect(gameControlsElements).toEqual({
      runButton: elements.get('run-toggle'),
      interactButton: elements.get('interact'),
      dialogueNextButton: elements.get('dialogue-next'),
      openingNextButton: elements.get('opening-next'),
      directionButtons
    });
    expect(requestedIds.filter((id) => ['run-toggle', 'interact', 'dialogue-next', 'opening-next'].includes(id))).toHaveLength(4);
    expect(requestedSelectors).toEqual(['[data-dir]']);
  });

  it('preserves null results for optional DOM elements', () => {
    const requiredButtons = new Map<string, HTMLElement>(
      ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill', 'opening', 'hud', 'era', 'run-toggle', 'interact', 'dialogue-next', 'opening-next'].map((id) => [
        id,
        new TestButton() as unknown as HTMLElement
      ])
    );
    const root = {
      getElementById: (id: string) => requiredButtons.get(id) ?? null,
      querySelectorAll: () => [] as HTMLButtonElement[]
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
    expect(composition.interactionLabelElement).toBe(requiredButtons.get('interact'));
    expect(composition.messageToastElement).toBeNull();
  });

  it('preserves a missing save button without losing the load button', () => {
    const { elements, root } = createFixture();
    const composition = createGameUiComposition({
      getElementById: (id: string) => id === 'save' ? null : root.getElementById(id),
      querySelectorAll: (selector: string) => root.querySelectorAll(selector)
    });

    expect(composition.saveLoadControls).toEqual({
      saveButton: null,
      loadButton: elements.get('load')
    });
  });

  it('preserves a missing load button without losing the save button', () => {
    const { elements, root } = createFixture();
    const composition = createGameUiComposition({
      getElementById: (id: string) => id === 'load' ? null : root.getElementById(id),
      querySelectorAll: (selector: string) => root.querySelectorAll(selector)
    });

    expect(composition.saveLoadControls).toEqual({
      saveButton: elements.get('save'),
      loadButton: null
    });
  });

  it('requires every core composition element and battle action button and reports the missing selector', () => {
    const requiredIds = ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill', 'opening', 'hud', 'era'] as const;
    for (const missingId of requiredIds) {
      const { root } = createFixture();
      expect(() => createGameUiComposition({
        getElementById: (id: string) => id === missingId ? null : root.getElementById(id),
        querySelectorAll: (selector: string) => root.querySelectorAll(selector)
      })).toThrow(`#${missingId}`);
    }
  });

  it('rejects a battle action element that is not a button', () => {
    const { elements, root } = createFixture();
    elements.set('gran-skill', { tagName: 'DIV' } as unknown as HTMLElement);
    expect(() => createGameUiComposition(root)).toThrow('#gran-skill');
  });


  it('requires each game-control button and reports the missing selector', () => {
    const requiredIds = ['run-toggle', 'interact', 'dialogue-next', 'opening-next'] as const;
    for (const missingId of requiredIds) {
      const { root } = createFixture();
      const rootWithSelectors = {
        getElementById: (id: string) => id === missingId ? null : root.getElementById(id),
        querySelectorAll: (selector: string) => root.querySelectorAll(selector)
      };
      expect(() => createGameUiComposition(rootWithSelectors)).toThrow(`#${missingId}`);
    }
  });

  it('rejects a non-button game control element', () => {
    const { elements, root } = createFixture();
    elements.set('run-toggle', { tagName: 'DIV' } as unknown as HTMLElement);

    expect(() => createGameUiComposition(root)).toThrow('#run-toggle');
  });

  it('rejects non-button elements matched by the direction selector', () => {
    const { root } = createFixture();
    const nonButton = { dataset: { dir: 'up' } } as unknown as Element;

    expect(() => createGameUiComposition({
      getElementById: (id: string) => root.getElementById(id),
      querySelectorAll: () => [nonButton]
    })).toThrow('[data-dir]');
  });

  it('returns an empty direction-button collection when no direction controls exist', () => {
    const { elements, root } = createFixture();
    const rootWithoutDirectionButtons = {
      getElementById: (id: string) => root.getElementById(id),
      querySelectorAll: () => []
    };
    const composition = createGameUiComposition(rootWithoutDirectionButtons);

    const gameControlsElements = composition.gameControlsElements;
    expect(gameControlsElements?.directionButtons).toEqual([]);
    expect(gameControlsElements?.runButton).toBe(elements.get('run-toggle'));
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
