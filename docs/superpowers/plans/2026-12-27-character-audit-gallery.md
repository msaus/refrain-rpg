# Character Audit Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement the plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the existing party gallery into a responsive, single-character visual-audit workspace with four view presets, humanoid animation previews, diagnostics, and individual screenshot evidence.

**Architecture:** Extend the existing gallery in `index.html`, `src/style.css`, and `src/main.ts`; keep the current party actor instances and GLB loading pipeline. The gallery owns temporary selection/view/preview state and saves/restores gameplay transforms. Reuse `CharacterAnimationController` and the canonical character design order rather than creating a second model viewer or duplicating assets.

**Tech Stack:** TypeScript, Three.js 0.160.0, Vite 6, Playwright, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-27-character-audit-gallery-design.md`

## Global Constraints

- Preserve the seven existing party GLBs and all historical source assets.
- Do not start Meshy/Tripo generation or spend generation credits.
- Use canonical order: `leon`, `seria`, `rize`, `gran`, `gear`, `asha`, `zelevan`.
- Gear is static; only the six humanoids expose animation previews.
- Reuse `CharacterAnimationController.play(motion)` and the existing `CharacterMotion` values.
- Restore every actor's original position, rotation, and visibility when closing the gallery.
- Playwright emulation is not physical iPhone Safari acceptance.
- A successful load/build/E2E run is not visual approval.

## Review Focus

- Rapid selection changes while a model is still loading must not show the wrong character as selected or corrupt actor visibility.
- A failed GLB load must show a clear error state and keep the gallery closable.
- Missing animation clips must not be reported as playing; Gear must never receive a humanoid animator call.
- Tall models and large signature equipment must remain in frame at desktop, mobile, and short viewport heights.
- Closing after changing character, angle, and animation must restore the exact gameplay transforms and visibility.

---

### Task 1: Semantic gallery controls and selected-character state

**Files:**
- Modify: `index.html`
- Modify: `src/main.ts`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Consume: `PLAYABLE_CHARACTER_ORDER`, `CHARACTER_DESIGNS`, `PartyCharacterId`, `partyAssetActors`.
- Produce: stable controls with IDs `character-gallery-select-<id>`, a selected-character heading/status region, and a single-selected-actor gallery state.

- [ ] **Step 1: Write failing Playwright assertions**
  - Extend the existing `party character gallery loads all seven bundled models and captures review frames` test (or split it into focused tests).
  - Assert all seven character buttons exist in canonical order, Leon is selected initially, and exactly one party actor is visible in the inspection stage.
  - Assert clicking the Seria control updates the selected state and heading to セリア.

- [ ] **Step 2: Run the focused test and verify it fails**
  - Run: `npm run test:e2e -- --grep "party character gallery"`
  - Expected: FAIL because the current gallery contains passive roster labels rather than selectable character controls.

- [ ] **Step 3: Implement selection markup and state**
  - Replace passive `.character-gallery-roster span` entries with semantic buttons carrying the stable IDs above and `aria-pressed`.
  - In `src/main.ts`, track the selected `PartyCharacterId`; map IDs to the existing actor instances and `CHARACTER_DESIGNS`.
  - Keep the selected actor visible in the inspection stage and hide the other party actors while the gallery is open. Do not dispose or recreate GLB instances.
  - Ensure a selection change made during loading remains associated with the selected ID and does not expose a stale actor.

- [ ] **Step 4: Run the focused test**
  - Run: `npm run test:e2e -- --grep "party character gallery"`
  - Expected: PASS; all seven controls are present and selection updates the single-model stage.

- [ ] **Step 5: Commit**
  ```bash
  git add index.html src/main.ts e2e/smoke.spec.ts
  git commit -m "feat: add selectable character audit gallery"
  ```

### Task 2: Camera framing and four direction presets

**Files:**
- Modify: `src/main.ts`
- Modify: `index.html`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Consume: selected actor from Task 1.
- Produce: buttons `character-gallery-view-front`, `character-gallery-view-right`, `character-gallery-view-back`, and `character-gallery-view-left`; view state values `front | right | back | left`.

- [ ] **Step 1: Write failing view-control assertions**
  - Assert all four view buttons exist, Front is initially pressed, and clicking each button updates its pressed state and camera/view diagnostic.
  - Assert the selected actor's position and rotation do not change when changing view.

- [ ] **Step 2: Run the focused test**
  - Run: `npm run test:e2e -- --grep "gallery view"`
  - Expected: FAIL because direction controls do not yet exist.

- [ ] **Step 3: Implement view presets and camera framing**
  - Add four explicit camera azimuth presets around the selected actor; keep the model's world/gameplay rotation unchanged.
  - Compute framing from the selected model bounds (including signature equipment) with a safe fallback when bounds are unavailable.
  - Use viewport aspect and character height to keep the entire model visible on desktop and mobile; do not reuse the current fixed group-camera coordinates.
  - Update the gallery camera smoothly when selection or view changes.

- [ ] **Step 4: Run view assertions**
  - Run: `npm run test:e2e -- --grep "gallery view"`
  - Expected: PASS; each preset changes the view state without mutating actor transforms.

- [ ] **Step 5: Commit**
  ```bash
  git add src/main.ts index.html e2e/smoke.spec.ts
  git commit -m "feat: add character gallery direction views"
  ```

### Task 3: Humanoid animation preview and Gear static state

**Files:**
- Modify: `src/main.ts`
- Modify: `index.html`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Consume: `CharacterAnimationController`, `CharacterMotion`, selected actor and `PartyCharacterId`.
- Produce: animation buttons/select with values `idle`, `walk`, `run`, `attack`, `hurt`, `victory`; accessible unavailable state for absent clips.

- [ ] **Step 1: Write failing animation assertions**
  - Assert a humanoid exposes Idle, Walk, Run, Attack, Damage, and Victory preview choices.
  - Assert choosing a preview updates the active preview diagnostic/state.
  - Assert Gear shows a static-model notice and disables or hides the animation selector.

- [ ] **Step 2: Run the focused test**
  - Run: `npm run test:e2e -- --grep "gallery animation"`
  - Expected: FAIL because animation preview controls do not exist.

- [ ] **Step 3: Implement animation preview**
  - Read the selected actor's `userData.animator` as `CharacterAnimationController | undefined`.
  - Call `play()` with the exact runtime mapping: Damage `hurt`; other labels map directly to `idle`, `walk`, `run`, `attack`, `victory`.
  - Determine clip availability from the controller's loaded actions (add a read-only capability method if needed); do not treat its internal fallback-to-Idle behavior as proof that a requested clip exists.
  - For Gear, do not call `play()`; present the static mechanical model state.

- [ ] **Step 4: Run animation assertions**
  - Run: `npm run test:e2e -- --grep "gallery animation"`
  - Expected: PASS; humanoid choices are accurately represented and Gear remains static.

- [ ] **Step 5: Commit**
  ```bash
  git add src/main.ts index.html e2e/smoke.spec.ts
  git commit -m "feat: preview character audit animations"
  ```

### Task 4: Responsive audit layout and diagnostic status

**Files:**
- Modify: `src/style.css`
- Modify: `index.html`
- Modify: `src/main.ts`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Consume: selected character, model load state, available bounds and normalized height.
- Produce: responsive single-model stage; selected name/role; load/failure status; diagnostic text where values are available.

- [ ] **Step 1: Write failing responsive/status assertions**
  - Assert the stage is visible and the full set of controls remains usable at 1280×900 and 390×844.
  - Assert the selected role and loading/error status are exposed through accessible text.
  - Assert a short mobile viewport can scroll the gallery controls without losing the close action.

- [ ] **Step 2: Run the focused test**
  - Run: `npm run test:e2e -- --grep "gallery responsive"`
  - Expected: FAIL until the audit layout and status are implemented.

- [ ] **Step 3: Implement responsive styles and status**
  - Style the model stage as the dominant visual area; use wrapping/touch-sized controls on narrow screens and safe-area-aware spacing.
  - Keep controls scrollable on short viewports and keep the selected model unobstructed.
  - Show name, role, loading/failure state, and available bounds/ground-gap diagnostics. Label these as technical diagnostics, not visual approval.

- [ ] **Step 4: Run responsive assertions**
  - Run: `npm run test:e2e -- --grep "gallery responsive"`
  - Expected: PASS on desktop Chromium and mobile WebKit projects.

- [ ] **Step 5: Commit**
  ```bash
  git add src/style.css index.html src/main.ts e2e/smoke.spec.ts
  git commit -m "style: make character audit gallery responsive"
  ```

### Task 5: Restore gameplay state and capture per-character evidence

**Files:**
- Modify: `src/main.ts`
- Modify: `e2e/smoke.spec.ts`
- Modify: `.github/workflows/ci.yml` only if existing artifact collection does not include the new screenshots.

**Interfaces:**
- Consume: selection, view, animation and diagnostic state from Tasks 1–4.
- Produce: deterministic per-character screenshot filenames and reversible close behavior.

- [ ] **Step 1: Write failing lifecycle/evidence assertions**
  - Capture original actor transforms and visibility before opening the gallery.
  - After selecting another character, changing view and playing a preview, close the gallery and assert all actors' transforms/visibility match the saved values.
  - Capture front-view screenshots named `character-audit-<id>-front.png` for each of the seven IDs; capture at least one side/back evidence frame for each character as part of the same review run.
  - Assert Gear's evidence is captured without attempting an animation.

- [ ] **Step 2: Run focused tests**
  - Run: `npm run test:e2e -- --grep "character audit evidence"`
  - Expected: FAIL if state restoration or per-character capture is incomplete.

- [ ] **Step 3: Implement lifecycle and evidence capture**
  - Save/restore all party actor transforms and visibility, and restore the previous camera target/behavior when closing.
  - Keep Escape and the close button functional after all gallery controls have been used.
  - Extend Playwright capture to select each character individually, wait for its loaded state and a stable render, and save the evidence into the test output directory.
  - Reuse existing CI artifact upload configuration; modify it only if required to include the new test output path.

- [ ] **Step 4: Run full local verification**
  - Run: `npm run typecheck`
  - Expected: PASS with no TypeScript errors.
  - Run: `npm test`
  - Expected: PASS.
  - Run: `npm run test:e2e`
  - Expected: PASS in configured Chromium and WebKit projects; per-character screenshot artifacts are present.
  - Run: `npm run build`
  - Expected: PASS including character asset validation and Vite production build.

- [ ] **Step 5: Commit**
  ```bash
  git add src/main.ts e2e/smoke.spec.ts .github/workflows/ci.yml
  git commit -m "test: capture per-character visual audit evidence"
  ```

## Completion checklist

- [ ] Seven selectable characters render one at a time in canonical order.
- [ ] Four view presets work without changing gameplay actor transforms.
- [ ] Six humanoids expose only clips confirmed available; Gear is explicitly static.
- [ ] Desktop and mobile layouts keep the model and controls usable.
- [ ] Close/Escape restores the gameplay state.
- [ ] Per-character evidence is available as CI artifacts.
- [ ] Issue #113 records evidence and separate visual acceptance decisions for each character.
- [ ] Physical iPhone Safari review remains explicitly pending until performed on device.
