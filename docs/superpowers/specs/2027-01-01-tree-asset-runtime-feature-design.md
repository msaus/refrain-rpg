# Tree Asset Runtime Feature Boundary Design

Date: 2027-01-01
Issue: #317
Parent: #125

## Intent

Give the existing tree asset runtime utilities under `src/game/world/trees/` a single public feature entry point. This is a structural boundary improvement, not a behavior change.

## Current state

- `src/game/world/trees/tree-asset-runtime.ts` provides:
  - `createProceduralTreeMaterials`
  - `hasRenderableFoliageCanopy`
  - `normalizeTreeModel`
  - `createFoliageCanopy`
  - public option/material interfaces.
- The focused test in `tree-asset-runtime.test.ts` imports the implementation module directly via `./tree-asset-runtime`.
- `src/game/world/index.ts` currently re-exports the same symbols directly from `./trees/tree-asset-runtime`.
- `src/main.ts` consumes the tree functions via the World public entry `./game/world`, not by importing the implementation.

## Selected design

- Add `src/game/world/trees/index.ts` and re-export the existing functions/types from `./tree-asset-runtime`.
- Change `src/game/world/index.ts` to re-export from `./trees`.
- Change the focused test import to `./index`.
- Do not change the implementation file or public signatures.
- After PR #315 merges, add an architecture contract asserting the World index resolves its Trees dependency to `trees/index.ts`, and no external module deep-imports the implementation. The current branch deliberately does not edit the shared architecture test file while PR #315 owns it.

## Ownership and behavior constraints

The Trees subfeature owns only tree-specific runtime utility functions and their tests. The parent World feature remains the public facade for main/application composition. Preserve exactly:
- material colors and roughness;
- canopy default count, radius, base height, vertical spread, scale and seed;
- seeded per-instance transform calculations;
- instanced mesh names, count and shadow flags;
- template immutability;
- target-height validation, bounding-box normalization, and ground pivot behavior;
- return contracts and error messages.

No changes to environment loading, asset manager ownership, GLB selection, tree placement, scene registration, collision, disposal, or main runtime behavior. No added abstractions or dependencies.

## Alternatives considered

1. Add a nested `trees/index.ts` and route parent re-exports through it — selected because it introduces one explicit subfeature boundary without moving behavior.
2. Move tree asset runtime into `world/index.ts` — rejected because it would enlarge the parent facade and mix tree-local implementation with unrelated world APIs.
3. Keep direct imports from `tree-asset-runtime.ts` — rejected because it leaves the implementation path as a public dependency.

## Verification

Use TDD: first change only the focused test import to `./index` and verify the expected missing-module RED through GitHub Actions. Then add the barrel and route the parent World index through it. Preserve the runtime source blob unchanged. Verify focused tests, full unit suite, TypeScript, production build, and relevant CI. Add the architecture guard after PR #315 integrates, then run its regression test. Exact-head Cloudflare Preview, mergeability, self-review and zero unresolved review threads are required before merge.

No local execution or physical iPhone Safari verification is claimed.
