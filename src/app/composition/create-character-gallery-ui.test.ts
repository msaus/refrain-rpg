import { describe, expect, it } from 'vitest';
import { createCharacterGalleryUiComposition } from './index';
import type { CharacterGalleryUiCompositionRoot } from './index';
import type { CharacterGalleryPanelElements } from '../../ui/character-gallery';

type FakeButton = {
  dataset: Record<string, string | undefined>;
  disabled: boolean;
  setAttribute(name: string, value: string): void;
};

function createButton(dataKey: string, value: string): FakeButton {
  return {
    dataset: { [dataKey]: value },
    disabled: false,
    setAttribute() {}
  };
}

function createRoot(options: {
  missingSelector?: string;
  motionButtons?: FakeButton[];
  characterButtons?: FakeButton[];
  viewButtons?: FakeButton[];
  openButton?: FakeButton;
  closeButton?: FakeButton;
} = {}) {
  const queried: string[] = [];
  const elements = new Map<string, object>([
    ['#character-gallery-selected-name', { textContent: '', hidden: false }],
    ['#character-gallery-selected-role', { textContent: '', hidden: false }],
    ['#character-gallery-load-status', { textContent: '', hidden: false }],
    ['#character-gallery-static-note', { textContent: '', hidden: true }]
  ]);
  const openButton = options.openButton ?? createButton('id', 'character-gallery-toggle');
  const closeButton = options.closeButton ?? createButton('id', 'character-gallery-close');
  elements.set('#character-gallery-toggle', openButton);
  elements.set('#character-gallery-close', closeButton);
  const groups = new Map<string, FakeButton[]>([
    ['[data-gallery-motion]', options.motionButtons ?? [
      createButton('galleryMotion', 'idle'),
      createButton('galleryMotion', 'walk')
    ]],
    ['[data-gallery-character]', options.characterButtons ?? [
      createButton('galleryCharacter', 'leon'),
      createButton('galleryCharacter', 'seria')
    ]],
    ['[data-gallery-view]', options.viewButtons ?? [
      createButton('galleryView', 'front'),
      createButton('galleryView', 'back')
    ]]
  ]);

  return {
    queried,
    openButton,
    closeButton,
    root: {
      querySelector<T extends Element>(selector: string): T | null {
        queried.push(selector);
        if (selector === options.missingSelector) return null;
        return (elements.get(selector) as T | undefined) ?? null;
      },
      querySelectorAll<T extends Element>(selector: string): NodeListOf<T> {
        queried.push(selector);
        return (groups.get(selector) ?? []) as unknown as NodeListOf<T>;
      }
    }
  };
}

describe('createCharacterGalleryUiComposition', () => {
  it('resolves the existing gallery elements and maps button data in document order', () => {
    const { root, queried } = createRoot();
    const compositionRoot: CharacterGalleryUiCompositionRoot = root;

    const elements: CharacterGalleryPanelElements & {
      readonly openButton: HTMLButtonElement;
      readonly closeButton: HTMLButtonElement;
    } = createCharacterGalleryUiComposition(compositionRoot);

    expect(queried).toEqual([
      '#character-gallery-selected-name',
      '#character-gallery-selected-role',
      '#character-gallery-load-status',
      '#character-gallery-static-note',
      '#character-gallery-toggle',
      '#character-gallery-close',
      '[data-gallery-motion]',
      '[data-gallery-character]',
      '[data-gallery-view]'
    ]);
    expect(elements.motionButtons.map(({ motion }) => motion)).toEqual(['idle', 'walk']);
    expect(elements.characterButtons.map(({ characterId }) => characterId)).toEqual(['leon', 'seria']);
    expect(elements.viewButtons.map(({ view }) => view)).toEqual(['front', 'back']);
  });

  it('resolves the gallery open and close controls from the composition root', () => {
    const { root, queried, openButton, closeButton } = createRoot();
    const elements = createCharacterGalleryUiComposition(root);
    expect(queried.filter((selector) => selector === '#character-gallery-toggle')).toHaveLength(1);
    expect(queried.filter((selector) => selector === '#character-gallery-close')).toHaveLength(1);
    expect(elements.openButton).toBe(openButton);
    expect(elements.closeButton).toBe(closeButton);
  });

  it.each(['#character-gallery-toggle', '#character-gallery-close'])('throws a descriptive error when required control %s is missing', (selector) => {
    const { root } = createRoot({ missingSelector: selector });
    expect(() => createCharacterGalleryUiComposition(root))
      .toThrow(`Missing required character gallery element: ${selector}`);
  });

  it('throws a descriptive error when a required scalar element is missing', () => {
    const { root } = createRoot({ missingSelector: '#character-gallery-load-status' });

    expect(() => createCharacterGalleryUiComposition(root))
      .toThrow('Missing required character gallery element: #character-gallery-load-status');
  });

  it('keeps empty button groups as empty arrays', () => {
    const { root } = createRoot({ motionButtons: [], characterButtons: [], viewButtons: [] });

    const elements = createCharacterGalleryUiComposition(root);

    expect(elements.motionButtons).toEqual([]);
    expect(elements.characterButtons).toEqual([]);
    expect(elements.viewButtons).toEqual([]);
  });

  it.each([
    ['motionButtons', 'data-gallery-motion'],
    ['characterButtons', 'data-gallery-character'],
    ['viewButtons', 'data-gallery-view']
  ] as const)('throws a descriptive error when %s has no matching data attribute', (group, attributeName) => {
    const { root } = createRoot({
      [group]: [createButton('other', 'value')]
    });

    expect(() => createCharacterGalleryUiComposition(root))
      .toThrow(`Missing ${attributeName} value on character gallery button at index 0`);
  });

  it.each(['', '   '])('rejects a %j data attribute value', (value) => {
    const { root } = createRoot({
      motionButtons: [createButton('galleryMotion', value)]
    });

    expect(() => createCharacterGalleryUiComposition(root))
      .toThrow('Missing data-gallery-motion value on character gallery button at index 0');
  });
});
