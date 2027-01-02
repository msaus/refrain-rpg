import { describe, expect, it } from 'vitest';
import { getEnemyIntentLabel } from './index';

describe('enemy intent presentation labels', () => {
  it('maps the claw intent to its authored Japanese label', () => {
    expect(getEnemyIntentLabel('claw')).toBe('爪撃');
  });

  it('maps the time pulse intent to its authored Japanese label', () => {
    expect(getEnemyIntentLabel('time-pulse')).toBe('時蝕波');
  });

  it('maps the rift rush intent to its authored Japanese label', () => {
    expect(getEnemyIntentLabel('rift-rush')).toBe('裂け目突進');
  });
});