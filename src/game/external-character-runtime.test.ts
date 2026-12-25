import { describe, expect, it } from 'vitest';
import { classifyCharacterMotion, selectLocomotionMotion } from './external-character-runtime';

describe('character animation clip mapping', () => {
  it.each([
    ['Idle', 'idle'],
    ['Animation_Casual_Walk_withSkin', 'walk'],
    ['Animation_Run_withSkin', 'run'],
    ['Animation_Attack_withSkin', 'attack'],
    ['Animation_BeHit_FlyUp_withSkin', 'hurt'],
    ['Animation_Victory_Cheer_withSkin', 'victory']
  ] as const)('maps %s to %s', (clip, motion) => {
    expect(classifyCharacterMotion(clip)).toBe(motion);
  });

  it('ignores clips that are not a supported character motion', () => {
    expect(classifyCharacterMotion('LookAround')).toBeNull();
  });
});

describe('walk and run state selection', () => {
  it('selects walk at the normal movement speed', () => {
    expect(selectLocomotionMotion(5.2, true, true)).toBe('walk');
  });

  it('selects run at the sprint movement speed when a run clip exists', () => {
    expect(selectLocomotionMotion(8, true, true)).toBe('run');
  });

  it('falls back to walk when a run clip is unavailable', () => {
    expect(selectLocomotionMotion(8, true, false)).toBe('walk');
  });

  it('returns to idle when movement stops', () => {
    expect(selectLocomotionMotion(0, true, true)).toBe('idle');
  });

  it('treats invalid speed values as idle', () => {
    expect(selectLocomotionMotion(Number.NaN, true, true)).toBe('idle');
  });
});
