# Chapter HUD Objective Text Wiring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Route the chapter HUD objective text through the existing Chapter Interaction query instead of duplicating the authored strings in `main.ts`.

**Architecture:** Reuse `getChapterObjective` from the public Chapter Interaction entry. Keep chapter-stage state and all HUD/scene rendering in `updateHud()`; replace only the string-array lookup.

**Tech Stack:** TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-objective-text-design.md`

## Global Constraints

- Preserve all nine authored Japanese strings byte-for-byte and in stage order.
- Preserve array-index runtime behavior: negative, fractional and out-of-range stage values return `undefined`; do not add fallback text.
- Keep `guidanceMessages` separate and unchanged.
- Keep state, chapter progression, HUD rendering, DOM, scene visibility and markers in `main.ts`.
- Use a non-null assertion only at the typed HUD boundary; it changes no runtime value.
- Add no dependency, registry, or generic objective framework.

## Review Focus

- Stages 0–8 return the exact currently rendered text.
- Stage 4 retains `謁見する` and does not reuse the distinct guidance message.
- Invalid indexes remain `undefined` at runtime; no fallback text is invented.
- Only the objective expression changes in `updateHud()`.
- Other HUD fields and scene visibility/progression statements remain unchanged.

---

### Task 1: Reconfirm the existing RED/GREEN contract

**Files:**
- Verify: `src/app/world/chapter-interaction/chapter-objective.test.ts`
- Verify: `src/app/world/chapter-interaction/index.ts`

- [ ] Confirm tests cover all nine strings and invalid index results through the public entry.
- [ ] Confirm `getChapterObjective` is exported from the public Chapter Interaction entry.
- [ ] Reuse the verified RED/GREEN contract from PR #370; do not duplicate tests with fragile source matching.

### Task 2: Wire the HUD call site

**Files:**
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `getChapterObjective(chapterStage: number): string | undefined` from `./app/world/chapter-interaction`.
- Retains: `state.chapterStage`, `renderHudPanel`, all other `updateHud()` side effects.

- [ ] Add `getChapterObjective` to the existing Chapter Interaction public-entry import.
- [ ] Replace only the nine-string local array expression with `getChapterObjective(state.chapterStage)!`.
- [ ] Keep all other `updateHud()` properties and statements unchanged.
- [ ] Run focused objective tests, full unit suite, typecheck and production build through exact-HEAD CI.
- [ ] Verify same-HEAD Cloudflare Preview, review threads and mergeability before merge.
- [ ] Update Issue #377 with implementation and verification evidence.
