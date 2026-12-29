# Reusable Narrative Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make opening and dialogue screens share one reusable, presentation-only narrative panel renderer that event/cutscene screens can also use.

**Architecture:** Add a small `src/ui/narrative-panel.ts` renderer and keep `opening-panel.ts` and `dialogue-panel.ts` as screen-specific adapters. The shared renderer receives already-formatted strings and typed element references; it owns no game state or DOM lookup.

**Tech Stack:** TypeScript, Vitest, existing Vite/Turborepo GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-29-reusable-narrative-panel-design.md`

## Global Constraints

- Preserve existing Japanese copy, DOM IDs, CSS, and screen behavior.
- Keep story/session state, progression, input, transitions, timers, and scene orchestration outside UI.
- The shared renderer must not import game/domain or Three.js modules.
- Do not add dependencies, React, a universal screen framework, or a UI-wide barrel.
- Keep HUD extraction separate under Issue #182.
- Use exact-head GitHub CI; do not claim local verification without a local checkout.

## Review Focus

- Null dialogue content hides the panel without clearing previously rendered text.
- A content object without optional progress/action labels does not clear or corrupt optional elements.
- An adapter always supplies valid current-line data; invalid indices must not be silently hidden by new fallback behavior.
- Opening's final action label remains `時代を越える`, and non-final label remains `次へ　▼`.
- Dialogue panel visibility changes only after content is rendered, matching current behavior.

---

### Task 1: Add and verify the shared narrative renderer

**Files:**
- Create: `src/ui/narrative-panel.test.ts`
- Create later: `src/ui/narrative-panel.ts`

**Interfaces:**
- Produces `NarrativePanelContent`, `NarrativePanelElements`, and `renderNarrativePanel(content, elements): void`.
- `NarrativePanelContent` has readonly `speaker` and `text` strings, plus optional `progressLabel` and `actionLabel`.
- `NarrativePanelElements` has readonly speaker/text text elements, optional progress/action-label text elements, and optional `panel: { hidden: boolean }`.

- [ ] **Step 1: Write failing tests** for rendering speaker/text/progress/action labels and showing an optional panel; for null content, assert the optional panel is hidden and prior text is unchanged; for omitted optional labels, assert optional elements are untouched.
- [ ] **Step 2: Run exact-head CI typecheck/unit tests** and confirm the expected missing-module/export RED without unrelated failures.
- [ ] **Step 3: Implement the minimal shared renderer** with direct assignments only; render all supplied text before setting `panel.hidden = false`.
- [ ] **Step 4: Verify GREEN** with exact-head typecheck, unit tests, and production build.

### Task 2: Adapt opening and dialogue to the shared renderer

**Files:**
- Modify: `src/ui/opening-panel.ts`
- Modify: `src/ui/dialogue-panel.ts`
- Test: `src/ui/opening-panel.test.ts`
- Test: `src/ui/dialogue-panel.test.ts`

**Interfaces:**
- Opening adapter consumes `renderNarrativePanel`, maps its existing line/index to speaker/text/progressLabel/actionLabel, and maps `nextButton` to the shared action-label element.
- Dialogue adapter consumes `renderNarrativePanel`, maps the active `DialogueSession` line and one-based progress, and passes its panel element for visibility behavior.
- Existing exported adapter function names and element contracts remain stable.

- [ ] **Step 1: Add/adjust adapter tests** to preserve the existing opening final/non-final labels and dialogue active/null-session behavior.
- [ ] **Step 2: Run exact-head CI typecheck/unit tests** and inspect any failures before implementation changes.
- [ ] **Step 3: Replace duplicated assignments** in both adapters with calls to `renderNarrativePanel`; do not move state or DOM lookup into the shared module.
- [ ] **Step 4: Search references and inspect the full diff** to ensure both adapters use the shared renderer and no old duplicate presentation logic remains.
- [ ] **Step 5: Run exact-head verification**: typecheck, complete unit suite, production build, Chromium and WebKit E2E, character gallery visual-review jobs, and Cloudflare Workers preview build.
- [ ] **Step 6: Self-review and request code review**; independently validate findings and keep the PR Draft until all required checks pass and valid unresolved findings are zero.
