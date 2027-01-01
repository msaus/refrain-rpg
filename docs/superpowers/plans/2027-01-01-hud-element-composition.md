# HUD Element Composition — Implementation Plan

> Follow Superpowers test-driven-development and verify the exact HEAD through GitHub Actions.

**Goal:** Finish Issue #265 by removing the last repeated DOM lookup for the HUD objective element.

**Baseline:** PR #326 already composes all five HUD references. The only production gaps are two `$('objective')` writes in `src/main.ts`; the existing composition test already verifies every requested ID occurs once and the exact reference identities.

**Design:** `docs/superpowers/specs/2027-01-01-hud-element-composition-design.md`

## Task 1 — TDD RED

File: `src/architecture/dependency-boundaries.test.ts`

1. Add a focused test that reads `src/main.ts` and rejects direct `$()` lookups for `hp`, `mp`, `memory`, `objective`, and `interact`.
2. Run exact-head GitHub Actions and verify the only new failure is the two existing `$('objective')` call sites.

## Task 2 — GREEN

File: `src/main.ts`

1. Replace the two `$('objective').textContent` writes with `hudPanelElements.objective!.textContent`.
2. Preserve both exact strings and their chapter-stage timing.
3. Keep the test unchanged; do not change the HUD composition contract or its existing lookup/identity test.

## Task 3 — Verification and review

1. Verify TypeScript, unit tests, production build, E2E, and visual review statuses.
2. Run exact-head Cloudflare Preview.
3. Self-review Critical/Important/Minor and validate any PR comments against code.
4. Resolve fixed review threads and merge only with exact-head CI success, Preview success, and mergeability.

## Constraints

- No changes to `HudPanelElements`, `renderHudPanel`, DOM markup, CSS, controls, or world marker logic.
- No new feature layer/controller or dependency.
- No local execution or physical iPhone Safari verification is claimed.

## TDD execution evidence (2027-01-02)
- RED: run #53185819304 failed only the new `main.ts` direct HUD lookup assertion; 446/447 tests and 55/56 files passed. The two failing source locations were the objective writes in chapter progression.
- GREEN: change exactly those two assignments to use `hudPanelElements.objective!`. No HUD composition lookup, type, markup, presentation, or objective text changed. The existing one-time selector sequence/identity test remains unchanged.
