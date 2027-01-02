# Game Dialogue Session Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move active dialogue-session lifecycle ownership from App Narrative into the Game Dialogue domain without changing behavior or public method semantics.

**Architecture:** Game Dialogue will own the `DialogueSession` type, pure begin/advance functions, and `DialogueSessionController` in one dependency-free module. The existing `src/game/dialogue/index.ts` remains the public feature entry point; `main.ts` consumes the controller through that entry point, while UI and browser behavior remain in App/UI.

**Tech Stack:** TypeScript, Vitest, GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2027-01-02-dialogue-session-domain-design.md`

## Global Constraints

- Preserve all existing DialogueSessionController methods, return values, and lifecycle behavior.
- Do not add browser, UI, Three.js, DOM, storage, or input dependencies to Game Dialogue.
- Do not retain the old App Narrative implementation or a forwarding facade.
- Keep `src/game/dialogue/index.ts` as the public import path.

## Review Focus

- Empty line arrays must remain inactive and return `null`.
- Caller mutation after start must not mutate the copied active dialogue lines.
- Advancing the final line must clear active state; a subsequent advance returns `null`.
- Clearing an active or already inactive session must remain safe and idempotent.
- Public consumers must not deep-import the new module or retain an App Narrative import.

---

### Task 1: Pin the Game Dialogue public API with a failing test

**Files:**
- Create: `src/game/dialogue/dialogue-session.test.ts`

**Interfaces:**
- Consumes: `DialogueSessionController` imported from `./index`.
- Produces: four behavioral tests for copied start, empty start, final-line completion, and clear/inactive behavior.

- [ ] **Step 1: Add the test first**
  - Test names: `starts a copied session at the first line`, `keeps an empty dialogue inactive`, `advances one line and becomes inactive after the final line`, `clears an active session when the game is loaded`.
  - Assert `current.index === 0`, source-line mutation does not change copied text, `isActive` reflects state, final advance returns `null`, and `clear()` leaves subsequent advance inactive.

- [ ] **Step 2: Verify RED**
  - Run the focused Game Dialogue test / typecheck through the PR workflow.
  - Expected failure: `DialogueSessionController` is not exported from `src/game/dialogue/index.ts` (TS2305 / missing named export), not a test setup error.

### Task 2: Move lifecycle ownership into Game Dialogue

**Files:**
- Create: `src/game/dialogue/dialogue-session.ts`
- Modify: `src/game/dialogue/index.ts`
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`
- Delete: `src/app/narrative/dialogue-session/dialogue-session.ts`
- Delete: `src/app/narrative/dialogue-session/index.ts`
- Delete: `src/app/narrative/dialogue-session/dialogue-session.test.ts`

**Interfaces:**
- Produces: `DialogueSessionController`, `DialogueSession`, `beginDialogue(lines)`, and `advanceDialogue(session)` exported from `src/game/dialogue/index.ts`.
- `main.ts` imports `DialogueSessionController` from `./game/dialogue`.

- [ ] **Step 1: Move the existing pure session implementation**
  - Put `DialogueSession`, `beginDialogue`, `advanceDialogue`, and `DialogueSessionController` into `dialogue-session.ts`.
  - Preserve the implementation semantics and copy behavior; add no additional validation or state transitions.

- [ ] **Step 2: Publish the domain API**
  - Re-export the session type and functions from `src/game/dialogue/index.ts`.
  - Preserve existing exports for `DialogueLine` and `OPENING_DIALOGUE_LINES`.

- [ ] **Step 3: Rewire composition and architecture boundaries**
  - Import `DialogueSessionController` from `./game/dialogue` in `main.ts`.
  - Add `src/game/dialogue/dialogue-session.ts` to `pureModulePaths`.
  - Remove the App Narrative dialogue-session feature entrypoint and replace its architecture routing assertion with one requiring the Game Dialogue public entry point.
  - Keep the Game Dialogue feature entrypoint and all other architecture registrations unchanged.

- [ ] **Step 4: Remove the duplicate App owner**
  - Delete the old App Narrative controller, barrel, and test.
  - Keep the moved behavioral tests in Game Dialogue, still importing through `./index`.

- [ ] **Step 5: Verify GREEN**
  - Run: `npm test -- src/game/dialogue src/architecture/dependency-boundaries.test.ts`
  - Run: `npm test`
  - Run: `npm run typecheck`
  - Run: `npm run build`
  - Expected: all commands succeed; no old App Narrative controller remains; the Game Dialogue module has no forbidden runtime dependencies.

### Task 3: Review and exact-head verification

**Files:** all files from Task 2.

- [ ] **Step 1:** Review the complete diff for API compatibility, single ownership, public-entry imports, and pure-module constraints.
- [ ] **Step 2:** Inspect all PR comments and review threads; correct valid Critical / Important / Minor findings and resolve fixed threads.
- [ ] **Step 3:** Verify exact-head CI, all E2E and visual-review groups, and Cloudflare Preview.
- [ ] **Step 4:** Update Issue #418 with RED/GREEN SHAs, exact CI results, and review status; update the PR body with the design/plan paths and Issue #418.
