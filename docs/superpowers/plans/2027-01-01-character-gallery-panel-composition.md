# Character Gallery Panel Composition Implementation Plan

> **For agentic workers:** Execute task-by-task using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove remaining character-gallery panel root, toolbar, content-panel, and focus-target lookups from `main.ts`.

**Architecture:** Extend `createCharacterGalleryUiComposition` with required references for the existing gallery root, toolbar, content panel, and front-view focus button. Keep geometry, focus timing, visibility, camera behavior, and gallery state in `main.ts`.

**Tech Stack:** Existing TypeScript, Vitest, and GitHub Actions workflow.

**Spec:** `docs/superpowers/specs/2027-01-01-character-gallery-panel-composition-design.md`

## Global constraints
- Preserve selectors, geometry calculations, focus timing, visibility, and camera behavior.
- Keep gallery state and interaction orchestration in `main.ts`.
- Use the existing required-element helper and selector-specific failure behavior.
- Do not add a generic composition or controller abstraction.
- Implement only after dependent shared-file PRs have integrated into latest main.

## Review focus
- Missing root, toolbar, content panel, or focus button fails fast with a selector-specific error.
- Toolbar and content panel are resolved relative to the gallery root.
- The exact focus button is used at the existing focus call site.
- Geometry and focus timing remain unchanged.
- No stale direct root/child/focus lookup remains in `main.ts`.

---

### Task 1: Composition contract tests (RED)
**Files:** `src/app/composition/create-character-gallery-ui.test.ts`
- [ ] Assert the root, toolbar, content panel, and focus button are resolved exactly once.
- [ ] Assert the exact element references are returned.
- [ ] Assert each missing required element throws an error naming its selector.
- [ ] Verify RED in GitHub Actions.

### Task 2: Minimal composition implementation (GREEN)
**Files:**
- `src/app/composition/create-character-gallery-ui.ts`
- `src/app/composition/create-character-gallery-ui.test.ts`
- `src/main.ts`

- [ ] Add typed fields for the root, toolbar, content panel, and front-view focus button.
- [ ] Resolve the root first and its toolbar/content panel relative to that root.
- [ ] Replace direct lookups in `main.ts` with composed references.
- [ ] Preserve all geometry calculations, focus timing, visibility, and camera behavior.
- [ ] Verify relevant tests and full CI.

### Task 3: Dependency audit and review
- [ ] Search all gallery selectors and inspect related tests, fixtures, mocks, snapshots, exports, and E2E selectors.
- [ ] Search `main.ts` for stale gallery root, toolbar, content-panel, and focus-target lookups.
- [ ] Review the complete diff and classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings using TDD; resolve every review thread.
- [ ] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.
