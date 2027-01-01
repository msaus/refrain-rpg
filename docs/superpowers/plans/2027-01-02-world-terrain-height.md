# World Terrain Height Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task.

**Goal:** Move the exact terrain height formula behind a nested pure World/Terrain feature entry while preserving every use site and runtime output.

**Architecture:** `world/terrain/height.ts` owns the numeric world-height formula. `world/terrain/index.ts` and `world/index.ts` expose it. `main.ts` remains responsible for the ground mesh and actor/scene integration.

**Tech Stack:** TypeScript, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-world-terrain-height-design.md`

## Global Constraints

- Preserve `terrainZ = -worldZ`.
- Preserve broad formula: `sin(worldX * 0.105 + cos(terrainZ * 0.08)) * 0.11 + cos(terrainZ * 0.13 - worldX * 0.04) * 0.07`.
- Preserve detail formula: `sin(worldX * 0.48 + terrainZ * 0.31) * cos(terrainZ * 0.39 - worldX * 0.22) * 0.025`.
- Return `-0.13 + broad + detail` with the current operation order.
- Keep module pure; no Three.js, DOM, browser, SceneLifecycle, or application state.
- Preserve all `main.ts` usage expressions and indoor/animation/debug conditions.

## Review Focus

- World Z sign conversion: a sign flip changes the sampled terrain across the full world.
- Numeric precision: preserve formula structure and constants to avoid small ground-height shifts.
- Call sites: no coordinate, special-case or bobbing edits; only import ownership changes.
- Import boundary: `main.ts` imports from `./game/world`, never `./game/world/terrain/height`.

---

### Task 1: Establish RED numeric contract tests

**Files:**
- Create: `src/game/world/terrain/height.test.ts`

- [ ] Step 1: Add tests importing `getTerrainHeightAt` from `./index` before the implementation exists.
- [ ] Step 2: Pin known values for `(0,0)`, `(4,-1)`, `(-9,-13)`, `(18,-12.2)`, and `(0,-48)` with appropriate floating tolerances.
- [ ] Step 3: Add determinism and world-Z sign convention checks using representative coordinate pairs.
- [ ] Step 4: Run exact-head CI; expected RED is only TS2307 for the missing `./index` module. Explicitly annotate callback parameters if import loss causes secondary implicit-any diagnostics.

### Task 2: Implement Terrain module and public entry

**Files:**
- Create: `src/game/world/terrain/height.ts`
- Create: `src/game/world/terrain/index.ts`
- Modify: `src/game/world/index.ts`

- [ ] Step 1: Copy the exact current function and export it from `height.ts`.
- [ ] Step 2: Re-export from `terrain/index.ts` and the World public barrel.
- [ ] Step 3: Run focused Terrain tests and verify fixed sample values.

### Task 3: Integrate application composition and architecture guard

**Files:**
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

- [ ] Step 1: Import `getTerrainHeightAt` from `./game/world`.
- [ ] Step 2: Remove only the local function declaration; verify all call sites remain unchanged by diff/search.
- [ ] Step 3: Register `world/terrain/index.ts` and add an architecture guard verifying `world/index.ts` exposes `./terrain` through that entry and deep imports are disallowed.
- [ ] Step 4: Confirm the Terrain module has no external/runtime imports.

### Task 4: Exact-head verification and review

- [ ] Step 1: Run exact-head TypeScript, unit, and production build.
- [ ] Step 2: Run pinned Playwright runtime, Chromium/WebKit E2E, and required Visual Review jobs.
- [ ] Step 3: Verify the exact-head Cloudflare Preview.
- [ ] Step 4: Self-review Critical / Important / Minor, validate and address factual review findings, and resolve fixed threads.
- [ ] Step 5: Merge only when all exact-head checks are green and Preview/review/mergeability gates pass; verify post-merge main CI and production deploy.