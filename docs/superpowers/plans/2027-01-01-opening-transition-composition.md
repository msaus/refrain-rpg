# Opening Transition UI Composition Implementation Plan

> **For agentic workers:** Execute in small steps using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove direct opening/HUD/era DOM lookup from `main.ts` while preserving the existing opening transition behavior.

**Architecture:** `createGameUiComposition` resolves `#opening`, `#hud`, and `#era` as required application-shell elements. The runtime retains transition state and orchestration and consumes the validated composed references.

**Spec:** `docs/superpowers/specs/2027-01-01-opening-transition-composition-design.md`

## Global constraints
- Preserve the 900ms transition, `warping` class, era text, visibility changes, and operation order.
- Keep story progression, character placement, dialogue, gallery opening, and HUD update in `main.ts`.
- Reuse the existing app composition root; do not add a controller.
- Implement only after Issues #262–#266 are integrated into latest main.
- No local test or physical iPhone Safari claims without evidence.

## Review focus
- Each of the three selectors is resolved once.
- The exact composed references are used at every existing call site.
- Missing required shell elements fail at the composition boundary with a selector-specific error.
- The `isOpening` game-controls callback retains its current boolean behavior.
- No stale direct `$('opening')`, `$('hud')`, or `$('era')` lookup remains in `main.ts`.

---

### Task 1: Specify composition contract (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [x] Add fixture elements for `opening`, `hud`, and `era`.
- [x] Assert each selector is requested exactly once and the exact element reference is returned.
- [x] Specify missing required elements as errors with selector-specific messages.
- [x] Verify initial nullable-field RED in PR #295, run `53119145487`; verify review-correction RED in run `53122040083` (one expected missing-required-element assertion failure, 426/427 tests passed).

### Task 2: Implement composition (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/main.ts`

- [x] Add required typed fields and resolve the three IDs once; missing-element errors are selector-specific.
- [x] Replace all direct opening/HUD/era lookups with validated composition references and remove non-null assertions.
- [x] Preserve the existing transition sequence and game-controls gating; E2E coverage passed on exact head.
- [x] Verify relevant tests and full project CI. Exact-head run `53122224062` on `b7c55cfa4e84ffb95b0579309de9aafd910a60f0`: typecheck/unit/production build, all 3 character-gallery visual groups, and all 13 Chromium/WebKit E2E groups succeeded.

### Task 3: Dependency/reference audit and review
- [x] Audit the three selector references in the changed runtime path; `main.ts` consumes the composition references.
- [x] Review the complete diff and classify findings: Critical 0 / Important 0 remaining / Minor 0.
- [x] Fix the Important nullable-contract finding using TDD; required elements are validated at the composition boundary.
- [x] Resolve every GitHub review thread; thread `PRRT_kwDOWgLpUs7LFzcJ` is resolved.
- [x] Confirm exact-head required CI green, PR mergeable, and head SHA unchanged before merge.

### Review correction (2027-01-01)
- **Important finding verified:** nullable fields were dereferenced with non-null assertions at nine runtime sites.
- **Contract decision:** `#opening`, `#hud`, and `#era` are required by startup and the opening-to-gameplay transition. `createGameUiComposition` validates them once at the composition boundary and throws with the missing selector. `main.ts` consumes non-null fields directly.
- **RED evidence:** Run `53122040083`, exact test-only head `c5088aeb2a765e840b440902da40e0f44ea27365`; the single new missing-element test failed as intended, with the rest of the 427-test suite passing.
- **GREEN evidence:** Exact-head run `53122224062` on `b7c55cfa4e84ffb95b0579309de9aafd910a60f0`; all 19 jobs succeeded.
