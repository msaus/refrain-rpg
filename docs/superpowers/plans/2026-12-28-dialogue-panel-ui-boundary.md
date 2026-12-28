# Dialogue Panel UI Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Move dialogue panel DOM rendering out of `src/main.ts` into `src/ui/dialogue-panel.ts` without changing dialogue state or behavior.

**Architecture:** A pure UI renderer accepts the current Dialogue session and explicit element references. Main remains the composition owner for active session, progression, and `state.dialogueOpen`.

**Tech Stack:** TypeScript, Vitest, existing Vite/Playwright pipeline.

**Spec:** `docs/superpowers/specs/2026-12-28-dialogue-panel-ui-boundary-design.md`

## Gate
- Base branch is `main` at `361d612edda46a3d9006a122427143e076327c44`.
- Gate satisfied: main push CI passed all six jobs for this exact SHA, and the user confirmed its Cloudflare production deployment succeeded.

## Global Constraints
- Preserve all four dialogue DOM IDs and the existing `hidden`, speaker, text, and progress behavior.
- For a null session, only hide the panel; do not clear existing text fields.
- Keep `activeDialogue`, `showDialogue`, `advanceDialogueView`, `state.dialogueOpen`, interaction routing, debug, save/load, and movement gating unchanged.
- No HTML/CSS/accessibility/mobile layout changes or new dependencies.
- No local-test claims without a local checkout; exact-head GitHub CI is the verification source.

## Files
- Create: `src/ui/dialogue-panel.ts`
- Create: `src/ui/dialogue-panel.test.ts`
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`
- Modify: this plan's checklist as work completes.

## Task 1: Extract the renderer

**API**
- `DialoguePanelElements` has:
  - `panel: { hidden: boolean }`
  - `speaker: { textContent: string | null }`
  - `text: { textContent: string | null }`
  - `progress: { textContent: string | null }`
- `renderDialoguePanel(session: DialogueSession | null, elements: DialoguePanelElements): void`
- Main passes the four existing elements to the renderer and continues to set `state.dialogueOpen`.

- [x] **Step 1: Add failing tests first.** Test that null hides the panel without clearing previous text, and an active session displays the selected speaker/text/progress and unhides the panel.
- [x] **Step 2: Verify RED in exact-head CI.** Failure must be specifically the missing UI module/export, not a test setup error.
- [x] **Step 3: Implement the structural interface and renderer.** No `document` or `window` access in the module.
- [x] **Step 4: Update main.ts.** Replace only the four DOM writes in `renderDialogue()`; leave session/progression and `dialogueOpen` ownership in main.
- [x] **Step 5: Add architecture assertion.** Confirm main imports `./ui/dialogue-panel` and no longer writes directly to `dialogue-speaker`, `dialogue-text`, or `dialogue-progress`.
- [ ] **Step 6: Search all references.** Verify `activeDialogue`, save/load, debug, interaction, movement gating, E2E selectors, HTML IDs, CSS, and click handlers are unchanged.
- [ ] **Step 7: Verify.** Run typecheck, full unit suite, production build, both Chromium Desktop shards, WebKit Mobile, seven-character visual review, and exact-head Workers preview.
- [ ] **Step 8: Self-review.** Review the whole slice against this design; record self-review only if no independent reviewer tool exists.
- [ ] **Step 9: Open a Draft PR.** Include `Closes #146`; keep it Draft until exact-head checks and preview pass.

## Delivery
After exact-head PR CI and Workers preview pass, mark ready, verify mergeability/head SHA, squash merge, then verify main push CI and Cloudflare production deployment. Physical iPhone Safari is not claimed.
