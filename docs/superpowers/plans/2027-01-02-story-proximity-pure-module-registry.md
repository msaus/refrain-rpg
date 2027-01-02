# Story Proximity Pure Module Registration — Plan

**Goal:** Register the new Game Story proximity module as pure and prevent the omission from recurring.

**Spec:** `docs/superpowers/specs/2027-01-02-story-proximity-pure-module-registry-design.md`

## Constraints
- Do not change production behavior.
- Preserve all current feature-entrypoint ordering.
- Do not duplicate `findFeatureDeepImports()` or add another expensive whole-project scan.
- Keep the registration explicit.

### Task 1 — RED
- Add an architecture test named `registers chapter proximity as a pure Game Story module`.
- Assert `pureModulePaths` contains the resolved path `src/game/story/chapter-proximity.ts`.
- Run the focused architecture suite and observe the expected assertion failure while the registry remains unchanged.

### Task 2 — GREEN
- Add `src/game/story/chapter-proximity.ts` to `pureModulePaths`.
- Re-run the focused architecture test and confirm it passes.

### Task 3 — Verify
- Run all unit tests, typecheck and production build.
- Inspect PR comments and review threads.
- Verify exact-head CI and Cloudflare Preview.
- Create the PR with `Closes #412`, RED/GREEN evidence, and links to this design and plan.
