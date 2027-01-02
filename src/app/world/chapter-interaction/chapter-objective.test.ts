import { describe, expect, it } from 'vitest';
import { getChapterObjective } from './index';

describe('chapter HUD objective text', () => {
  it('preserves the authored objective text and stage order', () => {
    expect(Array.from({ length: 9 }, (_, stage) => getChapterObjective(stage))).toEqual([
      '村長に近づいて「話す」',
      '森の青白い結晶に近づいて「調べる」',
      '遺跡の紫色の結晶に近づいて「調べる」',
      '南の道にいるリゼに近づいて「話す」',
      '東の王城前にいる王に近づいて「謁見する」',
      '王都の鍛冶場にいるグランに近づいて「話す」',
      '時環の前で3人の力を試そう',
      '時環を調べて次の時代へ',
      '第1章クリア'
    ]);
  });

  it('returns undefined for invalid stage indexes without inventing fallback text', () => {
    expect(getChapterObjective(-1)).toBeUndefined();
    expect(getChapterObjective(9)).toBeUndefined();
    expect(getChapterObjective(1.5)).toBeUndefined();
  });
});
