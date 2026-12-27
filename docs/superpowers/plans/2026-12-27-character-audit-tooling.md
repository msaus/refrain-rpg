# Character Audit Tooling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add camera interaction, accessibility checks, read-only GLB inspection, and renderer performance diagnostics as a foundation for the later character gallery redesign.

**Architecture:** Keep the existing Three.js runtime. Integrate camera-controls only while the current gallery is open, use axe-core through Playwright for UI checks, use the already-installed glTF Transform SDK for a read-only asset report, and expose renderer.info via the existing debug surface.

**Tech Stack:** Three.js 0.160.0, camera-controls 3.1.2, @axe-core/playwright 4.14.1, @gltf-transform/core 4.2.1, @gltf-transform/functions 4.2.1, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-character-audit-tooling-design.md`

## Global Constraints

- Preserve the existing Three.js 0.160.0 runtime and seven bundled party GLBs.
- camera-controls 3.1.2 must be enabled only while the gallery is open.
- @axe-core/playwright 4.14.1 is test-only and must not enter the production bundle.
- Reuse existing glTF Transform dependencies; do not add its CLI package.
- GLB inspection is read-only; never rewrite or optimize files in this task.
- Do not add a second Three.js instance or migrate to React Three Fiber/Babylon.js.
- Keep normal gameplay camera behavior unchanged.

## Review Focus

- Gallery closure while a pointer gesture is active must not leave camera input enabled in gameplay.
- Camera controls must remain bounded and not allow a user to lose the model through unrestricted pan/tilt.
- GLB inspection must handle a missing/corrupt asset with a nonzero exit code and identify which asset failed.
- Gear must be reported as static and must not be required to contain humanoid clips.
- Renderer diagnostic counters must be read-only finite non-negative values and must not mutate renderer state.

---

### Task 1: Install camera and accessibility test dependencies

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Test: `e2e/smoke.spec.ts`

- [ ] **Step 1: Add a failing accessibility test**
  - Import `AxeBuilder` from `@axe-core/playwright`.
  - Add a test that opens the existing gallery, runs Axe against `#character-gallery`, and asserts no critical or serious violations.
  - Log moderate/minor violations to test output with rule IDs and affected nodes.

- [ ] **Step 2: Verify the test is red**
  - Run: `npm run test:e2e -- --grep "character gallery accessibility"`
  - Expected: FAIL until the package and test integration are in place or due to a real accessibility violation. Record the actual failure reason; do not suppress rules globally.

