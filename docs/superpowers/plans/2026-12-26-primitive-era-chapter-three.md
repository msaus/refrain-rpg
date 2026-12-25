# Chapter 3 — Primitive Era Implementation Plan

**Goal:** Deliver a complete playable Chapter 3 vertical slice with a new map, Asha recruitment, a three-stone restoration objective, and a guardian battle.
**Architecture:** Extend the map-aware save model with a primitive map ID and a three-bit runestone activation mask. Keep the existing Three.js scene and battle framework; build the new world as a separate world-space scene group.
**Spec:** docs/superpowers/specs/2026-12-26-primitive-era-chapter-three.md

## Task 1 — Save model and tests
- Add MapId `primitive`, its world-space movement bounds, and `waterRunes` (three-bit mask) to GameState.
- Add failing tests first for map bounds, save round-trip, legacy defaults, invalid map IDs, and clamping.
- Extend chapter-stage validation through 20.
- Run unit tests and typecheck.

## Task 2 — Primitive world geometry and map theme
- Add a dedicated jungle map group at world X≈200 with distinct terrain, canopy, shelters, paths, water channels, spring core, and portal.
- Add three visually distinct runestone actors and a corrupted spring guardian model.
- Extend setMapTheme, collision, map visibility, and save loading.
- Ensure existing maps remain isolated.

## Task 3 — Chapter flow and Asha recruitment
- Add chapter 2 return portal → primitive map transition at stage 14.
- Add tribal elder and Asha interactions with story dialogue.
- Persist runestone progress, reset nothing on reload, and advance stage only when all three are activated.
- Add guardian battle using existing enemy telegraph loop; after victory restore the spring and advance chapter.
- Make Asha visible before joining as an NPC and a follower after joining.

## Task 4 — Automated acceptance and delivery
- Add Playwright coverage for all chapter transitions, puzzle progress, guardian victory, spring restoration, and return portal.
- Run typecheck, unit tests, build, and Playwright Chromium/WebKit.
- Fix failures, inspect mobile HUD overflow and map isolation, open PR against Chapter 2 branch.
- Merge only after all CI jobs pass; then rebase/retarget and continue Chapter 4.