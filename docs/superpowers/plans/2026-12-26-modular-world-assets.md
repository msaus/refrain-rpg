# Modular World Assets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish a reusable modular-part foundation by extracting repeated village prop geometry into shared part factories without changing the current village layout.

**Architecture:** Add a focused module for reusable Three.js geometry/material parts and use it from the existing village prop assembly. Preserve `VILLAGE_PROP_LAYOUT` and collision behavior. Expand tests to verify shared-part reuse and stable placements.

**Tech Stack:** TypeScript, Three.js 0.160.0, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-26-modular-world-assets-design.md`

## Global Constraints
- Reuse existing assets and procedural implementations before generating new Meshy assets.
- Generate only missing, reusable small parts; do not generate complete buildings when modular assembly is practical.
- Preserve existing placement data, collision radii, and walkable routes.
- Do not implement story chapters, quests, dialogue, or events.
- Keep the implementation compatible with iPhone-class rendering budgets.

## Review Focus
- Repeated part geometry must not be allocated once per placement when it can be safely shared.
- Shared geometry/materials must not be disposed by one prop while another still uses them.
- Prop group transforms must not change world placement or collision coordinates.
- Materials must remain independently configurable for color variants.
- Existing prop IDs and kinds must remain stable for save/debug compatibility.

---

### Task 1: Extract reusable part factories

**Files:**
- Create: `src/game/modular-parts.ts`
- Create: `src/game/modular-parts.test.ts`

**Interfaces:**
- Produces: `createModularPartLibrary()` returning shared geometry/material references for common structural parts, plus `createPartMesh(geometry, material)` to create a fresh mesh instance.

- [ ] **Step 1: Write tests first** for stable geometry dimensions, shared identity from a single library instance, and fresh mesh instances using shared geometry/material.
- [ ] **Step 2: Run** `npm test -- src/game/modular-parts.test.ts`; confirm it fails because the module does not exist.
- [ ] **Step 3: Implement** typed part-library interfaces and a factory for a small initial set: timber post, plank, beam, crate panel, and metal hoop. Keep materials in the same library instance so variants can be added without global mutable state.
- [ ] **Step 4: Run** `npm test -- src/game/modular-parts.test.ts`; expect all tests to pass.
- [ ] **Step 5: Commit** as `feat: add reusable modular prop part library`.

### Task 2: Migrate village props to shared parts

**Files:**
- Modify: `src/game/village-props.ts`
- Modify: `src/game/village-props.test.ts`

**Interfaces:**
- Consumes: `createModularPartLibrary()` and `createPartMesh()` from Task 1.
- Preserves: `VILLAGE_PROP_LAYOUT` and `addVillageProps(scene, registerCollision)`.

- [ ] **Step 1: Add tests** asserting the current stable IDs, kinds, positions, and radii remain unchanged; add a test for expected prop counts.
- [ ] **Step 2: Run** `npm test -- src/game/village-props.test.ts`; confirm the new regression test fails if any existing layout value is changed.
- [ ] **Step 3: Refactor** repeated timber/wood/metal geometry to use the shared library. Reuse geometry/material references, but create a new Mesh per placement so transforms remain independent. Keep unique stall awning and flower details local.
- [ ] **Step 4: Run** `npm test -- src/game/village-props.test.ts`; expect existing and new tests to pass.
- [ ] **Step 5: Commit** as `refactor: assemble village props from reusable parts`.

### Task 3: Verify integration and document asset rules

**Files:**
- Modify: `src/game/modular-parts.test.ts`
- Modify: `src/game/village-props.test.ts`
- Create: `docs/art-pipeline/modular-asset-rules.md`

- [ ] **Step 1: Add edge-case tests** for independent mesh transforms and material color variants without mutating the shared base material.
- [ ] **Step 2: Run** `npm test -- src/game/modular-parts.test.ts src/game/village-props.test.ts`; confirm the new cases fail before implementation.
- [ ] **Step 3: Implement** safe material cloning/variant creation and document the reuse-first/Meshy-small-parts workflow.
- [ ] **Step 4: Run** `npm run typecheck && npm test && npm run build`; expect all commands to exit 0.
- [ ] **Step 5: Commit** as `docs: define modular asset reuse workflow`.

## Final verification
- Run `npm run typecheck`.
- Run `npm test`.
- Run `npm run build`.
- Require mobile and desktop Playwright E2E CI to pass on the PR.
- Review the rendered game before merge; do not describe visual quality as verified without a browser/device visual check.
