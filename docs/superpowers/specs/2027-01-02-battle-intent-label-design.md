# Battle UI Enemy Intent Label Design

Date: 2027-01-02
Issue: #364

## Intent

Move the three localized enemy intent display labels out of the application composition root and into the existing Battle UI feature, while keeping enemy intent selection and combat state in game Battle.

## Current behavior

`updateEnemyHud()` in `src/main.ts` maps the domain `EnemyIntent` values to Japanese display labels before passing the label to `renderBattleStatusPanel()`.

## Selected design

Add a pure `getEnemyIntentLabel(intent: EnemyIntent): string` helper in `src/ui/battle/` and export it through the existing Battle UI entry.

Exact mapping:
- `claw` → `爪撃`
- `time-pulse` → `時蝕波`
- `rift-rush` → `裂け目突進`

The UI helper imports the `EnemyIntent` type from the game Battle public entry. It does not select intent or read battle state.

## Ownership constraints

- Game Battle remains the owner of `EnemyIntent`, turn selection, damage and combat messages.
- Battle UI owns the human-readable intent label used by the status panel.
- `main.ts` retains `getEnemyIntent(battleEncounter.turn)` and passes the current intent to the UI helper.
- Keep `renderBattleStatusPanel` rendering and DOM ownership unchanged.
- No generic localization framework or registry.

## Verification

- RED imports the missing helper from the existing Battle UI entry; exact-head CI should report TS2305 only.
- GREEN tests all three enum values and exact Japanese labels.
- Integration later removes only the local Record from `updateEnemyHud()`.
- Run typecheck, unit tests, build and exact-head CI.