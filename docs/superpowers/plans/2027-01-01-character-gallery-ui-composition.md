# Character Gallery UI Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve the character gallery panel's existing DOM elements once in an app composition factory and keep `main.ts` focused on state derivation.

**Architecture:** `src/app/composition/create-character-gallery-ui.ts` will collect the current DOM references and return the existing `CharacterGalleryPanelElements` interface. `main.ts` will create the composition once and pass it to the existing pure renderer; game state and event handlers remain in main.

**Tech Stack:** TypeScript, Three.js app, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-character-gallery-ui-composition-design.md`

## Global Constraints
- Preserve exact selectors, DOM IDs, text, order, and accessibility attributes.
- Do not move the existing renderer or game/animation state derivation.
- Do not change HTML/CSS, camera, scene, assets, or Three.js lifecycle.
- No local test execution claims; exact-head CI is the verification gate.

## Review Focus
- Missing required element: factory throws a descriptive error at composition time; add a missing-element test.
- Empty button group: preserve empty arrays without throwing; add an empty-group test.
- Missing data attribute: fail descriptively instead of returning an invalid empty ID; add a malformed-button test.
- DOM order: preserve querySelectorAll order; assert mapped values in exact order.
- Repeated refresh: main uses one composition object; architecture test ensures selectors are not queried inside updateGalleryStatus.

---

### Task 1: Add the composition factory contract tests (RED)

**Files:**
- Create: `src/app/composition/create-character-gallery-ui.test.ts`
- Create: `src/app/composition/create-character-gallery-ui.ts` only after RED is confirmed.

**Interfaces:**
- Produces: `createCharacterGalleryUiComposition(root?: CharacterGalleryUiCompositionRoot): CharacterGalleryPanelElements`.

- [ ] **Step 1: Write failing tests** for the exact three selector groups, data-attribute mapping, and order; required scalar element lookup; empty groups; and malformed data attributes.
- [ ] **Step 2: Verify RED** with the expected missing-module failure on a test-only commit and exact-head CI.
- [ ] **Step 3: Implement the factory** using the existing `CharacterGalleryPanelElements` type and the narrowest practical root interface.
- [ ] **Step 4: Verify GREEN** with focused tests, then typecheck/unit/build in CI.

### Task 2: Integrate once in main and enforce the boundary

**Files:**
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

- [ ] **Step 1: Create the composition once** beside the existing `createGameUiComposition()` call.
- [ ] **Step 2: Replace per-refresh DOM queries** in `updateGalleryStatus()` with the returned `CharacterGalleryPanelElements`.
- [ ] **Step 3: Add an architecture assertion** that the factory is imported by main and the selectors are not queried inside `updateGalleryStatus()`.
- [ ] **Step 4: Verify** all current renderer contract tests, typecheck, unit tests, production build, relevant E2E, and asset validation.

### Task 3: Review, PR and merge gate

- [ ] Inspect all references and the complete diff, including HTML, renderer tests, architecture tests and selectors.
- [ ] Self-review with Critical / Important / Minor counts; validate every finding.
- [ ] Create a Draft PR with `Closes #258` and `Refs #125`.
- [ ] Resolve all review threads and wait for all exact-head required CI checks to pass.
- [ ] Update Issue #125 and verify the merge SHA and main CI after merge.
