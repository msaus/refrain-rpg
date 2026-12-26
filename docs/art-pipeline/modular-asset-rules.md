# Modular Environment Asset Rules

## Reuse before generation
1. Search the repository for an existing GLB, geometry factory, material, or prop before creating anything.
2. Prefer combining existing small parts over generating a complete building or prop.
3. Generate a new Meshy asset only when the missing part has meaningful visual value and can be reused in multiple assemblies.
4. Record source, license, dimensions, intended reuse, and target polycount for every generated asset.

## Part design
- Keep parts small and purpose-specific: posts, beams, planks, panels, roof tiles, trim, hinges, handles, stone blocks, foliage clusters.
- Use consistent local origins and dimensions so parts can be assembled predictably.
- Share immutable geometry and base materials within a scene-level part library.
- Create a new Mesh per placement; never share mutable Object3D instances.
- Clone materials before applying per-instance color or roughness variants.
- Avoid disposing shared geometry/materials from individual assembled props.

## Runtime performance
- Prefer instancing for many identical parts with different transforms.
- Reuse materials and geometry to reduce GPU resource duplication.
- Keep shadow casting selective for small decorative pieces.
- Preserve collision proxies separately from decorative geometry.
- Keep mobile texture resolution, draw calls, and polygon counts within budget.

## Assembly and validation
- Assemble buildings and props from reusable parts plus a small number of unique hero details.
- Keep stable placement IDs, collision radii, and walkable paths when refactoring existing content.
- Add unit tests for part dimensions, shared-resource identity, independent transforms, and material variants.
- Run typecheck, full unit tests, production build, and mobile/desktop E2E before merging.
- Do not claim visual verification without checking the rendered game on a browser/device.

## Scope guard
World geometry, buildings, natural environment, and props come before story progression. Do not add chapters, quests, dialogue, or events as part of environment asset work.
