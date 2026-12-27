# DDD / Feature-Boundary Architecture Design

Date: 2026-12-27
Status: Proposed; awaiting user review

## Intent
Restructure the existing TypeScript/Three.js game so domain rules, application use cases, rendering/runtime adapters, and UI composition have explicit boundaries without changing gameplay or character presentation.

## Current state
The default branch has a flat `src/game/` directory containing character, battle, dialogue, world, party, asset lifecycle, model normalization, and rendering-related modules. `src/main.ts` imports these modules directly and owns broad application composition and runtime setup. The project uses Vite, TypeScript, Three.js, Vitest, and Playwright.

## Goals
- Organize code by bounded context: character, battle, dialogue, world, and party.
- Within contexts, distinguish `domain`, `application`, `infrastructure`, and `presentation` only where justified.
- Keep pure domain rules independent of Three.js, DOM, loaders, and browser APIs.
- Keep Three.js rendering, GLTF loading, animation, scene lifecycle, and asset disposal in adapters/infrastructure.
- Reduce `src/main.ts` to bootstrap/composition over time.
- Preserve gameplay behavior, asset paths, Cloudflare static-asset delivery, and public debug/E2E contracts.
- Retain colocated tests and fast unit verification.

## Non-goals
- No gameplay feature additions, asset regeneration, framework migration, ECS rewrite, or new dependency solely for folder naming.
- No big-bang rewrite of `main.ts`.
- No requirement for empty layers in contexts that do not need them.

## Proposed structure
```text
src/
  app/{bootstrap,composition}/
  contexts/
    character/{domain,application,infrastructure,presentation}/
    battle/{domain,application,infrastructure,presentation}/
    dialogue/{domain,application,presentation}/
    world/{domain,application,infrastructure,presentation}/
    party/{domain,application,presentation}/
  shared/{domain,application,infrastructure}/
  main.ts
  style.css
  vite-env.d.ts
```
Placement is determined by responsibility and imports, not filename. Pure battle calculations belong in domain; Three.js character loading/normalization/disposal in infrastructure; DOM panels and input bindings in presentation; cross-context orchestration in application or app composition.

## Dependency rules
1. Domain depends only on domain/shared primitives; never Three.js, DOM, loaders, or infrastructure.
2. Application coordinates domain behavior through ports/interfaces and owns no rendering details.
3. Infrastructure implements ports and may depend on Three.js/browser APIs/external formats.
4. Presentation translates input and state into UI/scene interactions, not domain rules.
5. Contexts do not deep-import another context's internals; use explicit application interfaces/events.
6. `app/composition` is the composition root and may wire concrete implementations.

## Migration strategy
Use incremental strangler migration, one cohesive context at a time. Map imports/responsibilities, add or adjust boundary tests first, move the smallest cohesive set, update imports, run typecheck/unit/build and relevant E2E, then review dependency direction. Do not combine unrelated behavior changes with moves.

## Acceptance criteria
- Existing behavior tests remain meaningful and pass.
- TypeScript and production builds pass.
- Relevant Chromium and WebKit E2E pass for changed paths.
- No domain module imports Three.js, DOM, or infrastructure.
- No new cross-context cycles or deep internal imports.
- `main.ts` is materially reduced to bootstrap/composition.
- Asset URLs, character normalization, loading/disposal lifecycle, and debug contracts remain intact.
- Final context boundaries and dependency rules are documented.

## Alternatives considered
1. Global layer-first folders: recognizable, but creates large cross-feature directories and weak ownership.
2. Feature/bounded-context first with justified layers inside (selected): cohesive ownership and visible dependency direction.
3. Keep flat `src/game` and rename files: low churn but does not solve ownership or dependency boundaries.

Selected: feature-first contexts with only justified internal layers, balancing discoverability, incremental migration, and testability.
