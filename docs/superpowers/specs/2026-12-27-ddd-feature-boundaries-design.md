# Feature-Oriented Architecture and Dependency-Boundary Design

Date: 2026-12-27
Status: Approved for incremental execution; PR #114 start gate satisfied by merge commit `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`.

## Intent

Make the growing TypeScript/Three.js RPG easier to navigate and safely extend by organizing source around game capabilities, separating pure game rules from browser/rendering details only where a real boundary exists, and reducing `src/main.ts` to an application entry point over time.

This is an incremental source-organization and dependency-control effort, not a broad DDD makeover.

## Findings from the current repository

- `src/game/` currently mixes battle rules, dialogue, character data and runtime, party behavior, world definitions, Three.js scene helpers, GLB loading, and resource lifecycle.
- `src/main.ts` imports these modules directly and owns substantial initialization, UI/DOM event handling, scene composition, runtime state, and debug/E2E hooks.
- Existing code already contains useful Three.js asset lifecycle work. The migration must preserve its ownership and disposal guarantees rather than duplicate or wrap them.
- The current UI is plain HTML plus TypeScript, not React. Styling is concentrated in `src/style.css`; Tailwind is not installed.

## Goals

- Organize by cohesive game capability and technical responsibility, with explicit ownership and import direction.
- Keep pure rules and state transitions independent of Three.js, DOM, GLTF loaders, and browser APIs.
- Keep rendering, GLB loading, animation mixers, scene lifecycle, and GPU resource ownership in adapters/infrastructure.
- Make application startup and dependency composition explicit; progressively reduce `src/main.ts`.
- Preserve gameplay, visuals, character identity/assets/animations, model normalization and grounding, asset paths, Cloudflare Workers static delivery, save behavior, and public debug/E2E contracts.
- Adopt Tailwind CSS incrementally for ordinary UI layout and responsive styling, while retaining regular CSS for game-specific effects, complex gradients/animations, canvas integration, and browser-specific behavior.

## Non-goals

- Do not label every folder a DDD Bounded Context. Bounded Contexts are domain-model boundaries discovered from distinct language and rules, not synonyms for folders or technical layers.
- Do not create empty Domain/Application/Infrastructure/Presentation layers for every feature.
- Do not manufacture Entities, Value Objects, Aggregates, Repositories, Domain Events, or interfaces without a concrete identity, invariant, persistence, ownership, or collaboration need.
- Do not model decorative houses, trees, lamps, meshes, or visual components as Domain Entities merely because they are objects in the scene.
- Do not treat GLB caches or asset managers as Domain Repositories.
- No gameplay feature additions, asset regeneration, React/React Three Fiber/ECS migration, or dependency added solely to satisfy a folder pattern.
- No big-bang rewrite of `main.ts` and no all-at-once CSS rewrite.

## Proposed structure (illustrative, to be validated against the import graph)

```text
src/
  app/
    bootstrap/
    composition/
  game/
    character/
      domain/          # only pure identity/rules that actually exist
      application/     # actual character use cases/coordinators
      presentation/    # character display adapters where appropriate
    battle/
      domain/          # pure battle/ATB/AI rules and data
    dialogue/
      domain/          # dialogue progression rules/session state
    party/
      domain/          # membership/follow rules when genuinely domain logic
      application/     # party use cases only if needed
    world/
      definitions/     # world/prop/placement data; no forced domain layer
      presentation/    # scene construction/display when appropriate
  infrastructure/
    assets/            # GLB loading, caching, validation, resource ownership
    three/             # shared Three.js adapters/runtime
    persistence/       # storage adapters if warranted
  ui/                  # DOM panels, controls, input bindings
  main.ts
  style.css
```

This is a target vocabulary, not a requirement to create every directory. Exact placement is decided from actual imports, responsibilities, cohesion, and ownership. Feature-specific presentation or infrastructure may stay beside its feature when that is clearer; shared technical adapters belong in shared infrastructure only when they are truly shared.

## DDD and boundary rules

