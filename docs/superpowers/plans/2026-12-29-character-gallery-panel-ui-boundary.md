# Character Gallery Panel UI Boundary Implementation Plan

> Execute with Superpowers TDD. Write tests first, verify the expected failure, implement the smallest change, and verify the focused and full suites. Use GitHub MCP for repository operations. This environment has no working checkout/runtime, so do not claim local command execution; exact-head CI is the verification gate.

**Goal:** Extract character gallery panel DOM presentation from `src/main.ts` into `src/ui/character-gallery-panel.ts` without changing behavior.

**Spec:** `docs/superpowers/specs/2026-12-29-character-gallery-panel-ui-boundary-design.md`

## Task 1 — Add renderer contract tests (RED)

**Files**
- Create `src/ui/character-gallery-panel.test.ts`

**Steps**
1. Define small fake element objects for labels, status, static note, and motion/character/view buttons.
2. Test selected character labels and loading status rendering.
3. Test static note visibility and motion button disabled/aria-pressed behavior.
4. Test character and view aria-pressed state.
5. Import the not-yet-existing renderer and confirm exact-head CI fails for the missing module (expected TS2307).

**Acceptance:** Tests fail because the production module is absent, not because of test setup/type errors.

## Task 2 — Implement the UI renderer

**Files**
- Create `src/ui/character-gallery-panel.ts`

**Steps**
1. Define narrow injected element interfaces and a serializable presentation interface.
2. Implement only textContent, hidden, disabled, and aria-pressed updates.
3. Keep the module free of DOM queries, game imports, Three.js, camera-controls, and runtime state derivation.
4. Run focused tests and full unit/typecheck/build through exact-head CI.

**Acceptance:** All renderer contract tests pass without changing rendered wording or semantics.

## Task 3 — Delegate from main and enforce the boundary

**Files**
- Modify `src/main.ts`
- Modify `src/architecture/dependency-boundaries.test.ts`

**Steps**
1. Import the renderer.
2. Keep existing actor/animator state derivation in `updateGalleryStatus()`.
3. Gather the existing DOM references and pass derived presentation data to the renderer.
4. Add an architecture assertion that main imports the new UI module and does not directly mutate gallery name/role/status/static-note or gallery button disabled/aria-pressed presentation.
5. Verify old selectors and references are not accidentally removed; inspect all changed paths and relevant tests.

**Acceptance:** Gallery interactions, animation availability, selected states, accessibility, and status text remain unchanged; camera and scene logic are untouched.

## Task 4 — Review and PR gate

1. Inspect diff, tests, HTML/CSS IDs, event handlers, and all references.
2. Perform Superpowers code review and validate every finding against source and tests.
3. Resolve valid findings before pushing the implementation batch; no incremental pushes for review fixes.
4. Create a Draft PR with `Closes #154`.
5. Wait for exact-head CI and Cloudflare Preview. Keep PR Draft until both are verified and valid review findings are zero.
6. Keep PR #153 camera-framing and PR #148 weighted-shard work isolated; poll their CI while progressing this independent task.

## Constraints

- Do not modify HTML/CSS, DOM IDs, visual wording, 3D scene, camera, GLBs, character definitions, transforms, or normalization.
- No Cloudflare R2, no Playwright worker-count increase.
- Do not claim local test execution or physical iPhone Safari verification without evidence.
