# Character Forward-Axis Normalization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Normalize externally loaded character models to canonical +Z forward while preserving existing +Z assets.

**Architecture:** Extend the existing shared normalizer with a typed source-forward-axis option. Rotate the model root before bounds measurement, then retain the existing scale/center/ground contract; configure only Gear with +X.

**Tech Stack:** TypeScript, Three.js, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-character-forward-axis-design.md`

## Global Constraints
- Canonical forward is local +Z.
- Default source forward is +Z.
- Gear source forward is +X and maps to +Z using a -π/2 Y rotation.
- Do not modify source/runtime GLB bytes or gallery camera presets.
- Do not generate/download assets or spend Meshy/Tripo credits.

## Review Focus
- Invalid axis option at runtime: reject unsupported values rather than silently applying a wrong orientation.
- Non-origin model root: preserve existing parent/root transform semantics while applying local orientation.
- Asymmetric bounds: compute center and ground after rotation, not before.
- Repeated normalization: the operation is intentionally one-shot; JSDoc now documents that rotation/scaling/centering accumulate on repeat calls.
- Vertical-only geometry: keep existing invalid-height rejection behavior independent of axis selection.

---

### Task 1: Shared forward-axis normalization and Gear configuration

**Files:**
- Modify: `src/game/character/model-bounds.ts`
- Modify: `src/game/character/external-runtime.ts`
- Test: `src/game/character/model-bounds.test.ts`

**Interfaces:**
- Consumes: `normalizeCharacterModel(root: THREE.Object3D, targetHeight: number)`
- Produces: `CharacterForwardAxis = '+Z' | '+X' | '-Z' | '-X'`; `normalizeCharacterModel(root, targetHeight, options?: { readonly forwardAxis?: CharacterForwardAxis })`

- [x] **Step 1: Write failing test for +X-to-+Z orientation**
  Add a test using a 4×2×1 box centered at the origin. Normalize with `{ forwardAxis: '+X' }`; assert normalized bounds have Z extent greater than X extent, target height is preserved, and minimum Y is zero.

- [x] **Step 2: Write failing test for default +Z preservation**
  Add a test using a 1×2×4 box. Normalize without options; assert normalized bounds have Z extent greater than X extent and existing centering/grounding behavior remains intact.

- [x] **Step 3: Run focused tests and verify RED**
  Run: `pnpm vitest run src/game/character/model-bounds.test.ts`
  Expected: FAIL because the normalizer does not accept/apply the forward-axis option.

- [x] **Step 4: Implement typed axis conversion**
  Add the four-value `CharacterForwardAxis` type and optional options argument in `model-bounds.ts`. Map +Z to 0, +X to -Math.PI/2, -Z to Math.PI, and -X to Math.PI/2 around Y. Apply the rotation before source bounds are measured. Validate runtime axis values.

- [x] **Step 5: Configure Gear**
  Change only the Gear call in `loadStaticCharacterIntoGroup` to pass `{ forwardAxis: '+X' }`. Leave humanoid call sites unchanged.

- [x] **Step 6: Run focused tests and verify GREEN**
  Run: `pnpm vitest run src/game/character/model-bounds.test.ts`
  Expected: PASS, including existing normalization and skinned-bounds tests.

- [x] **Step 7: Run repository verification**
  Run: `pnpm typecheck` and `pnpm test`
  Expected: both commands exit 0. If package scripts differ, inspect `package.json` and use the exact equivalent scripts; record any adjustment.

- [x] **Step 8: Review and commit**
  Inspect the complete diff for scope, ensure only the three listed source/test files changed, and commit with message `fix: normalize character forward axes`.

## Final Review
- Confirm default +Z callers are unchanged.
- Confirm Gear alone declares +X.
- Confirm rotation occurs before bounds, scaling, centering and grounding.
- Confirm no GLB or gallery-camera changes.
- Run the focused test, typecheck and unit suite again on the final commit.
- External code review completed; actionable feedback addressed with sign-sensitive axis tests, per-static-character axis metadata, invalid-axis tests, and the one-shot contract. Re-run CI and verify no unresolved threads before merge.