1. A Bounded Context is introduced only when a domain language and model boundary is evidenced; a folder name does not establish one.
2. Domain modules contain game identity, state, invariants, and rules; they must not import Three.js, DOM, GLTF loaders, or infrastructure.
3. Application code coordinates real use cases and ports; do not add an application layer when no orchestration exists.
4. Infrastructure owns external I/O and technical resource lifetimes, including GLB loading/cache and Three.js/GPU resource adapters where shared.
5. Presentation owns visual representation and user interaction translation; a visual component is not automatically a Domain Entity.
6. Cross-feature collaboration uses stable public APIs or explicit application coordinators. Avoid deep imports and dependency cycles; do not add an event bus by default.
7. Entity requires stable identity and lifecycle/state across operations. Value Objects, Aggregates, Repositories, and Domain Events require a demonstrated domain invariant or persistence/collaboration need.
8. Asset template, display instance, and scene-owned procedural resources must retain explicit ownership. Dispose only resources owned by the relevant scope; shared resources use explicit lease/reference ownership.
9. `app/composition` may wire concrete implementations. `main.ts` should ultimately delegate to bootstrap rather than own feature behavior.

## CSS / Tailwind decision

Use Tailwind CSS v4 with the official Vite plugin if the browser support baseline is confirmed to be Safari 16.4 or newer. The current Vite project and plain HTML/TypeScript entry point are compatible with scanning HTML and TS templates. Do not add React.

Migration is incremental:
- Establish a small set of theme tokens for the existing RPG UI palette and spacing.
- Apply utilities to one low-risk UI slice at a time (for example, status/HUD layout).
- Keep semantic component classes and ordinary CSS for complex visuals, pseudo-elements, keyframes, canvas layering, touch behavior, and effects that are clearer in CSS.
- Do not combine Tailwind adoption with DDD file moves in the same change unless a narrowly scoped UI extraction requires it.
- Verify generated CSS size, production build, Chromium and WebKit E2E, and real-device iPhone Safari before broad migration.
- If the supported Safari baseline includes versions earlier than 16.4, evaluate Tailwind v3.4 instead of v4; do not silently assume v4 compatibility.

## Migration strategy

Use an incremental strangler migration. First map imports, responsibilities, runtime ownership, and tests. Establish dependency checks before moving cohesive groups. Move the lowest-risk pure rules first, then feature runtimes and UI ownership, and extract composition last. Keep behavior-preserving moves separate from functional changes. The exact order is determined by the measured dependency graph, not by folder symmetry.

## Acceptance criteria

- A documented source map identifies responsibility, current owner, destination, and import dependencies for each module.
- Domain-only code has automated checks against Three.js, DOM, loader, and infrastructure imports.
- No artificial layers, unused abstractions, cross-feature cycles, or deep internal imports are introduced.
- Asset template/instance/scene resource ownership and async late-load disposal behavior remain intact.
- Character assets, canonical Leon, seven character identities, animation names, normalization, grounding, fallback, and visuals remain unchanged.
- Gameplay, saves, world placements, asset URLs, Cloudflare static delivery, debug hooks, and E2E selectors remain intact.
- `main.ts` is materially reduced to startup/composition after staged extraction.
- Tailwind use (if adopted) is incremental, compatible with the supported iPhone Safari baseline, and does not cause visual or performance regressions.
- Typecheck, unit tests, asset validators, production build, relevant Chromium/WebKit E2E, and required CI pass.
- Superpowers review finds no valid unresolved Critical/Important issues. Any remaining Minor findings are recorded explicitly.

## Approaches considered

1. Global layer-first folders (`domain/`, `application/`, `infrastructure/`, `presentation/`): rejected because they scatter related feature code and encourage layers without domain need.
2. Feature-first folders with mandatory four-layer symmetry: rejected because it prematurely treats all features as Bounded Contexts and creates empty abstractions.
3. Feature-oriented organization with only justified layers and shared technical infrastructure (selected): keeps cohesive ownership while following Issue #124's DDD guidance and avoiding speculative modeling.
4. Keep the flat `src/game` directory: rejected as the long-term direction because current ownership and dependency boundaries are difficult to discover.

Selected: approach 3. It best aligns with the existing code, Issue #124's explicit DDD constraints, and incremental delivery.
