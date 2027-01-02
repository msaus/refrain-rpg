import { describe, expect, it } from 'vitest';
import {
  CHAPTER_PROXIMITY_THRESHOLDS,
  isWithinChapterProximity,
  resolveChapterProximity,
  type ChapterProximityDistances,
  type ChapterProximityTarget
} from './index';

const allDistancesInside: ChapterProximityDistances = {
  elder: 0,
  forest: 0,
  ruins: 0,
  rize: 0,
  king: 0,
  gran: 0,
  portal: 0
};

const noNearby = {
  elder: false,
  forest: false,
  ruins: false,
  rize: false,
  king: false,
  gran: false,
  portal: false
};

describe('Game Story chapter proximity', () => {
  const thresholds = Object.entries(CHAPTER_PROXIMITY_THRESHOLDS) as Array<
    [ChapterProximityTarget, number]
  >;

  for (const [target, threshold] of thresholds) {
    it(`uses a strict distance boundary for ${target}`, () => {
      expect(isWithinChapterProximity(target, threshold - 0.001)).toBe(true);
      expect(isWithinChapterProximity(target, threshold)).toBe(false);
      expect(isWithinChapterProximity(target, threshold + 0.001)).toBe(false);
    });
  }

  it.each([
    [0, { ...noNearby, elder: true }],
    [1, { ...noNearby, forest: true }],
    [2, { ...noNearby, ruins: true }],
    [3, { ...noNearby, rize: true }],
    [4, { ...noNearby, king: true }],
    [5, { ...noNearby, gran: true }],
    [6, { ...noNearby, portal: true }],
    [7, { ...noNearby, portal: true }],
    [8, noNearby],
    [99, noNearby]
  ])('activates only the chapter target for stage %i', (chapterStage, expected) => {
    expect(resolveChapterProximity({
      chapterStage,
      distances: allDistancesInside
    })).toEqual(expected);
  });

  it('keeps the Elder HUD distance check independent from the stage-zero event gate', () => {
    expect(isWithinChapterProximity('elder', 3.7)).toBe(true);
    expect(resolveChapterProximity({
      chapterStage: 1,
      distances: allDistancesInside
    }).elder).toBe(false);
  });

  it('returns no active target when every target is exactly at its threshold', () => {
    const distances = Object.fromEntries(thresholds.map(([target, threshold]) => [
      target,
      threshold
    ])) as ChapterProximityDistances;

    expect(resolveChapterProximity({ chapterStage: 0, distances })).toEqual(noNearby);
    expect(resolveChapterProximity({ chapterStage: 6, distances })).toEqual(noNearby);
  });
});
