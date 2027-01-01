# Camera Zoom Button Composition and Binding Implementation Plan

> **For agentic workers:** Execute task-by-task with Superpowers. Every production change requires a test that was observed failing first.

**Goal:** Move zoom button DOM lookup and click listener binding out of `main.ts` while preserving camera behavior.

**Architecture:** `create-game-ui.ts` resolves the three existing zoom elements. A small UI binding receives the two resolved buttons and injected callbacks. `main.ts` retains zoom state, limits, camera updates, and readout formatting.

**Tech Stack:** TypeScript, Vitest, existing GitHub Actions CI, Three.js runtime (unchanged).

**Spec:** `docs/superpowers/specs/2027-01-01-camera-zoom-button-binding-design.md`

## Global constraints
- Preserve `zoom-in`, `zoom-out`, and `zoom-level` selectors.
- Preserve zoom deltas `-0.12` and `+0.12`, clamp values, readout format, and gallery-camera update behavior.
- Do not change pointer/wheel/pinch behavior in `camera-zoom-input.ts`.
- Keep Three.js and camera policy out of the UI binding.
- Register listener cleanup with `worldLifecycle`.
- Do not claim local test execution or physical iPhone Safari verification.

## Review focus
- Both buttons call the correct callback exactly once.
- Disposing removes both listeners and is idempotent.
- Composition resolves each selector once and returns the exact element references.
- Missing elements follow the existing composition contract consistently (inspect current nullable/non-null behavior before choosing).
- No stale zoom button listener or zoom readout DOM lookup remains in `main.ts`.

---

### Task 1: Specify composition contract (RED)
**Files**
- Modify: `src/app/composition/create-game-ui.test.ts`

- [x] Add tests asserting zoom-in, zoom-out, and zoom-level selectors are resolved exactly once.
- [x] Assert returned composition preserves the supplied zoom element references.
- [x] Verify RED in GitHub Actions before implementation — run `53104900505`, job `164445860386`, failed typecheck with expected TS2339 missing `zoomControls` and TS2307 missing `camera-zoom-controls`; Vitest also reported the two new composition contract tests failing.

### Task 2: Specify typed button binding (RED)
**Files**
- Create: `src/ui/camera-zoom-controls.test.ts`

- [x] Test zoom-in delegates exactly once to the injected zoom-in callback.
- [x] Test zoom-out delegates exactly once to the injected zoom-out callback.
- [x] Test dispose removes both listeners and repeated disposal is safe.
- [x] Add binding tests for both buttons missing and for one missing button; production behavior remains pending RED confirmation.
- [x] Verify initial RED in GitHub Actions before adding production code — the missing binding import produced TS2307 in run `53104900505`.
- [x] Verify nullable-control RED before implementation — run `53105847344`, job `164448940320`, failed exactly at test call sites with TS2322 (`null` not assignable to `CameraZoomControlButton`) and both new Vitest cases failed against the non-null binding.

### Task 3: Implement composition and binding (GREEN)
**Files**
- Modify: `src/app/composition/create-game-ui.ts`
- Modify: `src/app/composition/create-game-ui.test.ts`
- Create: `src/ui/camera-zoom-controls.ts`
- Create/modify: `src/ui/index.ts` only if the existing public export convention requires it.
- Modify: `src/main.ts`

- [x] Add the minimum typed composition fields and selector resolution; `zoomLevel` is explicitly nullable.
- [x] Add the minimum typed binding with idempotent cleanup, attaching/removing listeners only when the corresponding button exists.
- [ ] Replace inline zoom button listeners with injected callbacks using the existing deltas.
- [ ] Replace the readout lookup in `setCameraZoom` with the composition-resolved element.
- [ ] Register the disposer with `worldLifecycle`.
- [ ] Verify all relevant tests GREEN and full project CI.

### Task 4: Dependency/reference audit and review
- [ ] Search all references to the three selectors and old inline listeners.
- [ ] Inspect related unit tests, E2E selectors, fixtures, mocks, snapshots, exports, and types.
- [ ] Review the full diff for behavior and lifecycle preservation.
- [ ] Classify findings Critical / Important / Minor; fix Critical and Important with TDD.
- [ ] Resolve every GitHub review thread.
- [ ] Merge only when exact-head required CI is green, PR is mergeable, all threads are resolved, and head SHA is unchanged.
