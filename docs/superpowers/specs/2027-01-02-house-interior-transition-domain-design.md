# House Interior Transition Domain Policy — Design

Date: 2027-01-02
Issue: #400

## Intent

Move the pure house-interior entry/exit decision into the World Buildings domain feature. Keep runtime application and Three.js ownership in `src/main.ts`.

## Current behavior and boundary

The existing `resolveHouseInteriorTransition` function consumes:
- the active interior ID (or null);
- the player's local X/Z position in the active interior (or null);
- an optional nearby doorway candidate with an ID and local X/Z position.

It returns one of three values: `none`, `enter` with an interior ID, or `exit` with an interior ID. It does not read or mutate application state and has no rendering, browser, or infrastructure dependencies.

PR #316 previously established a cohesive application feature entry point for the policy. This slice intentionally changes the domain classification, not the behavior or the already established application/runtime responsibilities.

## Approaches considered

1. **Pure policy in World Buildings (chosen):** place the resolver and its data contracts beside house layout, local-coordinate, and collision rules. This is the narrowest domain boundary and allows direct testing without application composition.
2. **Keep the resolver under app/world:** rejected because the decision is deterministic domain policy and does not coordinate application services or own runtime state.
3. **Move the complete house interior session into Buildings:** rejected because scene groups, transforms, visibility, collision application, messaging, and disposal are runtime/application concerns.

## Design

Add `src/game/world/buildings/interior-transition.ts` containing the existing types and resolver with unchanged implementation semantics. Add focused tests in `interior-transition.test.ts` importing from the Buildings public `index.ts`. Export the resolver and types through both `src/game/world/buildings/index.ts` and `src/game/world/index.ts`.

Change `src/main.ts` to import the resolver from `./game/world`. Keep the call site and transition application unchanged. Remove the obsolete app feature folder after the public game API is in place.

Update the architecture boundary test:
- add the new policy file to the pure-module allowlist;
- remove the obsolete app feature entrypoint;
- assert that main resolves the import through the World public entry point and does not deep-import Buildings internals.

## Behavior invariants

- Entry only when no interior is active and a candidate exists.
- Entry bounds remain strict: `abs(x) < 2.4`, `z > 1.2`, and `z < 4.4`.
- While an interior is active and a local position exists, exit only when `abs(x) > 5.4` or `abs(z) > 5.0`; otherwise return `none`.
- Preserve transition discriminants and payload shape exactly.
- Preserve the existing priority: active-interior exit/stay evaluation precedes entry evaluation.

## Non-goals

- No changes to house layout, doorway placement, candidate selection, coordinates, thresholds, or transition behavior.
- No movement of Three.js objects, scene groups, interior transforms, roof/furniture visibility, collision circles or their application, messages, animation, or disposal into the domain.
- No new entities, repositories, state managers, generic policy frameworks, or extra layers.

## Validation strategy

Use TDD: add the focused test first, verify a test-only RED caused by the missing Buildings public export, then implement the policy and exports. Verify focused tests, full unit suite, typecheck, production build, architecture boundaries, exact-head GitHub Actions, and same-head Cloudflare Preview. Self-review findings as Critical / Important / Minor; do not claim an independent reviewer if no reviewer subagent is available.
