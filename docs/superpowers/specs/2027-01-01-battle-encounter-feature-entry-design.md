# Battle Encounter Application Feature Entry Design

Date: 2027-01-01
Issue: #321
Parent: #125

## Intent

Expose the existing Battle Encounter coordinator through one stable application feature entry point. The change should clarify that encounter lifecycle state belongs to application orchestration, while pure combat calculations remain owned by `src/game/battle/`.

## Current state

- `src/app/battle/battle-encounter.ts` owns the encounter state shape and the create/start/apply-turn/end transitions.
- `src/app/battle/battle-encounter.test.ts` verifies default state, valid and invalid starts, accepted/rejected turns, and end-state behavior.
- `src/main.ts` is the only known external consumer and imports the implementation path directly.
- `src/game/battle/` owns turn resolution and enemy-intent calculation; it does not own the application-level encounter lifecycle state.

## Approaches considered

1. **Add a narrow `src/app/battle/index.ts` barrel — selected.** Export the existing four functions and three public types; route the focused test and `main.ts` through that entry. This preserves current ownership and implementation while making the public dependency explicit.
2. Move the encounter state module into `src/game/battle/` — rejected. It would couple application encounter purpose/lifecycle state to the game-domain combat rules and blur the existing distinction between turn calculation and app orchestration.
3. Introduce a BattleEncounter service/coordinator class — rejected. The existing pure functions already express the lifecycle clearly; a new object/service layer would add indirection without a real lifecycle or resource owner.

## Goals

- Add one public entry point for the app-level Battle Encounter coordinator.
- Export `BattleEncounterPurpose`, `BattleEncounterState`, `BattleEncounterTurnResult`, and the existing lifecycle functions.
- Make `main.ts` and the focused tests consume the public entry.
- Preserve current behavior exactly.

## Non-goals

- Do not change combat formulas, enemy intent, encounter sequencing, UI presentation, or state persistence.
- Do not move implementation into `src/game/battle/`.
- Do not add services, repositories, events, dependencies, or generic application frameworks.
- Do not edit shared architecture boundary tests until PR #315 integrates.

## Behavior invariants

- Default state remains inactive with purpose `forest`, turn 0, and zero enemy HP.
- Starting an encounter still rejects non-finite or non-positive maximum HP.
- Valid starts still reset turn to 0 and current HP to maximum HP.
- Rejected turns and turns after encounter end still return the existing state unchanged.
- Ending an inactive encounter still returns the same state; ending an active encounter only flips `active` to false.

## Verification

Use TDD: change the focused test to import from `./index` and type-check the three public types before adding the barrel; capture expected TS2307. Then add the barrel and update `main.ts` to import from `./app/battle`. Run focused tests, typecheck, full unit suite, production build, and exact-head GitHub Actions. After PR #315 integrates, add the automated architecture assertion for the public `app/battle` entry. Self-review Critical / Important / Minor and resolve all valid review threads before marking ready.

No local execution or physical iPhone Safari verification is claimed.
