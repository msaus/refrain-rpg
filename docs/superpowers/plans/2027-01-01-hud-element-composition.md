# HUD Element Composition Implementation Plan

> **For agentic workers:** Execute in small steps using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove repeated HUD DOM lookup from `main.ts` by composing stable element references once.

**Architecture:** `create-game-ui.ts` resolves the existing HUD elements and returns the existing `HudPanelElements` contract plus the interaction-label element. `main.ts` retains all game state, proximity, and world-visibility decisions.

**Spec:** `docs/superpowers/specs/2027-01-01-hud-element-composition-design.md`

## Global constraints
- Preserve HUD strings, update cadence, and visibility behavior.
- Keep game state and proximity logic in `main.ts`.
- Reuse `HudPanelElements`; do not invent new layers.
- Implement only after Issues #262 and #263 are integrated into latest main.
- No local test or physical iPhone Safari claims without evidence.

## Review focus
- Each of the five selectors is resolved once.
- Exact element references are passed to the HUD renderer and interaction label update.
- Existing missing-element behavior is preserved consistently.
- No stale repeated HUD selectors remain in `main.ts`.
- E2E selectors and markup remain unchanged.

---

### Task 1: Specify composition contract (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [ ] Add lookup-count and identity assertions for all five HUD elements.
- [ ] Verify RED in GitHub Actions.

### Task 2: Implement composition (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/main.ts`

- [ ] Add typed HUD element references to `GameUiComposition`.
- [ ] Resolve the five IDs once in composition.
- [ ] Pass the composed references to `renderHudPanel` and the interaction-label update.
- [ ] Preserve all game-state and scene visibility logic.
- [ ] Verify full CI.

### Task 3: Audit and review
- [ ] Search all selector usages and E2E/fixture/test references.
- [ ] Inspect the complete diff and classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings using TDD.
- [ ] Resolve all review threads.
- [ ] Merge only with exact-head required CI green and mergeable PR.
