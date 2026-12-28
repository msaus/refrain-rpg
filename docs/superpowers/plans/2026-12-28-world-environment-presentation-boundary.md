# World Environment Presentation Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move World backdrop and tree presentation helpers behind the existing World feature entry point without changing runtime behavior.

**Architecture:** Keep feature-specific backdrop and tree construction under `src/game/world/`. Retain shared AssetManager, EnvironmentComponent, and SceneLifecycle as technical resource owners. Route external consumers through `src/game/world/index.ts`.

**Tech Stack:** TypeScript 5.7, Three.js 0.160, Vitest 3, Vite 6, existing GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-28-world-environment-presentation-boundary-design.md`

## Global Constraints

- Preserve backdrop geometry, colors, positions, lighting, tree canopy placement, tree normalization, and all exported behavior.
- Preserve existing AssetManager template/instance ownership and EnvironmentComponent cleanup semantics.
- Move tests with their implementation and keep the AssetManager/tree resource integration tests intact.
- No new dependencies, generated assets, R2 usage, or artificial DDD layers.
- Use `./game/world` as the only cross-feature import surface for World APIs.
- Do not claim local commands or RED/GREEN runs when no local checkout is available.

## Review Focus

- Backdrop generation must retain every current mesh, light, fog, color, transform, and scene-add order.
- Tree normalization must retain the same finite-height validation and ground-pivot behavior.
- Foliage canopy instances must continue sharing template Geometry/Material; this slice must not alter disposal ownership.
- AssetManager integration tests must import the tree helpers through World without introducing a production dependency cycle.
- No old root import paths may remain in source, scripts, E2E tests, fixtures, or mocks.

---

### Task 1: Move World environment presentation and enforce its import boundary

**Files:**
- Create: `src/game/world/backdrop.ts` (exact move from `src/game/epic-world.ts`)
- Create: `src/game/world/trees/tree-asset-runtime.ts` (exact move from `src/game/tree-asset-runtime.ts`)
- Create: `src/game/world/trees/tree-asset-runtime.test.ts` (move existing tests unchanged)
- Modify: `src/game/world/index.ts`
- Modify: `src/main.ts` (imports only; preserve all call sites)
- Modify: `src/game/asset-manager.test.ts` (import World APIs through `./world`)
- Modify: `src/architecture/dependency-boundaries.test.ts` (test old direct imports are rejected)
- Delete: `src/game/epic-world.ts`
- Delete: `src/game/tree-asset-runtime.ts`
- Delete: `src/game/tree-asset-runtime.test.ts`

**Interfaces:**
- Consumes: existing `addEpicWorldBackdrop(scene)`, `createProceduralTreeMaterials()`, `hasRenderableFoliageCanopy(canopy)`, `normalizeTreeModel(root, targetHeight)`, and `createFoliageCanopy(template, options)` exports.
- Produces: the same functions and types re-exported from `src/game/world/index.ts`; external consumers use `./game/world`.

- [ ] **Step 1: Add the regression assertion** in `src/architecture/dependency-boundaries.test.ts` that rejects `./game/epic-world` and `./game/tree-asset-runtime` imports from `main.ts`, requires `asset-manager.test.ts` to import `./world`, and checks that World deep-import violations remain empty.
- [ ] **Step 2: Move the backdrop and tree runtime/test files** without changing their implementation or assertions.
- [ ] **Step 3: Export the existing World APIs and types** from `src/game/world/index.ts`; do not expose internal paths to consumers.
- [ ] **Step 4: Update the two consumers** (`main.ts` and `asset-manager.test.ts`) to import from the World entry point. Do not change call sites or test expectations.
- [ ] **Step 5: Search all source, scripts, E2E, fixtures, and mocks** for the deleted paths. Confirm no stale imports remain and that the old files are absent.
- [ ] **Step 6: Review the complete diff** for exact move equivalence. The only content changes permitted in moved modules are none; consumer changes are import-path changes; the new boundary assertion is the only new behavior in tests.
- [ ] **Step 7: Run verification.**
  - Focused: `npm test -- --run src/game/world/trees/tree-asset-runtime.test.ts src/game/asset-manager.test.ts src/architecture/dependency-boundaries.test.ts`
  - Full unit suite: `npm test -- --run`
  - Typecheck: `npm run typecheck`
  - Build and validators: `npm run build`
  - CI: exact PR-head typecheck/unit/build, Chromium desktop E2E, WebKit mobile E2E, asset validation, and visual review where triggered.
  - Expected: every required check succeeds on the exact PR head SHA.
- [ ] **Step 8: Commit the cohesive slice** after review and verification; create a Draft PR. Do not merge until exact-head CI is green, mergeable, and the head SHA is unchanged.

## Review Focus

- Verify moved file content equivalence by comparing each old blob to its new path.
- Verify no direct imports of the old root modules remain.
- Verify `main.ts` calls and tree/AssetManager integration assertions are unchanged.
- Verify World entry point exports are sufficient and no external World deep import exists.
