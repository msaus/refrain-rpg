export interface VillageResidentArmGestureInput {
  readonly index: number;
  readonly armIndex: number;
  readonly phase: number;
  readonly time: number;
}

export interface VillageResidentArmGesture {
  readonly x: number;
  readonly z: number;
}

/** Resolves the authored profession-specific idle arm offsets without runtime or scene state. */
export function calculateVillageResidentArmGesture(
  input: VillageResidentArmGestureInput
): VillageResidentArmGesture {
  const wave = Math.sin(input.time * 2.2 + input.phase);
  switch (input.index) {
    case 1: // Herbalist: keeps one hand near the long gathering staff.
      return {
        x: input.armIndex === 1 ? -0.1 + wave * 0.06 : 0,
        z: input.armIndex === 1 ? 0.06 : 0
      };
    case 2: // Tinkerer: alternates small, precise tool-adjustment movements.
      return {
        x: -0.08 + Math.max(0, wave) * 0.12,
        z: (input.armIndex === 0 ? -1 : 1) * 0.045
      };
    case 3: // Apothecary: carefully checks the hanging medicine vials.
      return {
        x: input.armIndex === 1 ? -0.12 + wave * 0.08 : 0,
        z: input.armIndex === 1 ? 0.08 : 0
      };
    case 4: // Blacksmith: a measured hammering motion.
      return {
        x: input.armIndex === 0 ? -0.18 + Math.max(0, wave) * 0.42 : 0,
        z: 0
      };
    case 5: // Farmer: a gentle carrying and tending motion.
      return {
        x: -0.1 + wave * 0.07,
        z: (input.armIndex === 0 ? -1 : 1) * 0.055
      };
    case 6: // Scholar: periodically raises the book to read.
      return {
        x: input.armIndex === 0 ? -0.22 + Math.max(0, wave) * 0.12 : 0,
        z: 0
      };
    case 7: // Guard: one hand rests near the spear and shield.
      return {
        x: input.armIndex === 0 ? -0.16 : 0,
        z: input.armIndex === 0 ? -0.06 : 0
      };
    default:
      return { x: 0, z: 0 };
  }
}
