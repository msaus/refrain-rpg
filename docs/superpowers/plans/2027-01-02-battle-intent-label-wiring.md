# Battle UI Enemy Intent Label Wiring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Route enemy intent labels through the existing Battle UI mapping instead of duplicating localized labels in `main.ts`.

**Architecture:** Reuse `getEnemyIntentLabel(intent)` from the Battle UI public entry. Keep intent selection and battle state in game Battle; keep status-panel composition in `updateEnemyHud()`.

**Tech Stack:** TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-battle-intent-label-design.md`

## Global Constraints

- Preserve `claw` → `爪撃`, `time-pulse` → `時蝕波`, and `rift-rush` → `裂け目突進`.
- Keep `getEnemyIntent(battleEncounter.turn)` as the domain intent source.
- Keep `renderBattleStatusPanel` and its presentation model unchanged.
- Remove the duplicate local `Record<EnemyIntent, string>` map.
- Add no dependency, localization framework, registry, or battle-domain logic to UI.
- Do not include other `main.ts` integration work in this PR.

## Review Focus

- Every `EnemyIntent` remains covered by the exhaustive UI label mapping.
- The battle turn is still read exactly once from `battleEncounter.turn`.
- The status-panel fields other than `intentLabel` remain unchanged.
- No domain EnemyIntent import remains in `main.ts` solely for the deleted map.

---

### Task 1: Reconfirm the existing RED/GREEN contract

**Files:**
- Verify: `src/ui/battle/enemy-intent-label.test.ts`
- Verify: `src/ui/battle/index.ts`

- [ ] Confirm the test covers each of the three exact Japanese labels.
- [ ] Confirm the helper is imported from the public Battle UI entry.
- [ ] Treat this as the established TDD contract from the prior extraction; do not add a brittle source-text assertion.

### Task 2: Wire the enemy HUD

**Files:**
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `getEnemyIntentLabel(intent: EnemyIntent): string` from `./ui/battle`.
- Retains: `getEnemyIntent(battleEncounter.turn)` from `./game/battle`.

- [ ] Import `getEnemyIntentLabel` from the Battle UI public entry.
- [ ] Remove the now-unused `type EnemyIntent` import from game Battle.
- [ ] Replace only the local map lookup with the helper call.
- [ ] Run the focused label tests, full unit suite, typecheck and production build through exact-HEAD CI.
- [ ] Verify same-HEAD Cloudflare Preview, review threads and mergeability before merge.
- [ ] Update Issue #373 with implementation and verification evidence.
