# House Interior Transition Domain Policy — Implementation Plan

Date: 2027-01-02
Issue: #400
Spec: `docs/superpowers/specs/2027-01-02-house-interior-transition-domain-design.md`

## Global constraints

- Preserve all existing transition behavior and strict comparison boundaries.
- Keep the resolver pure and free of Three.js/browser/runtime dependencies.
- Keep runtime state, scene ownership and transition application in `src/main.ts`.
- Use only the public World/Buildings entry points from outside the feature.
- TDD is mandatory: test-only RED checkpoint before production implementation.

## Task 1 — Add focused domain tests (RED)

1. Add `src/game/world/buildings/interior-transition.test.ts` importing `resolveHouseInteriorTransition` from `./index`.
2. Cover:
   - no candidate returns `none`;
   - a candidate within doorway bounds enters the candidate ID;
   - exact X boundary 2.4 is rejected;
   - exact Z boundaries 1.2 and 4.4 are rejected;
   - active interior remains active at exact X/Z exit bounds;
   - crossing either exit bound returns `exit` with the active interior ID;
   - active-interior evaluation takes precedence over an entry candidate.
3. Run the focused test and verify RED is specifically caused by the missing resolver export from the Buildings entry point.
4. Commit/push the test-only checkpoint and record the exact failing Actions run.

## Task 2 — Implement the pure Buildings policy (GREEN)

1. Add `src/game/world/buildings/interior-transition.ts`, preserving the current function and public type contracts.
2. Export the resolver and types from `src/game/world/buildings/index.ts`.
3. Export the same public API from `src/game/world/index.ts`.
4. Move the existing tests out of the app feature after the new focused domain tests cover the full behavior.
5. Remove `src/app/world/house-interior-session/`.

## Task 3 — Integrate and enforce architecture

1. Change the resolver import in `src/main.ts` to `./game/world`; leave the call and application effects unchanged.
2. Add the policy module to the pure-module allowlist.
3. Remove the obsolete app feature from the feature-entrypoint inventory.
4. Replace the app-entrypoint assertion with a test that verifies main imports through `./game/world`, resolves to `src/game/world/index.ts`, and does not deep-import the Buildings implementation.
5. Run focused tests, full unit tests, typecheck and production build.

## Verification and review

- Capture the expected RED before implementation and GREEN after implementation.
- Verify all strict boundary cases and exact transition payloads.
- Run full unit tests, typecheck and production build.
- Verify exact-head GitHub Actions and same-head Cloudflare Preview.
- Inspect all changed files and run Critical / Important / Minor self-review if no independent reviewer tool is available.
- Validate any PR comments against source and tests; fix genuine findings and resolve their threads.
- Do not merge unless required CI passes, PR is mergeable, and no valid unresolved review findings remain.
