# Battle UI Enemy Intent Label Wiring Implementation Plan

**Goal:** Route enemy intent labels through the existing Battle UI mapping instead of duplicating localized labels in `main.ts`.

**Architecture:** Reuse `getEnemyIntentLabel(intent)` from the Battle UI public entry. Keep intent selection and battle state in game Battle; keep status-panel composition in `updateEnemyHud()`.

**Spec:** `docs/superpowers/specs/2027-01-02-battle-intent-label-design.md`

## Constraints
- Preserve `claw` → `爪撃`, `time-pulse` → `時蝕波`, and `rift-rush` → `裂け目突進`.
- Keep `getEnemyIntent(battleEncounter.turn)` as the domain intent source.
- Keep `renderBattleStatusPanel` and its presentation model unchanged.
- Remove the duplicate local `Record<EnemyIntent, string>` map.
- Add no dependency, localization framework, registry, or battle-domain logic to UI.
- Keep this PR limited to the Battle HUD call-site.

## Implementation and verification
- [x] Reconfirm the existing public Battle UI helper and exact Japanese label tests from the extraction in Issue #364.
- [x] Import `getEnemyIntentLabel` from `./ui/battle`.
- [x] Remove the now-unused `type EnemyIntent` import from game Battle.
- [x] Replace only the local map lookup with `getEnemyIntentLabel(getEnemyIntent(battleEncounter.turn))`.
- [ ] Verify exact-head CI, including focused/unit tests, typecheck, build and E2E.
- [ ] Verify same-HEAD Cloudflare Preview, review threads and mergeability before merge.
- [ ] Update Issue #373 with final verification evidence.
