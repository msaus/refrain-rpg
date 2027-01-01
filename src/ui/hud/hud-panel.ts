export interface HudPanelTextElement {
  textContent: string | null;
}

export interface HudPanelPresentation {
  readonly hp: string;
  readonly mp: string;
  readonly memory: string;
  readonly objective: string;
}

export interface HudPanelElements {
  readonly hp: HudPanelTextElement | null;
  readonly mp: HudPanelTextElement | null;
  readonly memory: HudPanelTextElement | null;
  readonly objective: HudPanelTextElement | null;
}

/** Renders already-computed HUD text without owning game state or DOM lookup. */
export function renderHudPanel(
  presentation: HudPanelPresentation,
  elements: HudPanelElements
): void {
  if (elements.hp) elements.hp.textContent = presentation.hp;
  if (elements.mp) elements.mp.textContent = presentation.mp;
  if (elements.memory) elements.memory.textContent = presentation.memory;
  if (elements.objective) elements.objective.textContent = presentation.objective;
}
