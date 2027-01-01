# Nested World Feature Entry Architecture Guards — Implementation Plan

> Follow Superpowers test-driven-development, executing-plans, requesting-code-review, and verification-before-completion.

Goal: Add test-only regression guards for nested World/Trees and World/Props public entry points without changing runtime code.

Architecture: src/game/world/index.ts is the parent consumer-facing World facade. It must re-export nested Trees and Props only via ./trees and ./props. Each nested feature owns a narrow index.ts. Shared architecture registration prevents other modules from importing implementation files directly.

Design: docs/superpowers/specs/2027-01-01-trees-architecture-guard-design.md

## Dependency order

1. PR #326 / Composition and PR #320 / Persistence have both merged.
2. Refresh main at `4ede36bda2db80f3addbaebb6e193c19e41efec9` and add the World nested-entry guard now.
3. PR #332 / Dialogue Session waits until this guard integrates before it edits the shared architecture test.

## Task 1 — TDD RED

File: src/architecture/dependency-boundaries.test.ts

1. Add a test requiring both resolve(gameRoot, 'world/trees') / world/trees/index.ts and resolve(gameRoot, 'world/props') / world/props/index.ts to be present in featureEntrypoints.
2. Add focused assertions that src/game/world/index.ts imports ./trees and ./props and resolves them to the corresponding index.ts files.
3. Reject direct World-facade imports to ./trees/tree-asset-runtime, ./props/village-props, and ./props/royal-town-props.
4. Run exact-head GitHub Typecheck/Unit/Build and confirm RED is caused by missing nested feature registrations only. Do not infer RED from source shape.

## Task 2 — GREEN

File: src/architecture/dependency-boundaries.test.ts

1. Add both nested entries to featureEntrypoints.
2. Keep all RED assertions unchanged.
3. Verify findFeatureDeepImports() reports no external implementation deep imports.
4. Do not modify src/game/world/index.ts, src/game/world/trees/index.ts, src/game/world/props/index.ts, src/main.ts, or runtime/test implementation files.

## Task 3 — Verification and review

1. Run exact-head typecheck, unit tests, and production build.
2. Verify applicable E2E/visual jobs and Workers Build; accurately record path-filtered skips.
3. Verify exact-head Cloudflare Preview.
4. Self-review Critical/Important/Minor and validate all review findings. Resolve valid threads only after the fix is on the verified HEAD.
5. Keep Draft until all CI, Preview, mergeability, and review gates pass.
6. After merge, verify merge SHA, main push CI, and production deployment.

## Constraints

- No production-source or focused-test changes.
- Preserve Tree materials, canopy defaults/seeds/transforms, normalization, loading/error semantics, collisions, scene ownership, and disposal.
- Preserve Props placement IDs/coordinates/rotation/radius, geometry, collision registration, and disposal.
- No new dependencies, service classes, generic layers, or abstractions.
- No local test execution or physical iPhone Safari verification is claimed when unavailable.
- Keep Issue #329 synchronized with this design and plan.

## TDD execution record (2027-01-02)
- PR #316, #328, #326, and #320 are integrated on current main. Main is `4ede36bda2db80f3addbaebb6e193c19e41efec9`.
- The merged feature registry now includes House Interior Session, Composition, and Persistence. This PR adds the nested World Trees and Props entries only.
- PR #332 (Dialogue Session) is intentionally sequenced after this PR to avoid parallel modifications of `src/architecture/dependency-boundaries.test.ts`.


## TDD evidence (2027-01-02)
- RED run #53184573251: exactly two expected failures, one for the missing Trees registration and one for the missing Props registration. 55/56 files passed; 443/445 tests passed. TypeScript compilation succeeded.
- GREEN change adds only the two nested World feature entries immediately after the outer World entry. The RED test cases remain byte-for-byte unchanged; production runtime and focused feature tests are untouched.
