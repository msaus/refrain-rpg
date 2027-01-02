import type { ChapterInteractionNearby } from './chapter-progression';

export const CHAPTER_PROXIMITY_THRESHOLDS = {
  elder: 3.8,
  forest: 3.8,
  ruins: 3.8,
  rize: 4.2,
  king: 4.5,
  gran: 4.5,
  portal: 5
} as const;

export type ChapterProximityTarget = keyof typeof CHAPTER_PROXIMITY_THRESHOLDS;
export type ChapterProximityDistances = Readonly<Record<ChapterProximityTarget, number>>;

export interface ChapterProximityInput {
  readonly chapterStage: number;
  readonly distances: ChapterProximityDistances;
}

/** Returns whether a target is strictly inside its authored chapter interaction radius. */
export function isWithinChapterProximity(
  target: ChapterProximityTarget,
  distance: number
): boolean {
  return distance < CHAPTER_PROXIMITY_THRESHOLDS[target];
}

/** Resolves the stage-specific story targets that may be interacted with. */
export function resolveChapterProximity(
  input: ChapterProximityInput
): ChapterInteractionNearby {
  const { chapterStage, distances } = input;

  return {
    elder: chapterStage === 0 && isWithinChapterProximity('elder', distances.elder),
    forest: chapterStage === 1 && isWithinChapterProximity('forest', distances.forest),
    ruins: chapterStage === 2 && isWithinChapterProximity('ruins', distances.ruins),
    rize: chapterStage === 3 && isWithinChapterProximity('rize', distances.rize),
    king: chapterStage === 4 && isWithinChapterProximity('king', distances.king),
    gran: chapterStage === 5 && isWithinChapterProximity('gran', distances.gran),
    portal: (chapterStage === 6 || chapterStage === 7)
      && isWithinChapterProximity('portal', distances.portal)
  };
}
