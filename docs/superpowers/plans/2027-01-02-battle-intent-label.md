# Battle UI Enemy Intent Label Implementation Plan

> **For agentic workers:** use superpowers:executing-plans or superpowers:subagent-driven-development. Establish and verify RED before production implementation.

**Goal:** Give localized enemy-intent labels an owner inside the existing Battle UI feature.

**Architecture:** Add a pure helper typed by the game Battle `EnemyIntent`, export through Battle UI, and later replace only the local label map lookup in `main.ts`.

**Spec:** `docs/superpowers/specs/2027-01-02-battle-intent-label-design.md`

## Constraints
- Preserve `claw` → `爪撃`, `time-pulse` → `時蝕波`, and `rift-rush` → `裂け目突進` exactly.
- Do not move intent selection, combat rules, enemy state or message ownership into UI.
- Keep DOM/status-panel rendering unchanged.
- No localization registry or framework.
- RED is test/docs only; main integration waits for shared composition-root work.

## Task 1 — RED contract
- Add `src/ui/battle/enemy-intent-label.test.ts` importing the missing function from `./index`.
- Pin all three exact outputs.
- Confirm exact-head CI fails only with TS2305 for the missing export.

## Task 2 — GREEN UI helper
- Add `src/ui/battle/enemy-intent-label.ts`.
- Accept `EnemyIntent` from `../../game/battle` and return exact labels.
- Export through `src/ui/battle/index.ts`.
- Run focused tests, typecheck, all unit tests and build.

## Task 3 — Application integration
- After concurrent `main.ts` branches integrate, replace only `updateEnemyHud()`'s local Record lookup.
- Keep `getEnemyIntent(battleEncounter.turn)` and status panel rendering in their existing owners.
- Run exact-head CI and same-HEAD Preview.
## GREEN checkpoint (2027-01-02)
- Added `getEnemyIntentLabel` in `src/ui/battle/enemy-intent-label.ts`, typed by the existing game Battle `EnemyIntent` union.
- Exported through the Battle UI public entry. It returns only the three existing Japanese labels; enemy intent selection and battle state remain in game Battle.
- Main's local label map is not changed in this checkpoint; call-site integration waits for other main.ts branches.