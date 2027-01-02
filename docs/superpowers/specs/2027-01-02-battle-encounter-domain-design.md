# Battle Encounter State — Game Battle Domain Design

Date: 2027-01-02
Issue: #416

## Intent

Move the pure battle encounter lifecycle state machine from `src/app/battle` into the existing `src/game/battle` domain feature. Keep `src/main.ts` as the composition root that applies battle domain results to UI and Three.js effects.

## Current responsibilities

`src/app/battle/battle-encounter.ts` currently defines:
- `BattleEncounterPurpose`: forest or party-trial.
- `BattleEncounterState`: active flag, purpose, turn and enemy HP.
- `BattleEncounterTurnResult`: accepted flag and post-turn HP/turn.
- Initial state creation, encounter start, accepted-turn application, and encounter end.

The module has no imports and contains only deterministic plain-data rules. Existing tests are in `src/app/battle/battle-encounter.test.ts`. `src/main.ts` imports these functions from `./app/battle`.

The adjacent `src/game/battle` feature already owns enemy intent, monster data, damage rules and party battle resolution. Encounter lifecycle state belongs to the same Battle domain.

## Chosen boundary

Move the implementation to `src/game/battle/battle-encounter.ts`, re-export through `src/game/battle/index.ts`, and move tests to `src/game/battle/battle-encounter.test.ts`.

The existing public API and behavior remain unchanged:
- `createBattleEncounterState()`
- `startBattleEncounter(current, purpose, enemyMaxHp)`
- `applyBattleEncounterTurn(current, result)`
- `endBattleEncounter(current)`
- `BattleEncounterPurpose`, `BattleEncounterState`, `BattleEncounterTurnResult`

`src/main.ts` will import these exports from `./game/battle` alongside existing Battle domain APIs. It continues to own battle UI, HUD updates, visual effects, model animation, timing and calls to start/end encounters.

The old `src/app/battle` implementation/index/test files will be removed so the state machine has one domain owner rather than a forwarding facade.

## Alternatives considered

1. **Game Battle domain (chosen):** encounter state and its pure lifecycle rules are part of the Battle domain.
2. **Keep the module in App:** rejected because it contains no orchestration, UI or runtime dependencies.
3. **Create a separate app facade over Game Battle:** rejected because it would preserve an unnecessary indirection and duplicate ownership.

## Behavior invariants

- Initial state remains `{ active: false, purpose: 'forest', turn: 0, enemyHp: 0, enemyMaxHp: 0 }`.
- Starting an encounter resets turn to 0 and sets enemy current/max HP to the supplied valid maximum.
- Invalid/non-finite/non-positive enemy max HP throws exactly `Enemy max HP must be positive`.
- Accepted turn results update enemy HP and turn; rejected results preserve the exact current object.
- Turn results after encounter end preserve the exact ended object.
- Ending an active encounter only changes `active` to false; ending an inactive encounter preserves the exact current object.
- No state field, purpose literal, API shape or UI/runtime behavior changes.

## Non-goals

- No change to enemy AI, damage calculations, party battle logic, attack costs or turn ordering.
- No UI/DOM/Three.js code in Game Battle.
- No saved-state format changes.
- No generic combat framework or event bus.

## Validation

Use TDD: write Game Battle public API tests first and confirm RED due to missing exports. Then move the pure implementation, update the Game Battle public index and composition-root import, remove the obsolete App Battle files, register the new pure module and verify focused tests, all unit tests, typecheck, production build, architecture boundaries, exact-head CI and Cloudflare Preview.
