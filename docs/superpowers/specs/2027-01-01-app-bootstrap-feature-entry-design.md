# App Bootstrap Feature Entry Design

Date: 2027-01-01
Issue: #323
Parent: #125

## Intent

Expose the existing renderer setup and WebGL context lifecycle helpers through one application Bootstrap feature entry point. The feature owns initialization helpers; `main.ts` remains the composition root and owns the live renderer, scene, animation callback, and runtime lifecycle.

## Current state

- `src/app/bootstrap/create-game-renderer.ts` owns pixel-ratio selection and construction/configuration/mounting of a renderer.
- `src/app/bootstrap/renderer-context-lifecycle.ts` owns WebGL context lost/restored listener registration and listener cleanup.
- Two focused test files cover the behavior of these helpers.
- `src/main.ts` directly imports both implementation files and is the only known external consumer.

## Approaches considered

1. **Add `src/app/bootstrap/index.ts` — selected.** Export the existing functions and public option/target interfaces, and route both focused tests and `main.ts` through the feature entry. This removes direct implementation-path dependencies without moving responsibility or changing runtime behavior.
2. Move renderer construction or the live renderer into Bootstrap — rejected. `main.ts` already owns the runtime instance, scene, animation loop, asset configuration callbacks, and lifecycle registrations. Moving those would expand scope and blur composition ownership.
3. Introduce a Bootstrap service/container — rejected. The existing functions are small, stateless boundaries; a service would add indirection without owning mutable state or resources.

## Goals

- Add one public entry for existing Bootstrap functions and interfaces.
- Make `main.ts` depend on `./app/bootstrap`.
- Make both focused test files use their public `./index`.
- Preserve implementation modules and runtime behavior unchanged.

## Non-goals

- No changes to renderer configuration values, DPR calculation, WebGL error handling, or context event behavior.
- Do not move scene/animation loop/runtime ownership out of `main.ts`.
- Do not add classes, services, containers, dependencies, or abstractions.
- Do not edit the shared architecture test until PR #315 integrates.

## Behavior invariants

- Diagnostic DPR remains exactly 1; normal DPR remains capped at 1.2 on compact screens and 1.5 otherwise, with zero falling back to 1.
- Renderer creation failures still set the Japanese boot message and rethrow the original error.
- Asset configuration remains after pixel-ratio setup and before size/shadow/color/tone mapping configuration.
- Renderer element is prepended only after configuration.
- Context loss still prevents default, stops the animation loop, and shows the existing message.
- Context restore still restarts the same animation callback and shows the existing message.
- Disposer removes both event listeners.

## Verification

Use TDD: point both test files to `./index` and type-check exported interfaces before adding the barrel; capture expected TS2307. Then add `index.ts` and update the two `main.ts` imports to `./app/bootstrap`. Run focused tests, typecheck, full unit suite, production build, and exact-head Actions. After PR #315 integrates, add automated architecture coverage for the public app/bootstrap entry. Self-review Critical / Important / Minor; resolve valid findings.

No local execution or physical iPhone Safari verification is claimed.
