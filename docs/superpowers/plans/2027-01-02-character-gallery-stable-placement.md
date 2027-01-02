# Character Gallery Stable Placement Diagnostics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox syntax.

**Goal:** Repair the gallery placement E2E by exposing real stable position/rotation diagnostics and comparing those instead of animated rootY.

**Architecture:** Add three read-only fields to the existing `characterPlacements` snapshot. Keep actor/game/gallery behavior unchanged. Update the E2E to verify these fields exist and remain stable after gallery camera/motion previews and character switching.

**Tech Stack:** TypeScript, Playwright, Three.js debug snapshots, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-character-gallery-stable-placement-design.md`

## Global Constraints

- `rootX = actor.position.x`, `rootZ = actor.position.z`, `rotationY = actor.rotation.y`.
- Keep `rootY` in the debug payload, but exclude it from stable placement equality because it is animated.
- Keep all gallery view preset, animation preview, character switch, visibility and gameplay restoration steps.
- No production actor position or animation state changes.
- No timeout increases or weakened assertions.

## Review Focus

- Missing-field regression: rootX/rootZ/rotationY must be finite numbers, not undefined.
- Animated Y: not part of stable placement comparison; ensure it remains available as a separate diagnostic.
- Placement stability: rootX/rootZ/rotationY remain equal for non-roaming actors; IDs and visibility remain equal for all actors. Do not freeze or alter resident patrol behavior to satisfy the test.
- Debug API additive compatibility: retain all existing properties.

---

### Task 1: Establish RED

**Files:**
- Modify: `e2e/smoke.spec.ts`

- [ ] Step 1: Compare root position/rotation only for non-roaming party/story actors. Village residents (`villager:*`) continue their normal patrol updates while the gallery is open; compare every actor's ID/visibility separately so restoration remains covered.
- [ ] Step 2: Add finite-number assertions for rootX/rootZ/rotationY on the initial gameplay placement list and on Leon's before snapshot.
- [ ] Step 3: Use the new lightweight `characterTransforms` property (without the bounds-heavy debug flag) for each snapshot; commit test-only RED and confirm the missing-property diagnostic.

### Task 2: GREEN debug diagnostics

- Add `characterTransforms` to the debug type and compute it from actor root transforms/visibility only, without `getCharacterModelBounds` or projected camera calculations.

**Files:**
- Modify: `src/main.ts`

- [ ] Step 1: Add numeric `rootX`, `rootZ`, `rotationY` properties to the `characterPlacements` declaration in `Window.__gameDebug`.
- [ ] Step 2: Populate them from `actor.position.x`, `actor.position.z`, and `actor.rotation.y` in the debug snapshot.
- [ ] Step 3: Keep `rootY`, bounds and ground diagnostics unchanged.
- [ ] Step 4: Run focused Chromium group 2 and WebKit group 1; expected PASS.

### Task 3: Whole-branch verification

- [ ] Step 1: Run typecheck, all unit tests and production build.
- [ ] Step 2: Run full Chromium/WebKit E2E and Character Gallery Visual Review.
- [ ] Step 3: Verify exact-head Preview and review.
- [ ] Step 4: Merge only when every exact-head job passes and review threads are clear.