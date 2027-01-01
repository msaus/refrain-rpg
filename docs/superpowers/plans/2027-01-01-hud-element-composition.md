# HUD Element Composition Implementation Plan

> **For agentic workers:** Execute in small steps using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove repeated HUD DOM lookup from `main.ts` by composing stable nullable element references once.

**Architecture:** `create-game-ui.ts` resolves the existing HUD elements and returns nullable references. The existing `HudPanelElements` contract is updated to permit missing nodes; the renderer updates each present node independently. `main.ts` retains all game state, proximity, and world-visibility decisions.

**Spec:** `docs/superpowers/specs/2027-01-01-hud-element-composition-design.md`

## Global constraints
- Preserve HUD strings, update cadence, and visibility behavior.
- Keep game state and proximity logic in `main.ts`.
- Reuse `HudPanelElements`; do not invent new layers.
- Missing HUD elements are nullable and are safe no-ops; present elements continue updating.
- Implement only after Issues #262 and #263 are integrated into latest main.
- No local test or physical iPhone Safari claims without evidence.

## Review focus
- Each of the five selectors is resolved once.
- Exact element references are passed to the HUD renderer and interaction label update.
- All-missing and partial-missing fixtures do not throw; present fields still update.
- No stale repeated HUD selectors remain in `main.ts`.
- E2E selectors and markup remain unchanged.

---

### Task 1: Specify composition contract (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [x] Add lookup-count and identity assertions for all five HUD elements.
- [x] Assert missing fields remain `null`.
- [x] Verify RED in GitHub Actions run `53115546199` on test-only head `77b604c9`: `tsc -b` reports the intentionally absent `hudPanelElements` / `interactionLabelElement` fields (TS2339); the two new composition tests fail for those missing fields.

### Task 2: Specify nullable renderer behavior (RED)
**Files:** `src/ui/hud/hud-panel.test.ts`
- [x] Test all HUD targets missing.
- [x] Test each individual target missing while the other three still update.
- [x] Verify RED in GitHub Actions run `53115546199`: `HudPanelElements` does not yet allow `null` (TS2322), and the five new nullable-renderer tests fail as expected. Existing present-element renderer test passes.

## Execution notes
- The first GREEN candidate (head `f34b8657`) passed the focused composition and renderer tests plus production bundle, but TypeScript correctly identified four pre-existing all-present test assertions that needed null narrowing after `HudPanelElements` became nullable (TS18047). Updated those assertions to use optional chaining; exact-head CI is rerunning on the follow-up commit. No production behavior change was needed for this test-only correction.

### Task 3: Implement composition and renderer (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/ui/hud/hud-panel.ts`
- `src/ui/hud/hud-panel.test.ts`
- `src/main.ts`

- [ ] Add nullable HUD composition references and resolve each selector once.
- [ ] Update `HudPanelElements` and `renderHudPanel` to safely skip missing elements.
- [ ] Update the interaction label only when present.
- [ ] Preserve game-state and scene visibility logic.
- [ ] Verify full CI.

### Task 4: Audit and review
- [ ] Search all selector usages and E2E/fixture/test references.
- [ ] Inspect the complete diff and classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings using TDD.
- [ ] Resolve all review threads.
- [ ] Merge only with exact-head required CI green and mergeable PR.
