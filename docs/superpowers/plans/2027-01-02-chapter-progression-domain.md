# Chapter Progression — Game Story Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move pure chapter progression rules and authored story outcomes into a dedicated Game Story domain feature without changing runtime behavior.

**Architecture:** The Game Story feature owns stage decisions, battle-victory outcomes, chapter objectives and authored dialogue. The application feature retains HUD interaction-prompt selection; `src/main.ts` remains the composition root that applies domain decisions to runtime/UI effects.

**Tech Stack:** TypeScript, Vitest, existing Game Dialogue types.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-progression-domain-design.md`

## Global Constraints

- Preserve all existing story dialogue, guidance and objective text exactly.
- Preserve all existing stage transitions and state patches exactly.
- Preserve chapter-specific interaction precedence over resident fallback.
- Keep interaction prompt label selection in `src/app/world/chapter-interaction`.
- Game Story must not import from `src/app`, Three.js, DOM or browser APIs.
- No new generic quest framework or event bus.
- TDD is mandatory: observe RED before production implementation.

## Review Focus

- Unknown and out-of-range chapter stages retain the existing fallback behavior.
- Missing resident name/dialogue retain the existing default speaker and text.
- A resident nearby must not override a chapter-specific target decision.
- Party-trial and forest battle outcomes retain their distinct result shapes and resource patches.
- The application prompt priority remains stable when multiple targets are nearby.

---

### Task 1: Establish the Game Story public contract (RED)

**Files:**
- Create: `src/game/story/chapter-progression.test.ts`
- Create: `src/game/story/index.ts` only after RED
- Create: `src/game/story/chapter-progression.ts` only after RED

**Interfaces:**
- `resolveChapterInteraction(input: ChapterInteractionInput): ChapterInteractionDecision`
- `resolveChapterBattleVictory(purpose: BattleVictoryPurpose): ChapterBattleVictoryOutcome`
- `getChapterObjective(chapterStage: number): string | undefined`

- [ ] Add tests importing the three functions from `./index`.
- [ ] Cover stage-specific decision precedence, resident fallback, stage guidance, battle victory outcomes and objective text.
- [ ] Run `npm test -- src/game/story/chapter-progression.test.ts`.
- [ ] Confirm RED is specifically the missing Game Story public API, not a setup error.

### Task 2: Move pure story rules into Game Story (GREEN)

**Files:**
- Create: `src/game/story/chapter-progression.ts`
- Modify: `src/game/story/index.ts`
- Test: `src/game/story/chapter-progression.test.ts`

**Interfaces:**
- Reuse the exact input/output type names from the design.
- Import only `DialogueLine` from `src/game/dialogue`.

- [ ] Move chapter decision, battle-victory and objective/guidance policy into `chapter-progression.ts`.
- [ ] Preserve all authored text and state patches byte-for-byte.
- [ ] Export the public functions and types from `src/game/story/index.ts`.
- [ ] Run the focused Game Story tests and confirm GREEN.

### Task 3: Keep presentation policy in the application layer

**Files:**
- Create: `src/app/world/chapter-interaction/interaction-prompt.ts`
- Modify: `src/app/world/chapter-interaction/index.ts`
- Modify: `src/app/world/chapter-interaction/interaction-prompt.test.ts`
- Move/adapt: existing `chapter-battle-victory.test.ts`, `chapter-objective.test.ts`, `resolve.test.ts` into Game Story tests or remove duplicates after coverage is preserved.

**Interfaces:**
- `resolveInteractionPrompt(input: InteractionPromptInput): string`
- `InteractionPromptInput` retains the existing nearby-target and resident-name fields.

- [ ] Keep prompt resolution in the app feature with unchanged priority and labels.
- [ ] Ensure app feature index exports prompt policy only.
- [ ] Ensure existing prompt tests import from the app feature public entry point.
- [ ] Run prompt tests and confirm GREEN.

### Task 4: Update the composition root

**Files:**
- Modify: `src/main.ts`

- [ ] Import `resolveChapterInteraction`, `resolveChapterBattleVictory` and `getChapterObjective` from `./game/story`.
- [ ] Import `resolveInteractionPrompt` from `./app/world/chapter-interaction`.
- [ ] Preserve runtime command handling and UI effects without changing behavior.
- [ ] Run focused story and prompt tests, typecheck and architecture checks.

### Task 5: Verify and review

- [ ] Run full unit tests, typecheck and production build.
- [ ] Run architecture checks and exact-head GitHub Actions.
- [ ] Inspect the full diff for accidental authored-text or state-patch changes.
- [ ] Review Critical / Important / Minor, validate all PR comments and resolve valid fixed threads.
- [ ] Keep PR draft until required CI and Cloudflare Preview checks pass.
- [ ] Create PR with `Closes #404` and include design/plan paths and RED evidence.
