# Game Shell Bootstrap Composition Design

## Intent
Make the renderer's required boot and mount DOM dependencies explicit at the bootstrap boundary, removing the last direct `#boot` and `#app` lookups from `main.ts`.

## Goals
- Resolve `#boot` and `#app` exactly once through a small bootstrap composition function.
- Return typed required references consumed by the existing `createGameRenderer`.
- Fail fast with selector-specific errors if either required element is absent.
- Preserve renderer initialization and boot-overlay behavior exactly.

## Non-goals
- Do not change WebGL fallback text, renderer configuration, pixel ratio, sizing, or insertion order.
- Do not change boot overlay lifecycle, scene lifecycle, or application state.
- Do not add a generic DOM lookup framework.

## Approaches
1. **Keep resolving the elements in `main.ts`:** rejected because the bootstrap module already receives injected references and the local selector helper hides a required dependency.
2. **Add a focused bootstrap composition resolver for the two required shell elements:** selected. It makes the bootstrap contract explicit with minimal change.
3. **Make `createGameRenderer` query the DOM itself:** rejected because it would hide dependencies and weaken the existing injected renderer factory.

## Design
- Add a small module under `src/app/bootstrap` that accepts a root with `getElementById` and returns `boot` and `app` references.
- Use selector-specific required-element errors for missing `#boot` or `#app`.
- Keep `createGameRenderer` unchanged; `main.ts` passes the resolved references to its existing options.
- Preserve the exact renderer creation, pixel ratio, asset configuration, sizing, WebGL settings, and DOM prepend sequence.

## Constraints
- Implementation follows the existing bootstrap test patterns and is queued behind any shared `main.ts` changes.
- Follow Superpowers TDD: tests first, observed RED, then minimal implementation.
- Verify exact-head GitHub Actions; do not claim local execution or physical iPhone Safari verification.
