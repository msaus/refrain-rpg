# Chapter Interaction Resolver Implementation Plan

> Required Superpowers workflow: `using-superpowers`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`. Confirm RED before production implementation.

**Goal:** Extract stage/proximity-based chapter interaction choices from `main.ts` into a pure application feature, without changing story content or runtime side effects.

**Issue:** #354

**Design:** `docs/superpowers/specs/2027-01-02-chapter-interaction-resolver-design.md`

## Task 1 — RED contract tests

Files:
- Add `src/app/world/chapter-interaction/resolve.test.ts`

Steps:
1. Import `resolveChapterInteraction` from the not-yet-existing `./index`.
2. Cover stages 0–7, the distinct encounter commands, all state patches, resident fallback and guidance fallback.
3. Assert the authored dialogue/speaker and completion/guidance content; do not calculate expected values with production code.
4. Verify story proximity has priority over resident dialogue, and resident dialogue has priority over guidance.
5. Commit design/plan/test only.
6. Run exact-head CI and confirm the only TypeScript diagnostic is TS2307 for the missing `./index`.

## Task 2 — GREEN pure resolver

Files:
- Add `src/app/world/chapter-interaction/chapter-interaction.ts`
- Add `src/app/world/chapter-interaction/index.ts`

Steps:
1. Define plain proximity and optional resident-dialogue input types.
2. Define a discriminated decision union for dialogue, forest encounter, party trial and message.
3. Transcribe the existing stage-order, exact dialogue text, state patches and fallback guidance.
4. Keep the resolver deterministic, side-effect free and free of Three.js/DOM/runtime imports.
5. Run focused and full unit/type/build checks.

## Task 3 — Composition-root integration

Files:
- Modify `src/main.ts`
- Modify `src/architecture/dependency-boundaries.test.ts`

Steps:
1. Keep the existing dialogue-active and battle-active early returns.
2. Compute the same target distances and nearest-resident selection, then pass plain values to the resolver.
3. Apply its optional state patch and handle decisions with a switch.
4. Keep all model loading, enemy visibility/position, animation, battle-action panel and HUD operations in main.
5. Register `src/app/world/chapter-interaction/index.ts` in the architecture feature guard and test the main import uses only that public entry.
6. Verify every dialogue string, distance threshold, state update and side effect against the pre-extraction interact().

## Task 4 — Full verification/review

1. Run typecheck, unit tests, production build and all existing static/asset validation.
2. Run full Chromium/WebKit E2E and all Character Gallery Visual Review groups.
3. Check for behavior regression in stages 0–8, resident fallback and busy-state early returns.
4. Review Critical / Important / Minor findings and resolve all valid threads.
5. Require exact-head CI, same-HEAD Cloudflare Preview, mergeability and zero unresolved review threads before merge.
6. Update Issue #125 with implementation/verification evidence.
