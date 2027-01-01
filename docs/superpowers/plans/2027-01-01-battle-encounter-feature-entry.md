# Battle Encounter Application Feature Entry Implementation Plan

> Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion.

**Goal:** Add a stable public entry point for the existing application-level Battle Encounter lifecycle functions without changing their behavior.

**Architecture:** `src/app/battle/` owns encounter purpose and lifecycle state. `src/game/battle/` continues to own pure combat calculations and enemy intent. `main.ts` remains the composition caller.

**Spec:** `docs/superpowers/specs/2027-01-01-battle-encounter-feature-entry-design.md`

## Global constraints

- Preserve state shape, purpose values, validation, return behavior, and exception behavior.
- Do not move implementation into `src/game/battle/`.
- Do not add classes, services, repositories, events, dependencies, or layers.
- Do not edit `src/architecture/dependency-boundaries.test.ts` until PR #315 integrates.
- Keep the change limited to the focused test, the app-level barrel, and `main.ts`.

## Task 1 — Public entry contract (TDD RED)

Files:
- `src/app/battle/battle-encounter.test.ts`

Steps:
1. Change the test's function import to `./index`.
2. Add type-only imports from `./index` for `BattleEncounterPurpose`, `BattleEncounterState`, and `BattleEncounterTurnResult`; use them in the existing test cases so typecheck validates the public contract.
3. Do not add the barrel or change production source.
4. Verify the expected TS2307 missing `./index` in GitHub Actions before implementing.

## Task 2 — Public entry implementation (GREEN)

Files:
- Add `src/app/battle/index.ts`.
- Update `src/main.ts` import from `./app/battle/battle-encounter` to `./app/battle`.

Steps:
1. Export the four existing lifecycle functions from `./battle-encounter`.
2. Export the three existing public types using type-only exports.
3. Keep `battle-encounter.ts` unchanged.
4. Keep all main call sites and state handling unchanged.
5. Verify the focused tests and type imports compile through the public entry.

## Task 3 — Verification and review

1. Search all references to the implementation path; only the internal barrel should reference `./battle-encounter`.
2. Verify the exact main import resolves to `src/app/battle/index.ts`.
3. Verify focused encounter tests, typecheck, full unit suite, and production build.
4. Confirm exact-head CI and applicable preview state.
5. Self-review Critical / Important / Minor; validate review comments and resolve valid threads.
6. After PR #315 integrates, add the public-entry assertion to the shared architecture test in a follow-up without overlapping #315.
7. Update Issue #321 and parent Issue #125 with exact evidence.

## Completion criteria

- `main.ts` consumes only `./app/battle`.
- Focused tests consume only `./index`.
- The barrel exports the current functions and types, no more.
- Runtime encounter behavior is unchanged.
- Required exact-head checks pass and no valid unresolved review threads remain.
