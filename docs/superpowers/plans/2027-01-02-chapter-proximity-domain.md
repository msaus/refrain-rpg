# Chapter Proximity — Game Story Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the chapter interaction distance thresholds and stage-specific target gates into pure Game Story rules without changing runtime behavior.

**Architecture:** `src/game/story/chapter-proximity.ts` owns the thresholds, strict distance comparison and stage-gated `ChapterInteractionNearby` result. `src/main.ts` remains the Three.js adapter and keeps all runtime effects and HUD prompt presentation.

**Tech Stack:** TypeScript, Vitest, existing Game Story public entry point, Three.js only in `src/main.ts`.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-proximity-domain-design.md`

## Global Constraints

- Preserve exact thresholds: 3.8, 4.2, 4.5 and 5.
- Preserve strict less-than semantics; equality is not nearby.
- Preserve chapter target gates: Elder 0, Forest 1, Ruins 2, Rize 3, King 4, Gran 5, Portal 6 or 7.
- Preserve the Elder HUD prompt exception: distance-only at every stage, while Elder story event is stage 0 only.
- Keep coordinate reads, resident search, UI and runtime effects out of Game Story.
- Game Story must not import from `src/app`, Three.js, DOM or browser APIs.
- No change to story text, prompt copy, state shape or world geometry.

## Review Focus

- A target exactly at its threshold remains outside the interaction radius.
- Inactive chapter targets remain false even when their distance is zero.
- Portal is enabled at both stages 6 and 7 and disabled at other stages.
- Elder HUD visibility remains distance-only even when the chapter-stage event gate is false.
- Unknown chapter stages return no active story targets.

---

### Task 1: Establish the Game Story proximity contract (RED)

**Files:**
- Create: `src/game/story/chapter-proximity.test.ts`
- Modify later: `src/game/story/index.ts`

**Interfaces:**
- `CHAPTER_PROXIMITY_THRESHOLDS`
- `isWithinChapterProximity(target, distance): boolean`
- `resolveChapterProximity({ chapterStage, distances }): ChapterInteractionNearby`
- `ChapterProximityTarget`, `ChapterProximityDistances`

- [ ] Add tests importing the new API from `./index`.
- [ ] Assert strict threshold behavior just below, exactly at, and just above each target threshold.
- [ ] Assert the complete stage-to-target mapping, including portal stages 6 and 7.
- [ ] Assert unknown stages return all-false targets.
- [ ] Assert Elder's raw distance check remains available independently of the stage-0 event gate.
- [ ] Run `npm test -- src/game/story/chapter-proximity.test.ts` and confirm RED is specifically the missing Game Story exports.

### Task 2: Implement pure proximity policy (GREEN)

**Files:**
- Create: `src/game/story/chapter-proximity.ts`
- Modify: `src/game/story/index.ts`
- Test: `src/game/story/chapter-proximity.test.ts`

**Interfaces:**
- `ChapterProximityTarget = keyof typeof CHAPTER_PROXIMITY_THRESHOLDS`
- `ChapterProximityDistances = Readonly<Record<ChapterProximityTarget, number>>`
- `resolveChapterProximity(input: { chapterStage: number; distances: ChapterProximityDistances }): ChapterInteractionNearby`

- [ ] Define the exact thresholds in one readonly constant.
- [ ] Implement strict less-than comparison without importing runtime or UI modules.
- [ ] Implement the existing stage gates and return the existing `ChapterInteractionNearby` shape.
- [ ] Export functions, constant and types from the Game Story public entry point.
- [ ] Run the focused proximity test and confirm GREEN.

### Task 3: Wire the Three.js composition root without changing prompt behavior

**Files:**
- Modify: `src/main.ts`

- [ ] Import the new proximity API from `./game/story`.
- [ ] Add a small app-side adapter that measures all seven target distances with existing Three.js positions.
- [ ] Replace inline stage-gated comparisons in `interact()` with `resolveChapterProximity`.
- [ ] Replace repeated prompt distance checks with the centralized threshold helper, keeping the Elder exception and the existing Rize / King / Gran stage gates.
- [ ] Keep resident lookup, prompt policy, battle/dialogue execution and all HUD side effects unchanged.
- [ ] Run focused story and prompt tests plus architecture boundary tests.

### Task 4: Verify and review

- [ ] Run all unit tests, typecheck and production build.
- [ ] Inspect the complete diff for threshold, gate, and prompt behavior parity.
- [ ] Confirm Game Story has no forbidden runtime/application dependency and all consumers use its public entry point.
- [ ] Run exact-head GitHub Actions and Cloudflare Preview.
- [ ] Review Critical / Important / Minor findings; fix valid comments and resolve fixed threads.
- [ ] Create PR with `Closes #409` and include RED/GREEN evidence and the spec/plan paths.
