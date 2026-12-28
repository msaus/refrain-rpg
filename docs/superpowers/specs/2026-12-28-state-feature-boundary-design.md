# State Feature Boundary Design

Date: 2026-12-28
Status: Approved for implementation planning

## Intent

Move the existing pure game-state rules and save serialization/validation behind a feature-local public entry point. Improve source ownership and import boundaries without changing gameplay or save behavior.

## Current behavior

- `src/game/state.ts` exports `Direction`, `GameState`, `INITIAL_STATE`, `movePlayer`, `damagePlayer`, `healPlayer`, `useSkill`, `serializeState`, and `deserializeState`.
- The module has no Three.js, DOM, browser, or infrastructure dependency.
- `src/main.ts` imports `INITIAL_STATE`, `movePlayer`, `serializeState`, `deserializeState`, `Direction`, and `GameState` directly from `./game/state`.
- `src/game/state.test.ts` covers movement, battle/status helpers, serialization round-trip, malformed input, legacy saves without optional fields, and value clamping.
- The architecture boundary test already classifies `state.ts` as pure, but State has no feature entry point yet.

## Goals

- Move the implementation and its tests together to `src/game/state/index.ts` and `src/game/state/index.test.ts`.
- Provide `src/game/state/index.ts` as the only cross-feature import path.
- Keep `main.ts` importing from `./game/state`, resolved to the directory entry point.
- Extend dependency-boundary regression coverage for the State public entry point and deep-import prevention.
- Preserve all exported names, signatures, behavior, save format, and legacy compatibility.

## Non-goals

- No gameplay balancing or behavior changes.
- No save schema/version migration, storage adapter, persistence layer, or new DDD abstractions.
- No change to the `refrain-ch1` localStorage key or save/load call sequence.
- No unrelated extraction from `main.ts`.

## Approaches considered

1. Move State into `app/`: rejected because `movePlayer` and the state transformations are pure game rules, not application composition.
2. Leave the flat `state.ts`: rejected because it remains inconsistent with the already established Dialogue and Battle feature entry points and bypasses feature-level import rules.
3. Feature-local `game/state/` directory with `index.ts` public entry point (selected): preserves feature cohesion and follows the existing Dialogue/Battle convention without adding artificial layers.

## Constraints and acceptance criteria

- Preserve exact public exports and TypeScript types.
- Preserve the serialized JSON property names and optional `dialogueOpen` / `savedAt` handling.
- Preserve rejection of malformed JSON, non-object roots, wrong field types, and non-finite required/optional numbers with `Invalid save data`.
- Preserve clamps: x [-22,22], z [-30,20], hp [0,100], mp [0,30], memory integer [0,4], chapterStage integer [0,8].
- Preserve old saves that omit `dialogueOpen` and `savedAt`.
- Keep State free of Three.js, DOM, browser globals, loaders, and infrastructure.
- Keep production dependency graph acyclic and prevent external deep imports into `game/state`.
- Run typecheck, unit tests, production build, and required Chromium/WebKit E2E CI. Do not claim physical iPhone verification unless performed.