- [ ] **Step 3: Add pinned dependencies**
  - Add runtime dependency `camera-controls: 3.1.2`.
  - Add dev dependency `@axe-core/playwright: 4.14.1`.
  - Keep the root package lock metadata and package entries consistent; `@axe-core/playwright` depends on `axe-core ~4.14.1), and `camera-controls` peers with `three >=0.126.1`.

- [ ] **Step 4: Run dependency and type checks**
  - Run: `npm ci && npm run typecheck`
  - Expected: PASS; lockfile is accepted by npm ci and TypeScript remains clean.

- [ ] **Step 5: Commit**
  ```bash
  git add package.json package-lock.json e2e/smoke.spec.ts
  git commit -m "test: add character gallery accessibility tooling"
  ```

### Task 2: Add gallery-only camera-controls integration

**Files:**
- Modify: `src/main.ts`
- Test: `e2e/smoke.spec.ts`

- [ ] **Step 1: Write failing camera-control assertions**
  - Assert debug state reports controls disabled during normal gameplay, enabled while gallery is open, and disabled again after close.
  - Assert mouse drag and touch gesture configuration is initialized and bounded.

- [ ] **Step 2: Verify RED**
  - Run: `npm run test:e2e -- --grep "gallery camera controls"`
  - Expected: FAIL because no camera-controls instance is currently exposed or active.

- [ ] **Step 3: Implement gallery-only controls**
  - Import `CameraControls`, call `CameraControls.install({ THREE })` once, and create one instance using the existing camera and renderer canvas.
  - Configure left mouse drag and one-finger touch for orbit; wheel and two-finger touch for dolly/zoom; disable pan.
  - Set finite minimum/maximum distance and polar-angle limits appropriate for the current gallery framing.
  - Enable and initialize controls in `openCharacterGallery()`; disable them in `closeCharacterGallery()`.
  - In `animate()`, call `update(delta)` only while the gallery is open and skip the existing fixed gallery-camera lerp while controls are active.
  - Expose only boolean/configuration diagnostics through `window.__gameDebug()`.

- [ ] **Step 4: Verify GREEN**
  - Run: `npm run test:e2e -- --grep "gallery camera controls"`
  - Expected: PASS; controls activate only inside the gallery.

- [ ] **Step 5: Commit**
  ```bash
  git add src/main.ts e2e/smoke.spec.ts
  git commit -m "feat: add touch camera controls to character gallery"
  ```

### Task 3: Add read-only glTF Transform inspection report

**Files:**
- Create: `scripts/inspect-character-assets.mjs`
- Modify: `package.json`
- Test: `scripts/inspect-character-assets.test.mjs` or the existing script test location discovered in the repository.

- [ ] **Step 1: Write a failing script test**
  - Test a small GLB fixture or extracted pure report helper for the expected report keys: character ID, file size, scene count, mesh count, material count, texture count, and animation names.
  - Assert Gear is classified as static and humanoid assets are checked for the six required clip names.

- [ ] **Step 2: Verify RED**
  - Run the focused Vitest test.
  - Expected: FAIL because the inspection report/helper does not exist.

- [ ] **Step 3: Implement the inspection script**
  - Use `NodeIO` from `@gltf-transform/core` to read each runtime GLB and `inspect(document)` from `@gltf-transform/functions` for the structural report.
  - Report per-asset scenes, meshes, materials, textures, animation names, file size, and missing required clips.
  - Do not call any transform, write, or export API.
  - Add `npm run inspect:character-assets` to package.json.

- [ ] **Step 4: Verify GREEN**
  - Run focused Vitest tests and `npm run inspect:character-assets`.
  - Expected: PASS; seven reports are produced, six humanoids have the required clips, and Gear is reported static.

- [ ] **Step 5: Commit**
  ```bash
  git add scripts/inspect-character-assets.mjs scripts/inspect-character-assets.test.mjs package.json
  git commit -m "chore: add read-only glb inspection report"
  ```

### Task 4: Expose renderer.info diagnostics

**Files:**
- Modify: `src/main.ts`
- Test: `e2e/smoke.spec.ts`

- [ ] **Step 1: Write failing renderer diagnostic assertions**
  - Assert `window.__gameDebug()` includes renderer counters for calls, triangles, points, lines, geometries, and textures.
  - Assert all values are finite non-negative numbers after at least one render frame.

- [ ] **Step 2: Verify RED**
  - Run: `npm run test:e2e -- --grep "renderer performance diagnostics"`
  - Expected: FAIL because renderer counters are not currently exposed.

- [ ] **Step 3: Implement read-only diagnostics**
  - Add the renderer info shape to the `window.__gameDebug` return type and return values from `renderer.info.render` and `renderer.info.memory`.
  - Do not change renderer settings, pixel ratio, render calls, or dispose any resources.

- [ ] **Step 4: Verify GREEN**
  - Run: `npm run test:e2e -- --grep "renderer performance diagnostics"`
  - Expected: PASS with finite non-negative counters.

- [ ] **Step 5: Commit**
  ```bash
  git add src/main.ts e2e/smoke.spec.ts
  git commit -m "chore: expose three renderer performance diagnostics"
  ```

### Task 5: Full verification and issue evidence

**Files:**
- Modify: `README.md`
- Modify: `e2e/smoke.spec.ts` if integration assertions need refinement.

- [ ] **Step 1: Document the commands**
  - Document `npm run inspect:character-assets`, the Playwright accessibility scan, and the scope/limits of renderer counters.

- [ ] **Step 2: Run full verification**
  - Run: `npm ci`
  - Expected: PASS.
  - Run: `npm run typecheck && npm test && npm run test:e2e && npm run build && npm run inspect:character-assets`
  - Expected: PASS in Chromium and WebKit, with a read-only seven-model report.

- [ ] **Step 3: Commit**
  ```bash
  git add README.md e2e/smoke.spec.ts
  git commit -m "docs: document character audit tooling"
  ```

## Completion checklist

- [ ] camera-controls works only while gallery is open.
- [ ] axe-core accessibility scan runs in Chromium and WebKit.
- [ ] Seven GLB inspection reports generated without asset writes.
- [ ] Renderer performance counters are exposed and validated.
- [ ] npm ci, typecheck, unit tests, E2E and production build pass.
- [ ] Issue #116 and PR record the exact CI evidence.
