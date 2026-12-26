# Environment Asset Inventory

Reviewed against the repository tree at commit `e62825b67585cf06a541adfaf23c83953112a58c`.

## Existing imported 3D assets

- `public/assets/characters/` contains party-character GLBs, villager bodies, peasant/ranger outfits, hair, headgear, and the `gear.glb` creature.
- No environment/building/vegetation/prop GLB files were present under `public/assets/` at the time of this inventory.
- Character GLBs are not to be repurposed as environment assets.

## Existing procedural environment

- `src/main.ts` creates the 140 × 140 terrain, grass, trees, four timber-frame houses, interiors, lanterns, flowers, villagers, and other scene elements.
- `src/game/epic-world.ts` creates the sky, mountains, floating crystal formations, clouds, and atmospheric effects.
- `src/game/village-props.ts` creates market stalls, barrel, crate, benches, planters, and signpost.
- `src/game/modular-parts.ts` now provides shared timber posts, planks, beams, crate panels, and metal hoops.

## Visual-quality opportunities

Prioritize authored/reusable assets that materially improve the current primitive-heavy environment:

1. **Timber-frame house kit:** reusable beam/post joints, carved brackets, roof-edge trim, door/window frames. Keep the current house footprints, door openings, transforms, and collision blockers unchanged.
2. **Roof detail kit:** coherent roof tile/shingle sections and ridge/eave details, reusable across all four houses.
3. **Vegetation clusters:** a small set of distinct low/medium-poly tree canopy and shrub clusters to replace repeated sphere-based foliage while preserving tree positions and silhouettes.
4. **Market hero details:** fabric awning material/pattern, crafted baskets, produce bundles, and stall signage. Preserve stall layout and collision.
5. **Ground dressing:** modular stone edging and path-side details only after checking that walkable routes and mobile draw-call budgets remain safe.

## Meshy generation gate

- Do not generate assets merely to replace existing simple geometry.
- First create a small asset brief with intended reuse count, dimensions, target polycount, texture budget, origin/pivot, and required variants.
- Prefer one reusable kit over separate finished buildings.
- Check generation cost/credit use before starting; do not spend credits without explicit user approval.
- Keep generated source files, optimized runtime files, attribution, and license/source notes in the repository.

## Validation constraints

- Preserve house transforms, doorway openings, interior visibility, collision blockers, tree placement, road clearance, and prop IDs/positions.
- Validate typecheck, unit tests, production build, and desktop/mobile browser E2E.
- Visual quality must be checked in a rendered browser/device view before describing the environment as complete.
