import {
  createNarrativeScreenComposition,
  type NarrativeScreenComposition
} from '../../ui/narrative';
import type { BattleStatusPanelElements } from '../../ui/battle';

export interface GameUiComposition {
  readonly narrativeScreens: NarrativeScreenComposition;
  readonly battleStatusPanelElements: BattleStatusPanelElements;
}

export interface GameUiCompositionRoot {
  getElementById(id: string): HTMLElement | null;
}

/** Resolves the existing UI DOM contract and composes the current presentation APIs. */
export function createGameUiComposition(
  root: GameUiCompositionRoot = document
): GameUiComposition {
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;

  const narrativeScreens = createNarrativeScreenComposition({
    opening: {
      speaker: $('opening-speaker'),
      text: $('opening-text'),
      progress: $('opening-progress'),
      nextButton: $('opening-next')
    },
    dialogue: {
      panel: $('dialogue'),
      speaker: $('dialogue-speaker'),
      text: $('dialogue-text'),
      progress: $('dialogue-progress')
    }
  });

  const battleStatusPanelElements: BattleStatusPanelElements = {
    panel: $('enemy-status'),
    enemyName: $('enemy-name'),
    hpLabel: $('enemy-hp'),
    hpFill: $('enemy-hp-fill'),
    intentLabel: $('enemy-intent')
  };

  return { narrativeScreens, battleStatusPanelElements };
}
