# Opening Dialogue Content Ownership Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the six fixed opening-story lines behind the existing game Dialogue entry without changing story content or opening behavior.

**Architecture:** Add a readonly `OPENING_DIALOGUE_LINES` constant under `src/game/dialogue/`, reuse the existing `DialogueLine` type, export through the current Dialogue barrel and update only the `main.ts` data import/reference.

**Tech Stack:** TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-opening-dialogue-content-design.md`

## Global Constraints

- Preserve all six existing speaker/text pairs exactly and in the same order.
- Keep opening index/transition state, the 900 ms timer and DOM/scene changes in `main.ts`.
- Keep narrative UI presentation unchanged.
- Add no dependencies, services, state machine or content registry.
- RED checkpoint modifies only the new test and documentation; defer `main.ts` integration until the in-flight composition-root PRs have integrated.

## Review Focus

- Empty or shortened data must not silently replace the six-line authored sequence.
- Speaker names and Japanese punctuation must remain exact.
- The exported data must be readonly to prevent screen code from mutating shared story content.
- UI presentation must remain independent of the Dialogue data owner.
- The opening warp sequence and transition delay must remain unchanged.

---

### Task 1: RED contract

**Files:**
- Create: `src/game/dialogue/opening-lines.test.ts`
- Existing public entry: `src/game/dialogue/index.ts` (the named export is intentionally absent in this checkpoint)

**Interfaces:**
- Consumes: the existing public Dialogue entry.
- Produces: a verified failing contract for `OPENING_DIALOGUE_LINES`.

- [ ] **Step 1: Write failing tests**
  - Assert the six expected speaker names and their order.
  - Assert all six exact Japanese text values and order.
- [ ] **Step 2: Verify RED**
  - Run exact-head CI.
  - Expected: TS2305 for the missing named export; existing Dialogue tests remain green.
- [ ] **Step 3: Commit design, plan and test-only RED**
  - Do not change production source or the public barrel in this checkpoint.

### Task 2: GREEN feature data and integration

**Precondition:** Concurrent `main.ts` DDD PRs integrate before touching the shared composition root.

**Files:**
- Create: `src/game/dialogue/opening-lines.ts`
- Modify: `src/game/dialogue/index.ts`
- Modify: `src/main.ts`
- Test: `src/game/dialogue/opening-lines.test.ts`

**Interfaces:**
- Produces: `OPENING_DIALOGUE_LINES: readonly DialogueLine[]`.
- Consumes: the existing `narrativeScreens.renderOpening(index, lines)` API.

- [ ] **Step 1: Add the exact immutable data**
  - Copy the six current `openingLines` records byte-for-byte and type them as readonly `DialogueLine[]`.
- [ ] **Step 2: Export from Dialogue**
  - Re-export `OPENING_DIALOGUE_LINES` from `src/game/dialogue/index.ts`.
- [ ] **Step 3: Integrate the application root**
  - Import `OPENING_DIALOGUE_LINES` from `./game/dialogue`.
  - Remove only the local inline `openingLines` array and pass the imported constant to `renderOpening`.
  - Keep every opening state variable, timer, visibility mutation, position mutation and dialogue transition unchanged.
- [ ] **Step 4: Verify GREEN**
  - Run focused Dialogue tests, all unit tests, typecheck and production build.
  - Run exact-head CI.
- [ ] **Step 5: Update Issue #125**
  - Record the new Dialogue content ownership boundary and exact verification results.
