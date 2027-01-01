import {
  createNarrativeScreenComposition,
  type NarrativeScreenComposition
} from '../../ui/narrative';
import type { BattleActionPanelElements, BattleStatusPanelElements } from '../../ui/battle';
import type { CameraZoomControlElements } from '../../ui/camera-zoom-controls';
import type { SaveLoadControlElements } from '../../ui/save-load-controls';
import type { HudPanelElements } from '../../ui/hud';
import type { MessageToastElement } from '../../ui/message-toast';
import type { GameControlsElements } from '../../ui/game-controls';

export interface GameUiComposition {
  readonly narrativeScreens: NarrativeScreenComposition;
  readonly battleStatusPanelElements: BattleStatusPanelElements;
  readonly zoomControls: CameraZoomControlElements & {
    readonly zoomLevel: HTMLElement | null;
  };
  readonly saveLoadControls: SaveLoadControlElements;
  readonly battleActionPanelElements: BattleActionPanelElements;
  readonly hudPanelElements: HudPanelElements;
  readonly interactionLabelElement: HTMLButtonElement;
  readonly messageToastElement: MessageToastElement | null;
  readonly openingElement: HTMLElement;
  readonly hudElement: HTMLElement;
  readonly eraLabelElement: HTMLElement;
  readonly gameControlsElements: GameControlsElements;
}

export interface GameUiCompositionRoot {
  getElementById(id: string): HTMLElement | null;
  querySelectorAll(selector: string): Iterable<Element>;
}

/** Resolves the existing UI DOM contract and composes the current presentation APIs. */
export function createGameUiComposition(
  root: GameUiCompositionRoot = document
): GameUiComposition {
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
  const getRequiredElement = (id: string): HTMLElement => {
    const element = root.getElementById(id);
    if (!element) {
      throw new Error(`createGameUiComposition requires element "#${id}".`);
    }
    return element;
  };

  const getRequiredButton = (id: string): HTMLButtonElement => {
    const element = root.getElementById(id);
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error(`createGameUiComposition requires button element "#${id}".`);
    }
    return element;
  };

  const getOptionalButton = (id: string): HTMLButtonElement | null => {
    const element = root.getElementById(id);
    return element ? element as HTMLButtonElement : null;
  };

  const openingSpeaker = $('opening-speaker');
  const openingText = $('opening-text');
  const openingProgress = $('opening-progress');
  const openingNextButton = getRequiredButton('opening-next');
  const dialoguePanel = $('dialogue');
  const dialogueSpeaker = $('dialogue-speaker');
  const dialogueText = $('dialogue-text');
  const dialogueProgress = $('dialogue-progress');
  const narrativeScreens = createNarrativeScreenComposition({
    opening: {
      speaker: openingSpeaker,
      text: openingText,
      progress: openingProgress,
      nextButton: openingNextButton
    },
    dialogue: {
      panel: dialoguePanel,
      speaker: dialogueSpeaker,
      text: dialogueText,
      progress: dialogueProgress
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

  const battleActionPanelElements: BattleActionPanelElements = {
    leonButton: getRequiredButton('battle-action'),
    seriaButton: getRequiredButton('seria-skill'),
    granButton: getRequiredButton('gran-skill'),
    comboButton: getRequiredButton('combo-skill')
  };

  const hudPanelElements: HudPanelElements = {
    hp: root.getElementById('hp'),
    mp: root.getElementById('mp'),
    memory: root.getElementById('memory'),
    objective: root.getElementById('objective')
  };
  const interactionLabelElement = getRequiredButton('interact');
  const messageToastElement = root.getElementById('message');
  const openingElement = getRequiredElement('opening');
  const hudElement = getRequiredElement('hud');
  const eraLabelElement = getRequiredElement('era');
  const runButton = getRequiredButton('run-toggle');
  const dialogueNextButton = getRequiredButton('dialogue-next');
  const directionButtons = [...root.querySelectorAll('[data-dir]')].map((element) => {
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error('createGameUiComposition requires button elements matching "[data-dir]".');
    }
    return element;
  });
  const gameControlsElements: GameControlsElements = {
    runButton,
    interactButton: interactionLabelElement,
    dialogueNextButton,
    openingNextButton,
    directionButtons
  };

  return {
    narrativeScreens,
    battleStatusPanelElements,
    zoomControls,
    saveLoadControls,
    battleActionPanelElements,
    hudPanelElements,
    interactionLabelElement,
    messageToastElement,
    openingElement,
    hudElement,
    eraLabelElement,
    gameControlsElements
  };
}
