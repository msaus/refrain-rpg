# HUD UI Feature Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Group the existing HUD presentation module behind `src/ui/hud/index.ts` without changing runtime behavior.

**Architecture:** Move the renderer and its focused test into a cohesive feature folder, expose the existing API through a narrow barrel, and route application composition through that entry point. Extend architecture tests to prevent direct implementation imports.

**Tech Stack:** TypeScript, Vitest, existing GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-30-hud-ui-feature-boundary-design.md`

## Global Constraints
- Preserve the existing `renderHudPanel` function and public interfaces.
- Do not change markup, CSS, copy, gameplay, state ownership, or DOM lookup.
- Do not combine HUD and transient message-toast responsibilities.
- Do not add dependencies or unrelated refactors.

## Review Focus
- Public API compatibility: focused test imports and asserts the same renderer behavior and element values.
- Old flat imports: architecture test asserts `./ui/hud` resolves to `src/ui/hud/index.ts`.
- Deep imports: architecture feature-boundary detector remains empty.
- Relative paths after move: typecheck and focused tests validate moved test/module imports.
- Runtime behavior: full unit tests, production build, and required E2E/visual jobs remain green.

---

### Task 1: Add architecture boundary coverage (RED)

**Files:**
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Public entry point: `src/ui/hud/index.ts`
- Application import: `./ui/hud`

- [ ] **Step 1: Add HUD to featureEntrypoints**
  Add the directory/entry pair for `src/ui/hud` and `src/ui/hud/index.ts`.

- [ ] **Step 2: Add a focused public-entry-point assertion**
  Assert that main imports `./ui/hud`, that it resolves to `src/ui/hud/index.ts`, and that the old `./ui/hud-panel` specifier is absent.

- [ ] **Step 3: Verify RED**
  Run: `npm test -- src/architecture/dependency-boundaries.test.ts`
  Expected: the new HUD boundary assertion fails because the main import and entry point do not yet exist; unrelated architecture assertions remain green.

### Task 2: Move HUD implementation behind the public entry point (GREEN)

**Files:**
- Create: `src/ui/hud/hud-panel.ts` (move existing implementation unchanged)
- Create: `src/ui/hud/hud-panel.test.ts` (move existing focused test unchanged)
- Create: `src/ui/hud/index.ts`
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Export `renderHudPanel`, `HudPanelTextElement`, `HudPanelPresentation`, and `HudPanelElements` from `./ui/hud`.

- [x] **Step 1: Move the implementation and focused test**
  Preserve implementation/test content; keep the test's relative import local to `./hud-panel`.

- [x] **Step 2: Add the public barrel**
  Re-export the renderer and its three public types, without adding behavior.

- [x] **Step 3: Update main import**
  Change `src/main.ts` from `./ui/hud-panel` to `./ui/hud`.

- [ ] **Step 4: Verify GREEN**
  Run: `npm test -- src/ui/hud/hud-panel.test.ts src/architecture/dependency-boundaries.test.ts`
  Expected: all focused tests pass.

- [ ] **Step 5: Verify the full suite and production checks**
  Run: `npm test`
  Run: `npm run typecheck`
  Run: `npm run build`
  Expected: all commands exit successfully.

- [ ] **Step 6: Check stale references**
  Search the repository for `./ui/hud-panel`, `src/ui/hud-panel`, and old test path references. Expected: no production or test references remain.

### Task 3: Review and integrate

**Files:**
- Review the complete branch diff and plan evidence.

- [ ] **Step 1: Self-review**
  Check exports, moved paths, all references, architecture assertion, and scope. Record findings and resolve all valid Critical/Important issues.

- [ ] **Step 2: Verify exact-head CI**
  Require all CI jobs to pass on the exact PR head, PR mergeable, and no valid unresolved review comments/threads.

- [ ] **Step 3: Merge**
  Merge by squash only after all gates are satisfied, then verify the merge commit and Issue #207 closure.
