# Character Gallery Framing Implementation Plan

> **For implementation:** follow the approved design in `docs/superpowers/specs/2026-12-29-character-gallery-framing-design.md`. Use the Superpowers TDD cycle for each task: write the test, run it and observe the intended failure, implement the smallest change, rerun the focused test, then run the relevant suite. Do not claim local verification: this environment has no repository checkout/runtime access; use GitHub Actions against the exact pushed commit and report that limitation.

**Goal:** Fit each of the seven existing character GLBs into the unobstructed gallery stage at a consistent inspection scale for front/right/back/left views and desktop/mobile layouts, without modifying assets or gameplay transforms.

**Architecture:** Add a pure camera-framing calculation under `src/game/` and keep DOM measurements / CameraControls orchestration in `src/main.ts`. Use the existing `getCharacterModelBounds` implementation for actual skinned-mesh bounds. The pure helper receives a serializable AABB, FOV, viewport dimensions, azimuth/elevation, stage safe-area rectangle, occupancy, and zoom; it returns camera distance and an aim offset/target description. Keep Three.js objects out of the helper and keep the existing CameraControls transition promise.

---

## Task 1 — Add failing unit tests for framing math

**Files**
- Create: `src/game/gallery-camera-framing.test.ts`

**Steps**
1. Define test cases for a normal standing AABB, a wide equipment-heavy AABB, and a tall narrow AABB.
2. Verify all four azimuths fit without clipping by checking projected horizontal/vertical extents against the usable frustum.
3. Verify portrait and landscape viewports use the limiting FOV axis.
4. Verify stage safe-area top/bottom insets affect the vertical aim point and usable height.
5. Verify zoom is monotonic: zoom-in decreases distance, zoom-out increases distance.
6. Verify empty/invalid bounds, invalid FOV, and degenerate viewport dimensions return a documented safe fallback or throw a clear validation error.
7. Run the focused Vitest test and confirm RED because the helper module does not exist.

**Acceptance:** The tests express behavior, fail for the missing helper, and do not rely on implementation internals.

## Task 2 — Implement the pure framing helper

**Files**
- Create: `src/game/gallery-camera-framing.ts`
- Modify: `src/game/gallery-camera-framing.test.ts` only if test expectations need correction (never weaken a valid assertion to force green).

**Steps**
1. Export serializable input/output types and one pure calculation function.
2. Project all eight AABB corners into camera-right, camera-up, and camera-depth coordinates for the chosen azimuth/elevation.
3. Calculate the minimum camera distance that fits every projected corner inside both horizontal and vertical FOV after applying a safety margin and target occupancy.
4. Account for the unobstructed stage rectangle rather than assuming the entire canvas is available.
5. Apply the existing zoom multiplier after the base fit calculation; preserve the current 0.35–2.5 clamp at the caller.
6. Handle non-finite or empty input explicitly.
7. Run focused tests and confirm GREEN.

**Acceptance:** Pure tests pass for four views, wide/tall models, both aspect classes, safe-area offsets, invalid input, and zoom monotonicity.

## Task 3 — Integrate stage-aware framing in the gallery

**Files**
- Modify: `src/main.ts`

**Steps**
1. Read the selected actor's actual world-space `getCharacterModelBounds(actor)`, expand a cloned AABB by 4% of its height on every side to cover idle-pose drift, and serialize min/max only.
2. Measure the canvas, `.character-gallery-toolbar`, and `.character-gallery-panel` rectangles at each camera update.
3. Derive a safe stage rectangle between the toolbar bottom and panel top with a small visual gap; clamp it to the canvas. If measurements are unavailable/degenerate, use the full canvas.
4. Call the pure helper with the current view azimuth, existing 48-degree vertical FOV, current camera aspect, and current zoom.
5. Place the camera at the calculated distance and aim at the visual center of the safe stage while preserving the existing smooth transition promise.
6. Recompute on gallery open, selected-character changes, view changes, zoom changes, and window resize while the gallery is open.
7. Preserve camera-controls min/max distance and existing game camera behavior outside the gallery.
8. Add read-only debug values only if needed by browser assertions; do not expose mutable Three.js objects.
9. Add a failing browser test first for responsive stage occupancy / resize reframe, run it against the unmodified behavior to confirm RED, then integrate the minimum instrumentation needed.

**Acceptance:** Camera remains fitted after selecting any model, changing any of four views, resizing, or changing zoom. Closing the gallery restores existing gameplay camera behavior.

## Task 4 — Extend seven-model visual and mobile E2E coverage

**Files**
- Modify: `e2e/smoke.spec.ts`

**Steps**
1. Preserve all existing 14 front/back screenshots.
2. Extend the evidence test to capture all four views for all seven models if runtime/memory remains acceptable; otherwise retain 14 required frames and add focused fit assertions for all four views without extra image captures.
3. For each selected model, assert the fit diagnostics report all eight bounds corners inside the safe frustum at 100% zoom.
4. Exercise 390x844 and 390x560 portrait dimensions, plus desktop 1280x900.
5. Assert the safe stage is positive and the toolbar/panel are outside the camera's intended visual rectangle.
6. Preserve existing gallery controls, camera zoom, scrolling, accessibility, and screenshot capture checks.

**Acceptance:** Seven bundled GLBs load, 14 baseline frames remain, all four views pass fit assertions, and mobile controls remain reachable.

## Task 5 — Verify, review, and prepare the PR

**Files**
- Review all changes; update the design/plan only when an implementation decision materially differs.

**Steps**
1. Run focused unit tests, full unit tests, typecheck, build, asset validation, and E2E locally if a working checkout becomes available. Otherwise explicitly rely on exact-head GitHub Actions and do not report local test execution.
2. Inspect changed files, tests, fixtures, mocks, snapshots, exports, and old references.
3. Run Superpowers self-review against the approved design and plan. No independent reviewer/subagent is available in this environment; do not describe self-review as independent review.
4. Resolve all valid review findings before pushing the final implementation batch.
5. Push via GitHub MCP and wait for exact-head CI plus Cloudflare Preview. Keep PR Draft until evidence is complete.
6. Link PR to Issue #149 with `Closes #149`; merge only after CI green, mergeable, preview verified, and review findings resolved.

**Acceptance:** Exact-head CI is green, preview is deployed for the same head, no unresolved valid findings remain, and the PR body reports the verification evidence accurately.

---

## Execution notes

- Use GitHub MCP for all repository operations; do not substitute shell git or web-based repository edits.
- No Cloudflare R2, no new character generation, no GLB replacement, no normalized-height changes, no increased Playwright worker count.
- Keep unrelated PR #148 work isolated; poll its CI/preview while this branch progresses.
- If a task cannot be verified due to unavailable runtime or GitHub permissions, stop at that gate and report the exact missing capability rather than claiming success.


## Camera-fit correction (2026-12-29)
- Exact E2E run #52406181495 reproduced a real safe-stage overflow: Leon's animated skinned bounds moved after the camera fit, leaving the projected upper bound slightly outside the stage.
- The camera now fits a cloned bounds box expanded symmetrically by 4% of character height. The source model, actor transform, and animation are unchanged; the existing projection E2E remains the acceptance check.
- The test half-extents assertions use the correct NDC conversion: the stage half-extent is `safePixelWidth / viewportWidth * occupancy` (no additional factor of 0.5).
