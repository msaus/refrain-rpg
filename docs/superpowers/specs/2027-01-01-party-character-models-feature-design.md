# Party Character Models Feature Boundary Design

Date: 2027-01-01
Issue: #311
Parent: #125

## Intent

Move the visual construction of the seven playable party models into the Party feature, where that behavior belongs, while preserving Character ownership of character definitions and the canonical Leon fallback model.

## Baseline before this migration

- `src/game/character/party-models.ts` exports `createPartyModel(id)` for Leon, Seria, Rize, Gran, Gear, Asha, and Zelevan.
- The module creates initial Three.js fallback roots, signature geometry, per-character proportions, material construction, and walk arm/leg pivots while the bundled party GLBs load. `main.ts` starts `ensurePartyAsset(hero)` immediately; `CharacterComponent`/Character asset loading replaces the fallback when the external model is ready.
- `src/game/character/party-models.test.ts` covers the party model list, independent roots, walk pivots, face features, signature geometry, Gear's mechanical silhouette, and torso geometry.
- `src/game/character/index.ts` currently re-exports `createPartyModel`.
- `src/game/party/index.ts` currently re-exports only follower rules.
- `src/main.ts` consumes `createPartyModel` via `./game/character`.
- The builder depends on Character's `CharacterDesignId` and `createLeonProtagonist`.

## Selected design

- Move `party-models.ts` and `party-models.test.ts` to `src/game/party/`.
- Export `createPartyModel` from `src/game/party/index.ts`.
- Keep `CharacterDesignId` and `createLeonProtagonist` owned by Character. Add a narrow `createLeonProtagonist` export to the Character public entry point so Party can import both dependencies through `../character`.
- Change the moved Party builder's imports to the Character public entry point; do not deep-import `../character/leon-protagonist` or `../character/designs`.
- Remove `createPartyModel` from Character's public exports.
- Update `main.ts` to import the model builder from `./game/party`, keeping Character types/definitions imported from `./game/character`.
- Keep Party → Character as a one-way feature dependency. Character must not import Party.

## Ownership and behavior constraints

Character continues to own:
- `CharacterDesignId` and authored character definitions.
- Canonical Leon fallback model `createLeonProtagonist`.
- Character GLB/VRM loading, motion, normalization/grounding, and actor lifecycle.

Party owns:
- Construction of the seven party-member visual model roots.
- Party-specific geometry, proportions, mesh names, signature parts, and locomotion pivot layout.

Preserve all existing fallback geometry, material values, names, positions, scales, rotations, userData fields, shadow flags, root names, limb pivots, and return contracts. This is the existing initial fallback construction only; do not add primitive geometry or change how bundled GLBs replace these roots. Do not add primitive geometry or change fallback visibility/load timing; bundled GLB loading and replacement remain unchanged. This is a structural ownership change only, not an endorsement of procedural meshes as final production character assets.

## Alternatives considered

1. Move the party-specific model builder/tests under Party and consume canonical Character APIs — selected because it makes ownership clearer and preserves a single canonical Leon implementation.
2. Keep all model construction in Character — rejected because the module's API and tests cover the assembled party roster, not the generic character definitions/runtime.
3. Duplicate `createLeonProtagonist` in Party — rejected because it would create two canonical Leon implementations and drift risk.
4. Move Character's definitions/Leon source into Party — rejected because those are Character-owned assets and design data.

## Verification

Initial TDD RED for the missing Party public `createPartyModel` export was confirmed in run #53148909895 before production code moved. After PR #310 merged at `759c62064fd8b7c2ce727755bfbeb1be7c3ba201`, the code was replayed onto current main and explicit architecture regression assertions were added to lock the desired one-way dependency: `main.ts` uses Party's public entry; Party imports Character through `../character`; Character does not import Party or re-export Party assembly. This follow-on assertion is not described as a second RED cycle. Git should recognize the moved files as renames with only necessary import-path changes. Verify feature boundaries, dependency cycles, typecheck, full unit tests, build, relevant E2E/visuals, and exact-head CI.

No local execution or physical iPhone Safari verification is claimed.
