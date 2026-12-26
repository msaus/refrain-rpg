# Modular World Assets Design

## Intent
Build richer field, town, building, and prop visuals from a small reusable library of modular parts. Minimize new Meshy generations and avoid generating whole finished objects when reusable components can be assembled.

## Goals
- Reuse existing repository assets and procedural props before creating new assets.
- Create small, independently reusable parts (for example wall sections, beams, roof pieces, doors, windows, barrels, crates, stones, foliage clusters).
- Assemble complete objects from those parts with transforms, material variants, and configuration data.
- Keep the asset pipeline suitable for iPhone-class hardware.

## Non-goals
- Do not advance story chapters, quests, dialogue, or events.
- Do not replace existing character models or animations as part of this work.
- Do not generate large complete buildings with Meshy when a modular assembly is practical.

## Constraints
- Preserve the existing Three.js 0.160.0 + TypeScript architecture.
- Prefer existing GLB assets and current procedural implementations.
- New Meshy generations are limited to missing, reusable small parts and require checking the existing asset inventory first.
- Reuse geometry/materials and use instancing where repeated identical parts make it beneficial.
- Keep collision registration and walkable routes intact.
- Validate with TypeScript, unit tests, build, and browser E2E CI before merging.

## Approaches
1. Generate finished buildings/props as individual Meshy models: visually cohesive per object, but duplicates assets, costs more credits, and makes later variations expensive. Rejected.
2. Generate a small library of reusable Meshy parts and assemble everything at runtime: maximum reuse and visual consistency, but risks overcomplicating assets that already exist. Selected only for genuinely missing high-value parts.
3. Use only hand-built Three.js primitives: cheapest and lightweight, but risks repeating the current low-detail appearance. Retained for collision proxies, simple structural pieces, and existing props—not as the sole visual strategy.

## Selected design
Use a hybrid modular asset library. First inventory and reuse current GLBs, geometries, materials, and procedural prop code. Extract recurring pieces into reusable factories/configuration. Compose complete structures from those pieces. Use Meshy selectively for small hero-quality components that cannot be sourced or assembled acceptably from existing assets. Keep generated source assets and attribution/license notes organized in the repository.

## Implementation decisions
- Start with the existing village prop family as the first migration target; it already has stalls, barrels, crates, benches, planters, and signs.
- Preserve the existing public placement data and collision radii while extracting reusable parts.
- Do not change world layout or story progression in this foundation step.
- New modular parts must be independently testable and named by their visual purpose.

## Success criteria
- Existing village props remain visually and functionally present with unchanged placements/collisions.
- At least one shared part is used by more than one assembled prop.
- Unit tests cover part definitions/assembly invariants and existing layout tests continue to pass.
- Typecheck, tests, production build, and mobile/desktop E2E CI pass.
