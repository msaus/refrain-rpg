# Chapter HUD Objective Text Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:executing-plans or superpowers:subagent-driven-development. Establish and verify RED before production implementation.

**Goal:** Give the authored HUD objective strings an owner inside the existing Chapter Interaction feature.

**Architecture:** Add one pure stage-indexed query beside the existing Chapter Interaction helpers, export through its public entry, and later replace only the inline lookup in `main.ts`.

**Tech Stack:** TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-objective-text-design.md`

## Global Constraints

- Preserve all nine strings byte-for-byte and their current stage order.
- Keep invalid indexes returning `undefined`, as the current array lookup does.
- Do not reuse or change the distinct `guidanceMessages`.
- Keep HUD rendering, state, DOM and chapter progression in `main.ts`.
- No dependencies or generic objective registry.
- RED checkpoint changes tests/docs only.

## Review Focus

- Stage 4's "謁見する" text must remain different from the king guidance message.
- The array's 0–8 mapping must not shift.
- Negative, fractional and out-of-range indices should not invent fallback text.
- `main.ts` integration must be limited to the objective expression.

---

### Task 1: RED contract

**Files:**
- Create: `src/app/world/chapter-interaction/chapter-objective.test.ts`
- Existing entry: `src/app/world/chapter-interaction/index.ts` (export intentionally absent).

- [ ] Test exact strings for stages 0–8.
- [ ] Test undefined for -1, 9 and a fractional stage value.
- [ ] Run exact-head CI and confirm only TS2305 for missing export.
- [ ] Commit the design, plan and test-only checkpoint.

### Task 2: GREEN pure feature helper

**Files:**
- Modify: `src/app/world/chapter-interaction/chapter-interaction.ts`
- Modify: `src/app/world/chapter-interaction/index.ts`
- Test: `src/app/world/chapter-interaction/chapter-objective.test.ts`

- [ ] Add the immutable stage-indexed objective text list.
- [ ] Implement `getChapterObjective(chapterStage)` with exact array index semantics.
- [ ] Export function through the public entry.
- [ ] Run focused tests, typecheck, complete unit suite and production build.

### Task 3: Application integration

**Precondition:** In-flight `main.ts` branches integrate.

- [ ] Import the public query and replace only the inline objective array expression.
- [ ] Keep `renderHudPanel` and all other updateHud responsibilities unchanged.
- [ ] Run exact-head CI and same-HEAD Cloudflare Preview.
- [ ] Update Issue #125.

### Task 4: Review and integration gates

- [ ] Self-review Critical / Important / Minor findings; record self-review honestly if no third-party reviewer is available.
- [ ] Resolve valid review threads.
- [ ] Keep Draft until exact-head CI, Preview and mergeability are confirmed.
