# Chapter Interaction Prompt Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract the NPC interaction prompt priority into the existing Chapter Interaction feature without changing prompt behavior.

**Architecture:** Add one pure query function beside `resolveChapterInteraction`, reuse the current nearby flag type, export through the existing public entry and replace only the label conditional in `main.ts`.

**Tech Stack:** TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-interaction-prompt-design.md`

## Global Constraints

- Preserve priority: elder → Rize → king → Gran → nearest resident → generic fallback.
- Preserve exact strings: `村長と話す`, `リゼと話す`, `王に謁見する`, `グランと話す`, `${residentName}と話す`, `調べる`.
- Do not move DOM, Three.js, proximity calculations or nearest-resident lookup into the feature.
- Do not change stage gates or distance thresholds at the caller.
- No new dependencies, registries, classes or services.
- RED checkpoint changes tests/docs only; defer production integration until the overlapping `main.ts` PRs have integrated.

## Review Focus

- Multiple named targets true at once must retain the exact priority order.
- Named prompts must take precedence over a resident prompt.
- An empty resident name remains distinct from no resident (the caller supplies null for absence).
- A missing resident returns the generic prompt.
- Integration must preserve the current named-target stage gates and distance comparisons.

---

### Task 1: RED contract

**Files:**
- Create: `src/app/world/chapter-interaction/interaction-prompt.test.ts`
- Existing entry: `src/app/world/chapter-interaction/index.ts` (the function export is intentionally absent in this checkpoint)

**Interfaces:**
- Consumes: the existing public Chapter Interaction entry.
- Produces: a verified failing contract for `resolveInteractionPrompt({ nearby, residentName })`.

- [ ] **Step 1: Write failing tests**
  - Test the elder branch and its priority over all other nearby flags and a resident.
  - Test Rize, king and Gran branches plus priority between named targets.
  - Test resident fallback and generic fallback.
- [ ] **Step 2: Verify RED**
  - Run exact-head CI.
  - Expected: TS2305 for the missing named export; existing Chapter Interaction tests stay green.
- [ ] **Step 3: Commit design, plan and test-only RED**
  - No production source or shared entry file changes.

### Task 2: GREEN pure helper and integration

**Precondition:** Concurrent `main.ts` DDD PRs have integrated so this branch can be synchronized without overlapping composition-root edits.

**Files:**
- Create: `src/app/world/chapter-interaction/interaction-prompt.ts`
- Modify: `src/app/world/chapter-interaction/index.ts`
- Modify: `src/main.ts`
- Test: `src/app/world/chapter-interaction/interaction-prompt.test.ts`

**Interfaces:**
- Produces: `resolveInteractionPrompt(input: InteractionPromptInput): string`.
- Consumes: the nearby booleans and resident name already calculated in `updateInteractLabel()`.

- [ ] **Step 1: Implement the pure priority function**
  - Return exact existing strings, in the current conditional order.
  - Reuse `Pick<ChapterInteractionNearby, 'elder' | 'rize' | 'king' | 'gran'>`.
- [ ] **Step 2: Export through the existing public entry**
  - Export the function and input type from `chapter-interaction/index.ts`.
- [ ] **Step 3: Integrate the call site**
  - Replace only the nested prompt conditional in `updateInteractLabel()`.
  - Keep distance reads, stage checks, resident lookup and DOM assignment unchanged.
- [ ] **Step 4: Verify GREEN**
  - Run the focused prompt tests, existing Chapter Interaction tests, all unit tests, typecheck and production build.
  - Run exact-head CI and compare the output strings/priority with the old conditional.
- [ ] **Step 5: Update Issue #125**
  - Record the new feature entry and verification results.
