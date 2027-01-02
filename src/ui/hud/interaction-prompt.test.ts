import { describe, expect, it } from 'vitest';
import { resolveInteractionPrompt } from './interaction-prompt';

const noNearby = {
  elder: false,
  rize: false,
  king: false,
  gran: false
};

function prompt(
  nearby: Partial<typeof noNearby> = {},
  residentName: string | null = null
): string {
  return resolveInteractionPrompt({
    nearby: { ...noNearby, ...nearby },
    residentName
  });
}

describe('HUD interaction prompt presentation', () => {
  it('prioritizes the elder over every other target and a nearby resident', () => {
    expect(prompt({
      elder: true,
      rize: true,
      king: true,
      gran: true
    }, '商人')).toBe('村長と話す');
  });

  it('prioritizes Rize over the king, Gran and resident fallback', () => {
    expect(prompt({ rize: true, king: true, gran: true }, '商人')).toBe('リゼと話す');
  });

  it('prioritizes the king over Gran and resident fallback', () => {
    expect(prompt({ king: true, gran: true }, '商人')).toBe('王に謁見する');
  });

  it('prioritizes Gran over resident fallback', () => {
    expect(prompt({ gran: true }, '商人')).toBe('グランと話す');
  });

  it('uses the nearest resident name when no named story target is nearby', () => {
    expect(prompt({}, '薬師')).toBe('薬師と話す');
  });

  it('preserves an empty resident name as a resident prompt', () => {
    expect(prompt({}, '')).toBe('と話す');
  });

  it('uses the generic prompt when neither named target nor resident is nearby', () => {
    expect(prompt()).toBe('調べる');
  });
});
