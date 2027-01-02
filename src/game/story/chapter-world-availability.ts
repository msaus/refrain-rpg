export interface ChapterWorldAvailability {
  forestInvestigationUnlocked: boolean;
  ruinInvestigationUnlocked: boolean;
  rizeAvailable: boolean;
  royalAreaAvailable: boolean;
  granAvailable: boolean;
}

/** Resolves which chapter locations and characters are available in the world. */
export function resolveChapterWorldAvailability(
  chapterStage: number
): ChapterWorldAvailability {
  return {
    forestInvestigationUnlocked: chapterStage === 1,
    ruinInvestigationUnlocked: chapterStage === 2,
    rizeAvailable: chapterStage >= 3,
    royalAreaAvailable: chapterStage >= 4,
    granAvailable: chapterStage >= 5
  };
}
