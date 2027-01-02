# World Residents Idle Gestures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract the profession-specific idle arm-gesture numeric rule into World Residents without changing animation behavior.

**Architecture:** Add one pure calculation accepting resident index, arm index, resident phase and time. Export it through the Residents and World public entries; keep Three.js arm mutation, leg animation and frame timing in `main.ts`.

**Tech Stack:** TypeScript, Vitest, Three.js (only at the integration call site), GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-world-resident-gestures-design.md`

## Global Constraints

- Preserve `Math.sin(time * 2.2 + phase)` and all profession-specific X/Z formulas exactly.
- Keep the helper free of Three.js, DOM and runtime service imports.
- Keep arm/leg group mutation, mixers, animation selection, frame timing and lifecycle in `main.ts`.
- Do not add dependencies, a generic gesture framework, services or classes.
- Integrate the public barrel only after the in-flight Residents patrol PR #357 merges, avoiding concurrent edits to the same entry points.

## Review Focus

- Unknown resident indexes must return neutral X/Z offsets.
- Both arm indexes must preserve the current left/right sign and zero-offset branches.
- Time and phase must affect only the branches that currently use the sine wave.
- Profession indexes must remain tied to the existing villager ordering.
- Integration must not change the number or order of per-frame arm updates.

---

### Task 1: RED contract

**Files:**
- Create: `src/game/world/residents/gestures.test.ts`
- Test: existing `src/game/world/residents/index.ts` public entry (function export intentionally missing at RED)

**Interfaces:**
- Consumes: existing Residents public entry.
- Produces: a verified failing contract for `calculateVillageResidentArmGesture({ index, armIndex, phase, time })`.

- [ ] **Step 1: Write the failing test**
  - Import `calculateVillageResidentArmGesture` from `./index`.
  - Assert the expected X/Z values for indexes 1–7, both arm branches where behavior differs, a phase/time-varying branch and neutral fallback for indexes 0 and 8.
- [ ] **Step 2: Verify RED**
  - Run exact-head CI.
  - Expected: only TS2305 for the missing named export from `./index`; existing tests pass.
- [ ] **Step 3: Commit design, plan and test-only RED**
  - Keep production files unchanged in this checkpoint.

### Task 2: GREEN pure rule and integration

**Precondition:** PR #357 is integrated into main so the Residents and World public entry edits do not overlap.

**Files:**
- Create: `src/game/world/residents/gestures.ts`
- Modify: `src/game/world/residents/index.ts`
- Modify: `src/game/world/index.ts`
- Modify: `src/main.ts`
- Test: `src/game/world/residents/gestures.test.ts`

**Interfaces:**
- Produces: `calculateVillageResidentArmGesture(input: VillageResidentArmGestureInput): VillageResidentArmGesture`.
- Consumes: the existing Residents entry and the villager index/phase from the current animation loop.

- [x] **Step 1: Implement the exact pure calculation**
  - Move the sine wave and profession switch from `personIndexGesture` without changing constants or branch results.
  - Keep comments describing the profession-specific gesture intent.
- [x] **Step 2: Export through public entries**
  - Export the function and its plain input/output types from Residents, then re-export Residents through World.
- [ ] **Step 3: Integrate at the existing caller**
  - Replace only the calculation call inside the existing `person.idleArms.forEach` loop.
  - Pass `index`, `armIndex`, `person.phase` and `time`.
  - Preserve the subsequent `arm.rotation.x` / `arm.rotation.z` assignments and all other frame-loop code.
- [ ] **Step 4: Verify GREEN**
  - Run focused gesture tests, all unit tests, typecheck and production build.
  - Run exact-head CI; compare representative outputs against the original formula.
- [ ] **Step 5: Review and document**
  - Add the Residents pure-module / public-entry boundary assertion after shared entry files are no longer concurrently edited.
  - Update Issue #125 with the completed slice and verification evidence.


## Current implementation checkpoint (2027-01-02)
- The pure rule is implemented in `src/game/world/residents/gestures.ts`; the original seven profession formulas and `time * 2.2` wave are preserved.
- Function and input/output types are exported through Residents and World.
- `src/architecture/dependency-boundaries.test.ts` registers the module as pure and rejects direct deep imports from the World entry.
- The `main.ts` call-site replacement remains deferred until its concurrent DDD branches integrate.
