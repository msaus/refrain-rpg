# HUD Panel UI Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract only HP, MP, memory, and objective DOM rendering from `updateHud()` into a focused UI module.

**Architecture:** `src/ui/hud-panel.ts` accepts already-computed presentation strings and typed text elements. `src/main.ts` retains objective selection, interaction labels, marker visibility, character visibility, and all game/world coordination.

**Tech Stack:** TypeScript, Vitest, existing Vite/Turborepo CI.

**Spec:** `docs/superpowers/specs/2026-12-29-hud-panel-ui-boundary-design.md`

## Global Constraints
- Preserve HP/MP/memory values, all Japanese objective strings, DOM IDs, and update timing exactly.
- Do not move interaction proximity, marker visibility, character/world visibility, or game-state logic into UI.
- Do not change CSS/HTML, gameplay, assets, Tailwind, dependencies, or save behavior.
- Keep the UI module free of game-state and Three.js imports.
- Implement only after PR #185 is integrated; use a dedicated issue-linked branch and Draft PR.
- No local test claims without a local checkout; exact-head GitHub CI is required.

## Review Focus
- Numeric values retain the same string conversion for HP, MP, and memory.
- Objective copy remains byte-for-byte identical for every existing chapter stage.
- Missing or unexpected stage values are not silently given new fallback behavior.
- Text elements with initially null `textContent` remain supported by the element contract.
- `updateInteractLabel()`, marker visibility, and character/world visibility remain in the composition owner and execute on every existing update.

---

### Task 1: Define and verify the HUD panel contract

**Files:**
- Create: `src/ui/hud-panel.test.ts`
- Create later: `src/ui/hud-panel.ts`

**Interfaces:**
- Produces: `HudPanelPresentation`, `HudPanelElements`, and `renderHudPanel(presentation, elements): void`.

- [ ] **Step 1: Write failing tests** for rendering HP, MP, memory, and objective into their corresponding elements; assert all four fields.
- [ ] **Step 2: Run the exact-head CI typecheck/unit job** and confirm the expected missing-module or missing-export RED without unrelated failures.
- [ ] **Step 3: Implement the minimal UI module** with readonly string presentation fields, a `textContent: string | null` element contract, and direct assignments only.
- [ ] **Step 4: Verify GREEN** with exact-head CI typecheck, unit tests, and production build.

### Task 2: Delegate the existing HUD text rendering

**Files:**
- Modify: `src/main.ts`
- Test: `src/ui/hud-panel.test.ts`

**Interfaces:**
- Consumes: `renderHudPanel` from `./ui/hud-panel`.
- `updateHud()` builds the same four presentation strings and passes the existing DOM elements to the UI module.

- [ ] **Step 1: Replace only the four direct text assignments** in `updateHud()` with `renderHudPanel`.
- [ ] **Step 2: Keep objective selection, `updateInteractLabel()`, `forestMarker`, `ruinMarker`, and character/world visibility statements unchanged and in their existing order.**
- [ ] **Step 3: Search all references and direct writes** to confirm no duplicate or obsolete HUD renderer remains.
- [ ] **Step 4: Run verification**: typecheck, complete unit suite, production build, relevant Chromium and WebKit E2E, gallery visual review, and Cloudflare Workers build.
- [ ] **Step 5: Self-review** the diff against the spec; independently validate any review findings and keep the PR Draft until all gates pass.
