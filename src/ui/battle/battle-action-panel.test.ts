import { describe, expect, it, vi } from 'vitest';
import { BattleActionPanel, type BattleActionPanelActions } from './battle-action-panel';

const buttonIds = ['battle-action', 'seria-skill', 'gran-skill', 'combo-skill'] as const;

class TestButton extends EventTarget {
  hidden = false;
}

function createPanelFixture() {
  const buttons = new Map<string, TestButton>(
    buttonIds.map((id) => [id, new TestButton()])
  );
  const elements = {
    leonButton: buttons.get('battle-action')! as unknown as HTMLButtonElement,
    seriaButton: buttons.get('seria-skill')! as unknown as HTMLButtonElement,
    granButton: buttons.get('gran-skill')! as unknown as HTMLButtonElement,
    comboButton: buttons.get('combo-skill')! as unknown as HTMLButtonElement
  };
  const actions: BattleActionPanelActions = {
    leon: vi.fn(),
    seria: vi.fn(),
    gran: vi.fn(),
    combo: vi.fn()
  };

  return {
    buttons,
    elements,
    actions,
    click(id: typeof buttonIds[number]) {
      buttons.get(id)!.dispatchEvent(new Event('click'));
    }
  };
}

describe('BattleActionPanel', () => {
  it('routes each injected button click only to its matching action', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.elements);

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

  it('updates each injected button visibility independently across transitions', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.elements);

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

  it('removes click listeners on dispose and allows dispose to be called twice', () => {
    const fixture = createPanelFixture();
    const panel = new BattleActionPanel(fixture.actions, fixture.elements);

    panel.dispose();
    panel.dispose();
    buttonIds.forEach((id) => fixture.click(id));

    expect(fixture.actions.leon).not.toHaveBeenCalled();
    expect(fixture.actions.seria).not.toHaveBeenCalled();
    expect(fixture.actions.gran).not.toHaveBeenCalled();
    expect(fixture.actions.combo).not.toHaveBeenCalled();
  });
});
