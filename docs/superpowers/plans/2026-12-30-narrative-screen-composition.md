# Narrative Screen Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Opening and Dialogue DOM binding plus presentation wiring behind one small reusable UI composition API while leaving story progression and game state in `main.ts`.

**Architecture:** Add a UI composition module that receives typed DOM elements once and exposes focused render methods for Opening and Dialogue. Keep the existing panel renderers as leaf presentation components; do not introduce a generic screen framework, lifecycle container, or game-state owner.

**Tech Stack:** TypeScript, Vitest, existing DOM interfaces, Vite, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-narrative-screen-composition-design.md`

## Global Constraints

- Preserve current DOM IDs, selectors, labels, visibility timing, and event behavior.
- Keep dialogue progression, opening progression, timers, game state, and scene transitions outside UI composition.
- Do not add dependencies, React, Tailwind, a universal UI manager, or arbitrary layers.
- Preserve iPhone Safari compatibility and current visual output.
- Verify exact-head CI; do not claim local tests or physical iPhone verification without actually running them.

## Review Focus

- Missing required DOM element references must fail clearly at composition construction rather than silently dereference later.
- Null dialogue sessions must retain current hide-without-clearing behavior.
- Opening's final and non-final action labels and one-based progress must remain unchanged.
- Composition must not import game state, scene, timers, or browser globals.
- Existing DOM selectors and debug/E2E contracts must remain unchanged.

---

### Task 1: Define and test the composition contract

**Files:**
- Create: `src/ui/narrative-screen-composition.ts`
- Create: `src/ui/narrative-screen-composition.test.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Export `NarrativeScreenCompositionElements` with `opening: OpeningPanelElements` and `dialogue: DialoguePanelElements`.
- Export `createNarrativeScreenComposition(elements: NarrativeScreenCompositionElements)` returning `renderOpening(index, lines): void` and `renderDialogue(session): void`.
- The module delegates to existing `renderOpeningPanel` and `renderDialoguePanel`; it owns no state.

- [ ] **Step 1: Add tests** for delegation to Opening and Dialogue renderers, including final opening action label, progress, visible dialogue, and null-session hide behavior.
- [ ] **Step 2: Verify RED** by running `npm run test -- src/ui/narrative-screen-composition.test.ts`; expected failure because the composition module/export does not exist.
- [ ] **Step 3: Implement** the minimal composition factory in `src/ui/narrative-screen-composition.ts`.
- [ ] **Step 4: Verify GREEN** with the focused test, then run the full unit suite and typecheck.
- [ ] **Step 5: Add architecture assertion** that composition imports only the two UI panel modules and does not import game state, Three.js, or browser globals.

### Task 2: Wire the composition in main

**Files:**
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

- [ ] **Step 1: Add a failing architecture test** that main imports the composition module and does not call the leaf Opening/Dialogue renderers directly.
- [ ] **Step 2: Verify RED** with the focused architecture test.
- [ ] **Step 3: Create one composition instance** from the existing DOM references and replace direct calls with `narrativeScreens.renderOpening(...)` / `narrativeScreens.renderDialogue(...)`.
- [ ] **Step 4: Keep** `openingIndex`, `openingTransitioning`, `activeDialogue`, `beginDialogue`, `advanceDialogue`, timers, visibility and scene changes in `main.ts`.
- [ ] **Step 5: Verify GREEN** with focused tests, full unit suite, typecheck, production build, Chromium and WebKit E2E.

### Task 3: Review and delivery

- [ ] Review complete diff for behavior, import direction, dead code, selector/debug compatibility, and accidental scope expansion.
- [ ] Independently validate all review findings; repeat until zero valid unresolved findings.
- [ ] Record whether review was self-review or independent reviewer review.
- [ ] Confirm exact-head CI success and mergeability before merge.
- [ ] Update Issue #196 and parent Issue #125 with the result.
