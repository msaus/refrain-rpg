export type InteriorLocalPosition = { x: number; z: number };

export type HouseInteriorCandidate = {
  id: string;
  localPosition: InteriorLocalPosition;
};

export type HouseInteriorTransition =
  | { type: 'none' }
  | { type: 'enter'; interiorId: string }
  | { type: 'exit'; interiorId: string };

export function resolveHouseInteriorTransition(
  activeInteriorId: string | null,
  activeLocalPosition: InteriorLocalPosition | null,
  entryCandidate: HouseInteriorCandidate | null
): HouseInteriorTransition {
  if (activeInteriorId !== null && activeLocalPosition !== null) {
    if (Math.abs(activeLocalPosition.x) > 5.4 || Math.abs(activeLocalPosition.z) > 5.0) {
      return { type: 'exit', interiorId: activeInteriorId };
    }
    return { type: 'none' };
  }

  if (
    activeInteriorId === null &&
    entryCandidate !== null &&
    Math.abs(entryCandidate.localPosition.x) < 2.4 &&
    entryCandidate.localPosition.z > 1.2 &&
    entryCandidate.localPosition.z < 4.4
  ) {
    return { type: 'enter', interiorId: entryCandidate.id };
  }

  return { type: 'none' };
}
