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
- [ ] Add lookup-count and identity assertions for all five HUD elements.
- [ ] Assert missing fields remain `null`.
- [ ] Verify RED in GitHub Actions.

### Task 2: Specify nullable renderer behavior (RED)
**Files:** `src/ui/hud/hud-panel.test.ts`
- [ ] Test all HUD targets missing.
- [ ] Test each individual target missing while the other three still update.
- [ ] Verify RED in GitHub Actions.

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
