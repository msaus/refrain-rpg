import {
  createNarrativeScreenComposition,
  type NarrativeScreenComposition
} from '../../ui/narrative';
import type { BattleStatusPanelElements } from '../../ui/battle';
import type { CameraZoomControlElements } from '../../ui/camera-zoom-controls';
import type { SaveLoadControlElements } from '../../ui/save-load-controls';

export interface GameUiComposition {
  readonly narrativeScreens: NarrativeScreenComposition;
  readonly battleStatusPanelElements: BattleStatusPanelElements;
  readonly zoomControls: CameraZoomControlElements & {
    readonly zoomLevel: HTMLElement | null;
  };
  readonly saveLoadControls: SaveLoadControlElements;
}

export interface GameUiCompositionRoot {
  getElementById(id: string): HTMLElement | null;
}

/** Resolves the existing UI DOM contract and composes the current presentation APIs. */
export function createGameUiComposition(
  root: GameUiCompositionRoot = document
): GameUiComposition {
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
  const getOptionalButton = (id: string): HTMLButtonElement | null => {
    const element = root.getElementById(id);
    return element ? element as HTMLButtonElement : null;
  };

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

  const zoomControls: GameUiComposition['zoomControls'] = {
    zoomInButton: $('zoom-in'),
    zoomOutButton: $('zoom-out'),
    zoomLevel: $('zoom-level')
  };

  const saveLoadControls: SaveLoadControlElements = {
    saveButton: getOptionalButton('save'),
    loadButton: getOptionalButton('load')
  };

  return { narrativeScreens, battleStatusPanelElements, zoomControls, saveLoadControls };
}
