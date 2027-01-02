# World Resident Patrol Implementation Plan

> Required Superpowers: `using-superpowers`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`. Confirm RED before production code.

**Issue:** #356

**Design:** `docs/superpowers/specs/2027-01-02-world-resident-patrol-design.md`

## Task 1 — RED contract

Files:
- Add `src/game/world/residents/patrol.test.ts`

Steps:
1. Import `calculateVillageResidentPatrolPosition` from the not-yet-existing `./index`.
2. Assert fixed X/Z coordinates for Leon (index 0), guard (index 7), and an ordinary resident.
3. Assert stable repeated inputs produce stable results and that changing time changes the position.
4. Commit design/plan/test only.
5. Exact-head CI #53222215222 confirmed the expected RED: only TS2305 for the missing Residents barrel export; existing unit tests passed.

## Task 2 — GREEN pure function

Files:
- Add `src/game/world/residents/patrol.ts`
- Update `src/game/world/residents/index.ts`
- Update `src/game/world/index.ts`

Steps:
1. Transcribe the exact pace/radius/phase/X/Z formula from main.
2. Export only the function and plain input/output types from Residents and World public barrels.
3. Run focused tests, typecheck, unit and build.

## Task 3 — Main integration

Files:
- Update `src/main.ts`
- Update `src/architecture/dependency-boundaries.test.ts`

Steps:
1. Replace only the two X/Z assignment statements with a call to the World public function.
2. Keep Y terrain/bob, yaw rotation, gestures, animations, movement speed and mixer updates untouched.
3. Ensure the main import uses `./game/world`, not a nested path.
4. Add architecture assertion for the World public entrypoint.
5. Verify old and new formulas are identical for representative indices/times.

## Task 4 — Review and integration

1. Review exact diff for changed behavior or moved ownership.
2. Run complete exact-head CI and same-HEAD Preview.
3. Resolve any valid review comments and keep Draft until all merge gates pass.
4. Update Issue #125 with the evidence.
