export interface BattleStatusPanelPresentation {
  readonly enemyName: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly intentLabel: string;
}

interface BattleStatusPanelTextElement {
  textContent: string | null;
}

interface BattleStatusPanelWidthElement {
  style: { width: string };
}

interface BattleStatusPanelVisibilityElement {
  hidden: boolean;
}

export interface BattleStatusPanelElements {
  readonly panel?: BattleStatusPanelVisibilityElement;
  readonly enemyName: BattleStatusPanelTextElement;
  readonly hpLabel: BattleStatusPanelTextElement;
  readonly hpFill: BattleStatusPanelWidthElement;
  readonly intentLabel: BattleStatusPanelTextElement;
}

/** Renders enemy status data without owning battle state or looking up DOM nodes. */
export function renderBattleStatusPanel(
  presentation: BattleStatusPanelPresentation | null,
  elements: BattleStatusPanelElements
): void {
  if (presentation === null) {
    if (elements.panel) elements.panel.hidden = true;
    return;
  }

  const percentage = presentation.maxHp > 0
    ? (presentation.hp / presentation.maxHp) * 100
    : 0;
  const safePercentage = Number.isFinite(percentage)
    ? Math.min(100, Math.max(0, percentage))
    : 0;

  elements.enemyName.textContent = presentation.enemyName;
  elements.hpLabel.textContent = `${presentation.hp} / ${presentation.maxHp}`;
  elements.hpFill.style.width = `${safePercentage}%`;
  elements.intentLabel.textContent = presentation.intentLabel;

  if (elements.panel) elements.panel.hidden = false;
}
