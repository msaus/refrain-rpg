# World Residents Idle Gesture Calculation Design

Date: 2027-01-02
Issue: #358

## Intent

Move the profession-specific resident idle arm-gesture calculation out of the application composition root into the existing World Residents feature. Preserve the authored motion while giving the numeric rule a deterministic unit-test surface.

## Current behavior

`src/main.ts` defines `personIndexGesture(person, armIndex, now)`. It computes one sine wave from elapsed time and the resident's phase, selects a profession-specific branch using the resident's position in the villagers array, and returns numeric X/Z arm-rotation offsets. The caller applies those offsets to existing Three.js arm groups.

## Selected design

Add a pure `calculateVillageResidentArmGesture` function in `src/game/world/residents/gestures.ts`.

Input:
```ts
interface VillageResidentArmGestureInput {
  readonly index: number;
  readonly armIndex: number;
  readonly phase: number;
  readonly time: number;
}
```

Output:
```ts
interface VillageResidentArmGesture {
  readonly x: number;
  readonly z: number;
}
```

The function preserves the existing `wave = Math.sin(time * 2.2 + phase)` calculation and every current branch for resident indexes 1–7. Other indexes return neutral offsets. The function uses no Three.js, browser APIs, or runtime state.

## Ownership constraints

- Keep the Three.js arm/leg group mutation in `main.ts`.
- Keep the base idle gesture, leg pose, terrain and patrol updates in the animation loop.
- Keep animation mixers, clip selection, timing and disposal in their existing owners.
- Pass the existing resident array index, arm index, phase and elapsed time explicitly.
- Export through `src/game/world/residents/index.ts` and the World public entry.

## Approaches considered

1. **Extract numeric calculation only — selected.** Minimal dependency-free rule and focused tests; leaves all object mutation and frame timing where they are.
2. Move all resident pose updates — rejected because it mixes pure profession rules with Three.js scene mutation and animation-loop ownership.
3. Add a generic gesture engine — rejected as unnecessary abstraction for one existing calculation.

## Verification

- RED imports the missing function from the Residents public entry and exact-head CI must report only TS2305 for the missing named export.
- GREEN tests pin the output for profession indexes 1–7, left/right arm branches, phase/time-dependent movement and neutral fallback.
- Compare the integration with the existing formula; no gesture values or runtime ownership may change.
- Run typecheck, unit tests, production build and applicable exact-head CI.
