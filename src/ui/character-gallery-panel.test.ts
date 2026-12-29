import { describe, expect, it } from 'vitest';
import { renderCharacterGalleryPanel } from './character-gallery-panel';

type Button = {
  disabled: boolean;
  attributes: Record<string, string>;
  setAttribute(name: string, value: string): void;
};

function button(): Button {
  return {
    disabled: false,
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; }
  };
}

function createElements() {
  return {
    selectedName: { textContent: '' as string | null },
    selectedRole: { textContent: '' as string | null },
    loadStatus: { textContent: '' as string | null },
    staticNote: { hidden: true },
    motionButtons: [
      { motion: 'idle', element: button() },
      { motion: 'walk', element: button() },
      { motion: 'attack', element: button() }
    ],
    characterButtons: [
      { characterId: 'leon', element: button() },
      { characterId: 'seria', element: button() },
      { characterId: 'gear', element: button() }
    ],
    viewButtons: [
      { view: 'front', element: button() },
      { view: 'right', element: button() },
      { view: 'back', element: button() },
      { view: 'left', element: button() }
    ]
  };
}

describe('renderCharacterGalleryPanel', () => {
  it('renders the selected character identity and asset status', () => {
    const elements = createElements();

    renderCharacterGalleryPanel({
      selectedCharacterId: 'seria',
      selectedCharacterName: 'セリア',
      selectedCharacterRole: 'レオンの幼なじみ',
      loadStatus: 'モデル読み込み完了（外観の合否は未判定）',
      showStaticNote: false,
      selectedView: 'front',
      selectedMotion: 'idle',
      availableMotions: ['idle', 'walk']
    }, elements);

    expect(elements.selectedName.textContent).toBe('セリア');
    expect(elements.selectedRole.textContent).toBe('レオンの幼なじみ');
    expect(elements.loadStatus.textContent).toBe('モデル読み込み完了（外観の合否は未判定）');
  });

  it('shows the static note and disables unavailable motions', () => {
    const elements = createElements();

    renderCharacterGalleryPanel({
      selectedCharacterId: 'gear',
      selectedCharacterName: 'ギア',
      selectedCharacterRole: '機械兵',
      loadStatus: 'モデル未読み込み',
      showStaticNote: true,
      selectedView: 'front',
      selectedMotion: 'idle',
      availableMotions: []
    }, elements);

    expect(elements.staticNote.hidden).toBe(false);
    expect(elements.motionButtons.every(({ element }) => element.disabled)).toBe(true);
    expect(elements.motionButtons.every(({ element }) => element.attributes['aria-pressed'] === 'false')).toBe(true);
  });

  it('marks only the selected available motion, character, and view as pressed', () => {
    const elements = createElements();

    renderCharacterGalleryPanel({
      selectedCharacterId: 'seria',
      selectedCharacterName: 'セリア',
      selectedCharacterRole: 'レオンの幼なじみ',
      loadStatus: 'モデル読み込み中…',
      showStaticNote: false,
      selectedView: 'back',
      selectedMotion: 'walk',
      availableMotions: ['idle', 'walk']
    }, elements);

    expect(elements.motionButtons.map(({ element }) => [
      element.disabled,
      element.attributes['aria-pressed']
    ])).toEqual([[false, 'false'], [false, 'true'], [true, 'false']]);
    expect(elements.characterButtons.map(({ element }) => element.attributes['aria-pressed']))
      .toEqual(['false', 'true', 'false']);
    expect(elements.viewButtons.map(({ element }) => element.attributes['aria-pressed']))
      .toEqual(['false', 'false', 'true', 'false']);
  });
});
