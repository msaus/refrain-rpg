# Opening Transition UI Composition Implementation Plan

> **For agentic workers:** Execute in small steps using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove direct opening/HUD/era DOM lookup from `main.ts` while preserving the existing opening transition behavior.

**Architecture:** `createGameUiComposition` resolves `#opening`, `#hud`, and `#era`. The runtime retains transition state and orchestration and consumes the composed references.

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
- Missing-element behavior matches existing composition contracts.
- The `isOpening` game-controls callback retains its current boolean behavior.
- No stale direct `$('opening')`, `$('hud')`, or `$('era')` lookup remains in `main.ts`.

---

### Task 1: Specify composition contract (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [x] Add fixture elements for `opening`, `hud`, and `era`.
- [x] Assert each selector is requested exactly once and the exact element reference is returned.
- [x] Assert missing elements remain `null` under the existing composition contract.
- [x] Verify initial nullable-field RED in PR #295, run `53119145487`; then verify the review-correction RED in run `53122040083` (one expected missing-required-element assertion failure, 426/427 tests passed).

### Task 2: Implement composition (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/main.ts`

- [x] Add required typed fields and resolve the three IDs once; missing-element errors are selector-specific.
- [x] Replace all direct opening/HUD/era lookups with validated composition references and remove non-null assertions.
- [ ] Preserve the exact transition sequence and game-controls gating.
- [ ] Verify relevant tests and full project CI (RED confirmed on test-only commit `c5088aeb2a765e840b440902da40e0f44ea27365`, run `53122040083`: 55 files / 426 tests passed; one focused required-element assertion failed because the production composition still returned null. GREEN is pending exact-head CI after implementation commits `2bf10c4` and `36dc0d7`).

### Task 3: Dependency/reference audit and review
- [ ] Search every occurrence of the three selectors in source, tests, fixtures, mocks, snapshots, and E2E references.
- [ ] Review the complete diff and classify Critical / Important / Minor findings.
- [ ] Fix Critical and Important findings using TDD.
- [ ] Resolve every GitHub review thread.
- [ ] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.


### Review correction (2027-01-01)
- **Important finding verified:** nullable fields were dereferenced with non-null assertions at nine runtime sites.
- **Contract decision:** `#opening`, `#hud`, and `#era` are required by startup and the opening-to-gameplay transition. `createGameUiComposition` now validates them once at the composition boundary; it throws with the missing selector. `main.ts` consumes non-null fields directly.
- **RED evidence:** Run `53122040083`, exact test-only head `c5088aeb2a765e840b440902da40e0f44ea27365`; the single new missing-element test failed as intended, with the rest of the 427-test suite passing.
- **Implementation:** commits `2bf10c4eb295659b93852b46128222aa2a7b4133` and `36dc0d7983adbceac3a39b282a50635dbd9a8f86`; exact-head GREEN pending.
