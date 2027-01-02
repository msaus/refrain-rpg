# Character Gallery Stable Placement Diagnostics Design

Date: 2027-01-02
Issue: #346

## Intent

Make the Character Gallery E2E placement regression meaningful and deterministic. The current test expects root X/Z and rotation fields that the debug payload does not expose, then compares `rootY`, even though rootY is explicitly animated. The test currently passes undefined fields and can fail from a harmless animation phase difference.

## Current state

- `src/main.ts` builds `characterPlacements` in the optional `window.__gameDebug(true)` payload.
- The payload exposes id, loaded/visible flags, rootY, bounds, normalized height, sampled ground height and ground gap, but not rootX, rootZ or root rotation.
- `e2e/smoke.spec.ts` maps `rootX`, `rootZ` and `rotationY` despite those keys being absent, so the test receives `undefined` for the fields intended to protect placement.
- The same before/after snapshot includes rootY, which changes due to idle bobbing/animation even when gameplay placement is unchanged.

## Selected design

- Add `rootX`, `rootZ` and `rotationY` to each read-only placement debug record using `actor.position.x`, `actor.position.z` and `actor.rotation.y`.
- Add a separate lightweight `characterTransforms` snapshot containing only ID, root X/Z, root rotation and visibility; E2E placement/restoration checks use it instead of repeatedly computing model bounds through `__gameDebug(true)`.
- Extend the declared `Window.__gameDebug` characterPlacements element type with the three numeric fields.
- Compare `rootX`, `rootZ` and `rotationY` only for non-roaming party/story actors. Village residents (`villager:*`) continue their normal patrol updates while the gallery is open, so their live transforms are intentionally not stable.
- Compare the `id` and `visible` state for every actor, including roaming residents, before and after closing the gallery so visibility restoration remains covered.
- Assert that rootX/rootZ/rotationY are finite numbers before interacting with the gallery, so the E2E cannot silently pass on undefined values.
- Keep rootY available in debug output for existing diagnostics but do not compare it for gallery stability because it is intentionally animated.

## Approaches considered

1. Add missing stable fields to the existing debug payload and compare them in E2E — selected. This preserves the debug surface as an additive diagnostic and makes the current test verify the stated behavior.
2. Freeze or pause character animation while taking snapshots — rejected because it changes gameplay/gallery timing and hides the real animated state.
3. Compare rootY with a tolerance — rejected because Y includes intentional bobbing and terrain animation and is not a stable placement coordinate; it would preserve a weaker assertion.

## Constraints

- No actor positions, resident patrol, model normalization, animation playback, terrain calculation, camera controls, gallery selection or visibility behavior may change.
- Debug values are snapshots only; no mutable references or side effects. `characterTransforms` must not call model-bounds traversal or gallery projection calculations.
- Preserve all existing gallery view, motion preview, model switching and post-close restoration assertions.
- Do not increase timeouts or relax assertions.
- The separate keyboard-blur recurrence in Issue #231 is not part of this change.

## Verification

1. RED: add an E2E assertion that every captured placement has finite rootX/rootZ/rotationY before adding the debug fields; the focused WebKit/Chromium gallery shard should fail because current fields are undefined.
2. GREEN: expose the three additive debug fields and update snapshots to use them while excluding animated rootY.
3. Run focused Chromium group 2 and WebKit group 1 E2E tests; verify roaming-resident transforms are excluded but their IDs/visibility remain compared. Then run typecheck/unit/build and full exact-head CI.
4. Review changes and merge only with exact-head CI, Preview and review gates green.