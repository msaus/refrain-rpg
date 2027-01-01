# House Interior Session Feature Boundary Design

Date: 2027-01-01
Issue: #313
Parent: #125

## Intent

Place the house-interior transition policy and its focused tests behind one feature folder/public entry point. This is an application-world organization change, not a move of scene construction or Three.js resource ownership.

## Current state

- `src/app/world/house-interior-session.ts` owns the value types and pure transition resolver.
- `src/app/world/house-interior-session.test.ts` verifies entry/exit boundary behavior.
- `src/main.ts` is the only external consumer; it creates house/interior groups, transforms world positions to local coordinates, finds candidate doorways, applies visibility, and owns collision/lifecycle/resource cleanup.
- The resolver only chooses a `none`, `enter`, or `exit` transition from supplied local-position values.

## Selected design

- Move `house-interior-session.ts` and its test into `src/app/world/house-interior-session/`.
- Add `index.ts` exporting `resolveHouseInteriorTransition` and the existing public types.
- Keep the main import specifier `./app/world/house-interior-session` unchanged. Once the root-level `house-interior-session.ts` is deleted, TypeScript resolves the same specifier to the same-named folder's `index.ts`, avoiding a runtime/composition change and avoiding a concurrent `main.ts` edit with PR #315.
- Add an architecture assertion ensuring main resolves the directory specifier to `index.ts`, not the implementation path.
- Keep implementation and test contents unchanged where possible so Git detects pure renames.

## Ownership boundary

The feature contains only transition value types and policy:
- doorway entry predicate;
- active-interior exit predicate;
- transition result union and IDs.

The application composition/runtime retains:
- house and interior registration;
- scene groups, transforms and visibility;
- candidate iteration and world-to-local coordinate conversion;
- Three.js geometry/furniture;
- collision circles and resource disposal;
- story/UI messages.

## Behavior invariants

- Entry requires `abs(localX) < 2.4`, `localZ > 1.2`, and `localZ < 4.4`.
- While an interior is active, exit requires `abs(localX) > 5.4` or `abs(localZ) > 5.0`.
- Exact equality at thresholds remains inside/outside according to current strict comparisons.
- Transition shapes remain `{ type: 'none' }`, `{ type: 'enter', interiorId }`, and `{ type: 'exit', interiorId }`.

## Alternatives considered

1. Move the session module/test into the `house-interior-session` feature folder and add a narrow barrel — selected to make its ownership explicit while preserving app-layer responsibility.
2. Move the interior geometry, collision and scene cleanup code into this feature — rejected because it would mix Three.js resource ownership with the pure transition policy and broaden the refactor.
3. Promote it into the pure `src/game/world` package — rejected because the current module is an application session policy, not a game-domain rule independent of application orchestration.

## Verification

After PR #315 integrates, add the architecture assertion for the unchanged main import resolving to the new folder `index.ts` and verify that regression contract in GitHub Actions. In the current parallel slice, the moved focused test imports `./index` first; verify its expected RED before moving the production implementation and adding the barrel. Confirm both the original transition tests and the public-entry boundary test pass. Verify typecheck, full unit suite, production build, relevant Chromium/WebKit E2E, exact-head preview deployment, and self-review. Merge only with green exact-head CI, preview deployed for the final HEAD, mergeable PR, and zero unresolved review threads.

No local execution or physical iPhone Safari verification is claimed.
