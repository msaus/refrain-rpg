import { describe, expect, it } from 'vitest';
import { renderHudPanel, type HudPanelElements } from './hud-panel';

describe('renderHudPanel', () => {
  it('renders HP, MP, memory, and objective into their matching elements', () => {
    const elements: HudPanelElements = {
      hp: { textContent: null },
      mp: { textContent: null },
      memory: { textContent: null },
      objective: { textContent: null }
    };

    renderHudPanel({
      hp: '120',
      mp: '45',
      memory: '3',
      objective: '森の青白い結晶に近づいて「調べる」'
    }, elements);

    expect(elements.hp?.textContent).toBe('120');
    expect(elements.mp?.textContent).toBe('45');
    expect(elements.memory?.textContent).toBe('3');
    expect(elements.objective?.textContent).toBe('森の青白い結晶に近づいて「調べる」');
  });

  it('does nothing when all HUD elements are missing', () => {
    const elements: HudPanelElements = {
      hp: null,
      mp: null,
      memory: null,
      objective: null
    };

    expect(() => renderHudPanel({
      hp: '120',
      mp: '45',
      memory: '3',
      objective: '目的地'
    }, elements)).not.toThrow();
  });

  it('updates present fields when HP is missing', () => {
    const elements: HudPanelElements = {
      hp: null,
      mp: { textContent: null },
      memory: { textContent: null },
      objective: { textContent: null }
    };
    renderHudPanel({ hp: '120', mp: '45', memory: '3', objective: '目的地' }, elements);
    expect(elements.mp?.textContent).toBe('45');
    expect(elements.memory?.textContent).toBe('3');
    expect(elements.objective?.textContent).toBe('目的地');
  });

  it('updates present fields when MP is missing', () => {
    const elements: HudPanelElements = {
      hp: { textContent: null },
      mp: null,
      memory: { textContent: null },
      objective: { textContent: null }
    };
    renderHudPanel({ hp: '120', mp: '45', memory: '3', objective: '目的地' }, elements);
    expect(elements.hp?.textContent).toBe('120');
    expect(elements.memory?.textContent).toBe('3');
    expect(elements.objective?.textContent).toBe('目的地');
  });

  it('updates present fields when memory is missing', () => {
    const elements: HudPanelElements = {
      hp: { textContent: null },
      mp: { textContent: null },
      memory: null,
      objective: { textContent: null }
    };
    renderHudPanel({ hp: '120', mp: '45', memory: '3', objective: '目的地' }, elements);
    expect(elements.hp?.textContent).toBe('120');
    expect(elements.mp?.textContent).toBe('45');
    expect(elements.objective?.textContent).toBe('目的地');
  });

  it('updates present fields when objective is missing', () => {
    const elements: HudPanelElements = {
      hp: { textContent: null },
      mp: { textContent: null },
      memory: { textContent: null },
      objective: null
    };
    renderHudPanel({ hp: '120', mp: '45', memory: '3', objective: '目的地' }, elements);
    expect(elements.hp?.textContent).toBe('120');
    expect(elements.mp?.textContent).toBe('45');
    expect(elements.memory?.textContent).toBe('3');
  });

});
