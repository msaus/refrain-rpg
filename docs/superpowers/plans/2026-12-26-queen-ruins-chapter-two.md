# Chapter 2 implementation plan — Queen's underground ruins

**Goal:** Deliver a playable Chapter 2 dungeon after the current Chapter 1 ending.
**Architecture:** Extend the save state with a backward-compatible map identifier and puzzle progress; keep the seal sequence as a pure tested module; add a separate Three.js dungeon group at a world-space offset; extend the existing interaction and battle state machines.
**Tech stack:** TypeScript, Three.js, Vitest, Playwright, Vite, Cloudflare Workers.
**Spec:** docs/superpowers/specs/2026-12-26-queen-ruins-chapter-two.md

## Task 1 — Backward-compatible map/save state
- [ ] Write tests first for map-aware movement bounds, old-save defaults, new-save roundtrip, and invalid map IDs.
- [ ] Run the focused Vitest suite and verify the expected failure.
- [ ] Add MapId and ruinSeals to GameState; default legacy saves to village and zero puzzle progress.
- [ ] Extend chapterStage validation through stage 14 (completion).
- [ ] Run focused and full unit tests.
- [ ] Commit the state migration.

## Task 2 — Seal puzzle logic
- [ ] Write failing tests for Moon → Sun → Star, incorrect-order reset, and completion lock.
- [ ] Verify RED, implement pure advanceRuinPuzzle logic, and verify GREEN.
- [ ] Commit puzzle logic and tests.

## Task 3 — Dungeon world and story integration
- [ ] Add a separate underground Three.js world with entrance, corridors, three seal plinths, guardian chamber, altar, and recording crystal.
- [ ] Add Chapter 1 stage-8 portal transition to the dungeon and stage 9–13 interactions.
- [ ] Keep the Queen/Celia mystery unresolved and preserve Celia's independence.
- [ ] Add Playwright tests for the portal transition and puzzle progression.
- [ ] Commit map, interactions, HUD, and E2E coverage.

## Task 4 — Guardian battle
- [ ] Add a distinct guardian model and guardian battle purpose.
- [ ] Reuse the existing enemy intent cycle and party actions.
- [ ] Ensure battle victory opens the recording event and no retaliation occurs on defeat.
- [ ] Add unit/E2E coverage and commit.

## Task 5 — Verify and deliver
- [ ] Run typecheck, unit tests, production build, and full Chromium/WebKit E2E.
- [ ] Review the complete diff and mobile HUD layout.
- [ ] Confirm Cloudflare preview deployment.
- [ ] Open PR to main; merge after all CI checks succeed.

## Constraints
- Do not change existing stage 0–8 semantics.
- Old saves without mapId or ruinSeals must still load.
- Do not introduce new runtime dependencies.
- Do not start Chapter 3 / primitive-era content in this PR.