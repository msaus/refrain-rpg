# World Props Feature Boundary Design

Date: 2026-12-28
Status: Incremental slice within the approved feature-oriented architecture design.
Tracking issue: #125.

## Intent
Group village and royal-town decorative prop construction, placement data, and their tests behind a World feature entry point. This is a behavior-preserving ownership move, not a gameplay or visual change.

## Goals
- Put village/royal-town prop builders and their cohesive geometry/material helper under `src/game/world/props/`.
- Move the colocated layout tests and the combined resource-ownership integration test with the implementations.
- Make `src/game/world/index.ts` the only cross-feature import surface for these prop builders.
- Preserve all current placements, collisions, generated resources, and disposal guarantees.

## Non-goals
- Do not move `epic-world.ts`, `tree-asset-runtime.ts`, `environment-component.ts`, `asset-manager.ts`, or scene lifecycle in this slice.
- Do not change terrain generation, lighting, meshes, materials, collision logic, asset URLs, characters, or gameplay.
- Do not create DDD layers, Entities, Repositories, events, or abstractions for decorative meshes.
- Do not add dependencies or generate new assets.

## Approaches considered
1. Move only village props: rejected because royal-town props and the combined resource-ownership test are the same presentation ownership area, and the shared boundary would remain incomplete.
2. Move village and royal-town prop builders, their shared modular-parts helper, and all related tests together: selected. This keeps the cohesive code and resource tests together without moving unrelated scene/runtime modules.
3. Move every world/terrain/tree module at once: rejected because terrain and scene composition still live in `main.ts`, tree runtime has a separate consumer in asset-manager tests, and the shared Three.js lifecycle owner must not be dragged into World.

## Structure
```
src/game/world/
  index.ts
  props/
    village-props.ts
    village-props.test.ts
    royal-town-props.ts
    royal-town-props.test.ts
    modular-parts.ts
    modular-parts.test.ts
    world-props.test.ts
```

The World entry point exports only `addVillageProps`, `addRoyalTownStreetProps`, their placement types, and the readonly layout constants. `modular-parts` remains internal.

## Preservation requirements
- Preserve each layout's stable IDs, kinds, x/z coordinates, rotation, and collision radius exactly.
- Preserve collision registration order and callback values.
- Preserve unique/shared Geometry and Material ownership and idempotent disposal.
- Village disposal releases only its generated groups and shared resources.
- Royal-town disposal releases only generated roots and never disposes pre-existing or subsequently added unrelated children.
- Keep `main.ts` call sites and callback bodies unchanged; only imports move to `./game/world`.
- No World module may import app composition or another game feature.
- Add the World public-entrypoint check to the existing architecture dependency guard.

## Verification
- Preserve all existing prop layout, modular-parts, and resource ownership tests.
- Search all source, scripts, and E2E files for old module paths and direct deep imports.
- Verify the World public entrypoint is the only external import path.
- Run typecheck, full unit suite, production build, and required CI. Since no local checkout is available in this execution, local commands and RED/GREEN runs must not be claimed.
