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
  readonly hp: HudPanelTextElement;
  readonly mp: HudPanelTextElement;
  readonly memory: HudPanelTextElement;
  readonly objective: HudPanelTextElement;
}

/** Renders already-computed HUD text without owning game state or DOM lookup. */
export function renderHudPanel(
  presentation: HudPanelPresentation,
  elements: HudPanelElements
): void {
  elements.hp.textContent = presentation.hp;
  elements.mp.textContent = presentation.mp;
  elements.memory.textContent = presentation.memory;
  elements.objective.textContent = presentation.objective;
}
