# Opening Transition UI Composition Implementation Plan

> **For agentic workers:** Execute in small steps using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove direct opening/HUD/era DOM lookup from `main.ts` while preserving the existing opening transition behavior.

**Architecture:** `createGameUiComposition` resolves `#opening`, `#hud`, and `#era` once as nullable `openingElement`, `hudElement`, and `eraLabelElement` fields. The runtime retains transition state and orchestration and consumes the composed references.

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
- [x] Add fixture elements for `opening`, `hud`, and `era` (PR #295).
- [x] Assert each selector is requested exactly once and the exact element reference is returned (PR #295; exact ordered ID list and identity assertions).
- [x] Assert missing elements remain `null` under the existing composition contract (PR #295).
- [ ] Verify RED in GitHub Actions before production changes.

### Task 2: Implement composition (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/main.ts`

- [ ] Add typed fields and resolve the three IDs once.
- [ ] Replace all direct opening/HUD/era lookups with composition references.
- [ ] Preserve the exact transition sequence and game-controls gating.
- [ ] Verify relevant tests and full project CI.

### Task 3: Dependency/reference audit and review
- [ ] Search every occurrence of the three selectors in source, tests, fixtures, mocks, snapshots, and E2E references.
- [ ] Review the complete diff and classify Critical / Important / Minor findings.
- [ ] Fix Critical and Important findings using TDD.
- [ ] Resolve every GitHub review thread.
- [ ] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.
