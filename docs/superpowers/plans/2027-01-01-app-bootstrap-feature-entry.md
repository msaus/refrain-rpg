# App Bootstrap Feature Entry Implementation Plan

> Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion.

**Goal:** Add a public Bootstrap entry point for renderer setup and WebGL context lifecycle functions without changing behavior.

**Architecture:** `src/app/bootstrap/` owns stateless initialization helpers. `main.ts` remains the composition root and owns live renderer/scene/animation-loop state.

**Spec:** `docs/superpowers/specs/2027-01-01-app-bootstrap-feature-entry-design.md`

## Global constraints

- Preserve all existing values, call order, error behavior, event semantics, and disposer behavior.
- Do not move live renderer, scene, animation loop, or runtime ownership out of `main.ts`.
- No services, containers, classes, new dependencies, or extra layers.
- Do not edit `src/architecture/dependency-boundaries.test.ts` until PR #315 integrates.
- Keep implementation source files unchanged.

## Task 1 — Public entry contract (TDD RED)

Files:
- `src/app/bootstrap/create-game-renderer.test.ts`
- `src/app/bootstrap/renderer-context-lifecycle.test.ts`

Steps:
1. Change both function imports to `./index`.
2. Import and use `RenderPixelRatioOptions`, `CreateGameRendererOptions`, and `GameRendererTarget` through `./index` in the renderer test.
3. Import and use `RendererContextLifecycleTarget` through `./index` in the context-lifecycle test.
4. Do not add the barrel or modify production code.
5. Verify expected TS2307 missing `./index` in exact-head Actions.

## Task 2 — Public entry implementation (GREEN)

Files:
- Add `src/app/bootstrap/index.ts`.
- Update `src/main.ts` to import the existing three functions and four public types through `./app/bootstrap` rather than both implementation files.

Steps:
1. Export `createGameRenderer` and `resolveRenderPixelRatio` plus `CreateGameRendererOptions`, `GameRendererTarget`, and `RenderPixelRatioOptions`.
2. Export `registerRendererContextLifecycle` plus `RendererContextLifecycleTarget`.
3. Keep both implementation modules unchanged.
4. Replace only the two existing `main.ts` imports with one import from `./app/bootstrap`; keep all call sites and ordering unchanged.
5. Verify type contracts and focused tests through the public entry.

## Task 3 — Verification and review

1. Search for references to implementation filenames; outside the internal barrel and their own tests, callers should use the public Bootstrap entry.
2. Verify focused tests, typecheck, full unit suite, and production build.
3. Verify exact-head Actions and applicable Preview.
4. Self-review Critical / Important / Minor; validate all review comments and resolve fixed threads.
5. After PR #315 integrates, add the shared architecture test for app/bootstrap public entry.
6. Update Issue #323 and parent Issue #125 with exact evidence.

## Completion criteria

- `main.ts` imports Bootstrap functions from `./app/bootstrap`.
- Both focused tests import from `./index`.
- Public index exports only current functions and the interfaces required by callers.
- Both implementation module blobs remain unchanged.
- Exact-head required CI gates pass; no unresolved valid review threads remain.
