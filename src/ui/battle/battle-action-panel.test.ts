import { afterEach, describe, expect, it, vi } from 'vitest';
import { BattleActionPanel, type BattleActionPanelActions } from './battle-action-panel';

const buttonIds = ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill'] as const;

class TestButton extends EventTarget {
  hidden = false;
}

function createPanelFixture() {
  const buttons = new Map<string, TestButton>(
    buttonIds.map((id) => [id, new TestButton()])
  );
  const root = {
    getElementById: (id: string) => buttons.get(id) as unknown as HTMLElement | null ?? null
  } as Pick<Document, 'getElementById'>;
  const actions: BattleActionPanelActions = {
    leon: vi.fn(),
    seria: vi.fn(),
    gran: vi.fn(),
    combo: vi.fn()
  };

  vi.stubGlobal('HTMLButtonElement', TestButton);

  return {
    buttons,
    actions,
    root,
    click(id: typeof buttonIds[number]) {
      buttons.get(id)!.dispatchEvent(new Event('click'));
    }
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('BattleActionPanel', () => {
  it('routes each button click only to its matching action', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.root);

    fixture.click('battle-action');
    fixture.click('seria-skill');
    fixture.click('gran-skill');
    fixture.click('combo-skill');

    expect(fixture.actions.leon).toHaveBeenCalledOnce();
    expect(fixture.actions.seria).toHaveBeenCalledOnce();
    expect(fixture.actions.gran).toHaveBeenCalledOnce();
    expect(fixture.actions.combo).toHaveBeenCalledOnce();

    panel.dispose();
  });

  it('updates each button visibility independently across transitions', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.root);

    panel.setVisibility({ leon: false, seria: true, gran: false, combo: true });
    expect(fixture.buttons.get('battle-action')!.hidden).toBe(false);
    expect(fixture.buttons.get('seria-skill')!.hidden).toBe(true);
    expect(fixture.buttons.get('gran-skill')!.hidden).toBe(false);
    expect(fixture.buttons.get('combo-skill')!.hidden).toBe(true);

    panel.setVisibility({ leon: true, seria: false, gran: true, combo: false });
    expect(fixture.buttons.get('battle-action')!.hidden).toBe(true);
    expect(fixture.buttons.get('seria-skill')!.hidden).toBe(false);
    expect(fixture.buttons.get('gran-skill')!.hidden).toBe(true);
    expect(fixture.buttons.get('combo-skill')!.hidden).toBe(false);

    panel.dispose();
  });

  it('throws an error naming a missing required button', () => {
    const fixture = createPanelFixture();
    fixture.buttons.delete('gran-skill');

    expect(() => new BattleActionPanel(fixture.actions, fixture.root))
      .toThrow('gran-skill');
  });

  it('throws an error naming a required element that is not a button', () => {
    const fixture = createPanelFixture();
    const nonButton = new EventTarget();
    fixture.buttons.set('seria-skill', nonButton as TestButton);

    expect(() => new BattleActionPanel(fixture.actions, fixture.root))
      .toThrow('seria-skill');
  });

  it('removes click listeners on dispose and allows dispose to be called twice', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.root);

    panel.dispose();
    panel.dispose();
    buttonIds.forEach((id) => fixture.click(id));

    expect(fixture.actions.leon).not.toHaveBeenCalled();
    expect(fixture.actions.seria).not.toHaveBeenCalled();
    expect(fixture.actions.gran).not.toHaveBeenCalled();
    expect(fixture.actions.combo).not.toHaveBeenCalled();
  });
});
