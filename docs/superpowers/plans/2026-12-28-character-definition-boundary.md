# Character Definition Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move playable-character and villager appearance catalogues behind a stable Character feature entry point without changing data or runtime behavior.

**Architecture:** Keep two pure data modules under `src/game/character/` and expose them through `src/game/character/index.ts`. Update current consumers and extend the existing architecture guard; do not move Three.js runtime modules.

**Tech Stack:** TypeScript 5.7, Vitest 3, existing architecture-boundary helper, Vite 6, Three.js 0.160 (runtime untouched).

**Spec:** `docs/superpowers/specs/2026-12-28-character-definition-boundary-design.md`

## Global Constraints
- Start implementation only after PR #133 merges; re-check main and create a fresh branch from its latest SHA.
- Preserve seven playable IDs, every catalogue value, exported names/types, and playable order exactly.
- Preserve all eight villager definitions and their order/values.
- Pure definition modules cannot import Three.js, DOM/browser APIs, GLTF loaders, or infrastructure.
- External consumers import through `src/game/character/index.ts`; no deep imports.
- Do not change character runtime, GLB/VRM assets, animations, normalization, grounding, fallback, world placement, save data, or Cloudflare delivery.
- No new dependencies, generated assets, or unrelated refactors.

## Review Focus
- Public exports/types must resolve unchanged: assert all seven symbols through the entry point.
- Playable ID order must remain `leon, seria, rize, gran, gear, asha, zelevan`.
- Villager IDs must remain `merchant, herbalist, tinkerer, apothecary, blacksmith, farmer, scholar, guard`.
- A forbidden runtime import in either pure module must fail the architecture test.
- External deep imports must fail while the public entrypoint succeeds.

---

### Task 1: Add Character boundary tests

**Files:** Modify `src/architecture/dependency-boundaries.test.ts`.

**Interfaces:** Reuse the existing `featureEntrypoints`, `pureModulePaths`, and dependency-resolution helpers. Produce a Character public entrypoint contract.

- [ ] Add the Character directory/entrypoint fixture and both new pure-module paths.
- [ ] Add a fixture asserting imports from outside the feature to `./game/character/designs` and `./game/character/villager-appearances` are rejected, while `./game/character` is accepted.
- [ ] Run `npm test -- src/architecture/dependency-boundaries.test.ts`; confirm the new fixture fails before the entrypoint exists. Extend only the helper behavior required to express this regression.

### Task 2: Move catalogues and add public entrypoint

**Files:**
- Create `src/game/character/designs.ts` (move from `src/game/character-designs.ts`)
- Create `src/game/character/villager-appearances.ts` (move from `src/game/villager-appearances.ts`)
- Create `src/game/character/index.ts`
- Delete the two old source paths
- Modify `src/main.ts`

**Interfaces:** Export `CharacterDesignId`, `CharacterDesign`, `CHARACTER_DESIGNS`, `PLAYABLE_CHARACTER_ORDER`, `VillagerProp`, `VillagerAppearance`, and `VILLAGER_APPEARANCES` from the entrypoint.

- [ ] Move both files without changing declarations, comments, IDs, values, or ordering.
- [ ] Add explicit re-exports from `./designs` and `./villager-appearances`.
- [ ] Replace the two `main.ts` imports with imports from `./game/character`; keep all usage unchanged.
- [ ] Run `npm test -- src/architecture/dependency-boundaries.test.ts` and `npm run typecheck`; both must pass.

### Task 3: Verify preservation and full behavior

**Files:** Add focused catalogue contract tests alongside the Character feature; run existing full suite and E2E.

- [ ] Assert exact playable ID order and design record keys.
- [ ] Assert exact eight villager IDs and ordering.
- [ ] Run `npm test`; all tests must pass.
- [ ] Run `npm run build`; production build and configured asset validation must pass without generated asset/manifest changes.
- [ ] Run `npm run test:e2e -- --project=chromium-desktop` and `npm run test:e2e -- --project=webkit-mobile`; both must pass.
- [ ] Review the complete diff for scope, data preservation, deep imports, and accidental asset/lockfile/manifest changes. Resolve valid Critical/Important findings before one cohesive commit and push.
