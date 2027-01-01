import { describe, expect, it } from 'vitest';
import { createGameUiComposition } from './create-game-ui';

function createElement<T extends object>(properties: T): T {
  return properties;
}

describe('createGameUiComposition', () => {
  it('wires existing narrative and battle status elements by their DOM ids', () => {
    const elements = new Map<string, object>([
      ['opening-speaker', createElement({ textContent: '' as string | null })],
      ['opening-text', createElement({ textContent: '' as string | null })],
      ['opening-progress', createElement({ textContent: '' as string | null })],
      ['opening-next', createElement({ textContent: '' as string | null })],
      ['dialogue', createElement({ hidden: true })],
      ['dialogue-speaker', createElement({ textContent: '' as string | null })],
      ['dialogue-text', createElement({ textContent: '' as string | null })],
      ['dialogue-progress', createElement({ textContent: '' as string | null })],
      ['enemy-status', createElement({ hidden: true })],
      ['enemy-name', createElement({ textContent: '' as string | null })],
      ['enemy-hp', createElement({ textContent: '' as string | null })],
      ['enemy-hp-fill', createElement({ style: { width: '' } })],
      ['enemy-intent', createElement({ textContent: '' as string | null })]
    ]);
    const requestedIds: string[] = [];
    const root = {
      getElementById(id: string): HTMLElement | null {
        requestedIds.push(id);
        return (elements.get(id) ?? null) as HTMLElement | null;
      }
    };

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
      'enemy-intent'
    ]);
    expect(composition.battleStatusPanelElements).toEqual({
      panel: elements.get('enemy-status'),
      enemyName: elements.get('enemy-name'),
      hpLabel: elements.get('enemy-hp'),
      hpFill: elements.get('enemy-hp-fill'),
      intentLabel: elements.get('enemy-intent')
    });
  });

  it('forwards opening and dialogue rendering through the existing narrative composition', () => {
    const elements = new Map<string, any>([
      ['opening-speaker', { textContent: '' }],
      ['opening-text', { textContent: '' }],
      ['opening-progress', { textContent: '' }],
      ['opening-next', { textContent: '' }],
      ['dialogue', { hidden: true }],
      ['dialogue-speaker', { textContent: '' }],
      ['dialogue-text', { textContent: '' }],
      ['dialogue-progress', { textContent: '' }],
      ['enemy-status', { hidden: true }],
      ['enemy-name', { textContent: '' }],
      ['enemy-hp', { textContent: '' }],
      ['enemy-hp-fill', { style: { width: '' } }],
      ['enemy-intent', { textContent: '' }]
    ]);
    const root = {
      getElementById(id: string): HTMLElement | null {
        return (elements.get(id) ?? null) as HTMLElement | null;
      }
    };

    const { narrativeScreens } = createGameUiComposition(root);
    narrativeScreens.renderOpening(0, [
      { speaker: 'ナレーション', text: '時環が開く。' },
      { speaker: 'セリア', text: 'レオン、行こう！' }
    ]);
    expect(elements.get('opening-speaker').textContent).toBe('ナレーション');
    expect(elements.get('opening-text').textContent).toBe('時環が開く。');
    expect(elements.get('opening-progress').textContent).toBe('1 / 2');

    narrativeScreens.renderDialogue({
      lines: [{ speaker: 'レオン', text: 'ここが騎士の世界か。' }],
      index: 0
    });
    expect(elements.get('dialogue').hidden).toBe(false);
    expect(elements.get('dialogue-speaker').textContent).toBe('レオン');
    expect(elements.get('dialogue-text').textContent).toBe('ここが騎士の世界か。');
    expect(elements.get('dialogue-progress').textContent).toBe('1 / 1');
  });
});
