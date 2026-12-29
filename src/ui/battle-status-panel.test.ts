import { describe, expect, it } from 'vitest';
import {
  renderBattleStatusPanel,
  type BattleStatusPanelElements
} from './battle-status-panel';

function createElements(): BattleStatusPanelElements {
  return {
    panel: { hidden: true },
    enemyName: { textContent: '' },
    hpLabel: { textContent: '' },
    hpFill: { style: { width: '' } },
    intentLabel: { textContent: '' }
  };
}

describe('renderBattleStatusPanel', () => {
  it('renders a forest enemy presentation', () => {
    const elements = createElements();

    renderBattleStatusPanel({
      enemyName: '時蝕の獣',
      hp: 80,
      maxHp: 80,
      intentLabel: '爪撃'
    }, elements);

    expect(elements.enemyName.textContent).toBe('時蝕の獣');
    expect(elements.hpLabel.textContent).toBe('80 / 80');
    expect(elements.hpFill.style.width).toBe('100%');
    expect(elements.intentLabel.textContent).toBe('爪撃');
    expect(elements.panel?.hidden).toBe(false);
  });

  it('renders a different boss presentation using the same renderer', () => {
    const elements = createElements();

    renderBattleStatusPanel({
      enemyName: '時環の守護獣',
      hp: 75,
      maxHp: 150,
      intentLabel: '時蝕波'
    }, elements);

    expect(elements.enemyName.textContent).toBe('時環の守護獣');
    expect(elements.hpLabel.textContent).toBe('75 / 150');
    expect(elements.hpFill.style.width).toBe('50%');
    expect(elements.intentLabel.textContent).toBe('時蝕波');
  });

  it('clamps HP fill width to the 0–100 percent range', () => {
    const elements = createElements();

    renderBattleStatusPanel({
      enemyName: '敵',
      hp: -20,
      maxHp: 100,
      intentLabel: '待機'
    }, elements);
    expect(elements.hpFill.style.width).toBe('0%');

    renderBattleStatusPanel({
      enemyName: '敵',
      hp: 140,
      maxHp: 100,
      intentLabel: '待機'
    }, elements);
    expect(elements.hpFill.style.width).toBe('100%');
  });

  it('uses zero percent when max HP is not positive', () => {
    const elements = createElements();

    renderBattleStatusPanel({
      enemyName: '敵',
      hp: 20,
      maxHp: 0,
      intentLabel: '待機'
    }, elements);
    expect(elements.hpFill.style.width).toBe('0%');

    renderBattleStatusPanel({
      enemyName: '敵',
      hp: 20,
      maxHp: -10,
      intentLabel: '待機'
    }, elements);
    expect(elements.hpFill.style.width).toBe('0%');
  });

  it('uses zero percent for non-finite HP values', () => {
    const elements = createElements();

    renderBattleStatusPanel({
      enemyName: '敵',
      hp: Number.NaN,
      maxHp: 100,
      intentLabel: '待機'
    }, elements);

    expect(elements.hpFill.style.width).toBe('0%');
  });

  it('hides a nullable panel without clearing the previous presentation', () => {
    const elements = createElements();
    renderBattleStatusPanel({
      enemyName: '時蝕の獣',
      hp: 24,
      maxHp: 80,
      intentLabel: '裂け目突進'
    }, elements);

    renderBattleStatusPanel(null, elements);

    expect(elements.panel?.hidden).toBe(true);
    expect(elements.enemyName.textContent).toBe('時蝕の獣');
    expect(elements.hpLabel.textContent).toBe('24 / 80');
    expect(elements.hpFill.style.width).toBe('30%');
    expect(elements.intentLabel.textContent).toBe('裂け目突進');
  });
});
