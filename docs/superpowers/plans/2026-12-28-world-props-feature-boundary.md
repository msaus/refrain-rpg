# World Props Feature Boundary Implementation Plan

Date: 2026-12-28
Spec: `docs/superpowers/specs/2026-12-28-world-props-feature-boundary-design.md`
Tracking issue: #125.
Base: `578bcf2f2d3f4d404be30270e4b2ecd8831c2cab`.

## Global constraints
- Behavior-preserving file move only. Preserve all placement data, call order, collision callbacks, geometry/material construction, cleanup ownership, and runtime output.
- Move implementation, unit tests, and resource ownership integration tests together.
- Keep `asset-manager.ts`, `environment-component.ts`, tree runtime, epic backdrop, terrain, and main scene composition outside this slice.
- Use `src/game/world/index.ts` as the only external feature entry point; keep `modular-parts.ts` internal.
- No local checkout is available. Do not claim local TDD RED/GREEN, typecheck, tests, or build. Use exact-head GitHub CI as the verification evidence.

## Task 1 — Establish the World public entry point guard
1. Add World to `featureEntrypoints` in `src/architecture/dependency-boundaries.test.ts`, pointing to `src/game/world/index.ts`.
2. Add a test that `src/main.ts` imports World via `./game/world` and that no external file deep-imports World internals.
3. This test is included with the same cohesive commit as the move because no repository checkout is available to run an isolated RED phase; the test-first intent is preserved in file ordering but not claimed as an observed RED run.

## Task 2 — Move cohesive World prop implementation and tests
Move these paths:
- `src/game/village-props.ts` → `src/game/world/props/village-props.ts`
- `src/game/village-props.test.ts` → `src/game/world/props/village-props.test.ts`
- `src/game/royal-town-props.ts` → `src/game/world/props/royal-town-props.ts`
- `src/game/royal-town-props.test.ts` → `src/game/world/props/royal-town-props.test.ts`
- `src/game/modular-parts.ts` → `src/game/world/props/modular-parts.ts`
- `src/game/modular-parts.test.ts` → `src/game/world/props/modular-parts.test.ts`
- `src/game/world-props.test.ts` → `src/game/world/props/world-props.test.ts`

Update only relative imports required by the new paths. The World prop modules reach shared asset cleanup via `../../asset-manager`. Keep their internal relative imports within `props/`.

## Task 3 — Publish World builders and update composition
1. Add `src/game/world/index.ts` exporting only the two prop builder functions, placement types, and readonly layout constants.
2. Replace the two direct prop imports in `src/main.ts` with one import from `./game/world`.
3. Do not change the `addVillageProps` / `addRoyalTownStreetProps` call sites or collision callback bodies.

## Task 4 — Verify references, ownership, and full checks
1. Search `src/`, `scripts/`, and `e2e/` for old paths and any external World deep import.
2. Review the complete Git diff and rename detection. Ensure no placement data or function bodies changed.
3. Verify no production dependency cycle and the architecture guard enforces World public imports.
4. PR CI: typecheck, unit tests, production build, and relevant E2E/visual checks. Wait for every required job to finish on the exact PR head SHA.
5. Run a separate self-review using the Superpowers code-review checklist. If no reviewer subagent is available, state that third-party review was not performed.

## Review focus
- Are all placement IDs, coordinates, rotations, radii, and callback semantics unchanged?
- Do village/royal-town resource cleanup tests remain intact and colocated?
- Does royal-town disposal preserve pre-existing and subsequently added unrelated children?
- Are shared asset-manager resources still imported from their original owner rather than copied?
- Are all external imports routed through the World entry point, with no cycles or gameplay changes?
