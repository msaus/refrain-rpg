import { describe, expect, it } from 'vitest';
import {
  resolveChapterWorldAvailability,
  type ChapterWorldAvailability
} from './index';

const unavailable: ChapterWorldAvailability = {
  forestInvestigationUnlocked: false,
  ruinInvestigationUnlocked: false,
  rizeAvailable: false,
  royalAreaAvailable: false,
  granAvailable: false
};

describe('Game Story chapter world availability', () => {
  it.each([
    [-1, unavailable],
    [0, unavailable],
    [1, { ...unavailable, forestInvestigationUnlocked: true }],
    [2, { ...unavailable, ruinInvestigationUnlocked: true }],
    [3, {
      ...unavailable,
      forestInvestigationUnlocked: false,
      ruinInvestigationUnlocked: false,
      rizeAvailable: true
    }],
    [4, { ...unavailable, rizeAvailable: true, royalAreaAvailable: true }],
    [5, {
      forestInvestigationUnlocked: false,
      ruinInvestigationUnlocked: false,
      rizeAvailable: true,
      royalAreaAvailable: true,
      granAvailable: true
    }],
    [8, {
      forestInvestigationUnlocked: false,
      ruinInvestigationUnlocked: false,
      rizeAvailable: true,
      royalAreaAvailable: true,
      granAvailable: true
    }]
  ])('preserves chapter unlocks at stage %i', (chapterStage, expected) => {
    expect(resolveChapterWorldAvailability(chapterStage)).toEqual(expected);
  });

  it('preserves strict equality gates and greater-than availability for fractional stages', () => {
    expect(resolveChapterWorldAvailability(1.5)).toEqual(unavailable);
    expect(resolveChapterWorldAvailability(2.5)).toEqual(unavailable);
    expect(resolveChapterWorldAvailability(3.5)).toEqual({
      ...unavailable,
      rizeAvailable: true
    });
    expect(resolveChapterWorldAvailability(4.5)).toEqual({
      ...unavailable,
      rizeAvailable: true,
      royalAreaAvailable: true
    });
    expect(resolveChapterWorldAvailability(5.5)).toEqual({
      forestInvestigationUnlocked: false,
      ruinInvestigationUnlocked: false,
      rizeAvailable: true,
      royalAreaAvailable: true,
      granAvailable: true
    });
  });
});
