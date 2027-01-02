# World Buildings Scene Visuals Design

Date: 2027-01-02
Issue: #350
Dependency: Issue #338 / PR #339 (World Buildings layout boundary)

## Intent

Move the authored Three.js geometry construction for village-house exteriors and interiors out of src/main.ts and into the existing World/Buildings feature. Keep scene composition and resource ownership in the application layer.

## Current state

- src/game/world/buildings/layout.ts owns the four house placements, shell/furniture collision circles and world-to-local coordinates in PR #339.
- main.ts still owns addHouse(placement) and registerInterior(placement), each containing extensive Three.js mesh creation.
- addMesh, addBox and material are shared helpers used by unrelated features.
- makeRoofMaterial(color) creates the browser CanvasTexture and must remain in the composition layer.
- main.ts attaches roots to scene, records them in houses / houseInteriors, registers collision circles and owns WorldLifecycle disposal.
- app/world/house-interior-session remains the owner of enter/exit transition policy.

## Selected design

Add src/game/world/buildings/scene.ts with two focused factories:

- createVillageHouseVisual(placement, roofMaterial, primitives): THREE.Group
- createVillageHouseInteriorVisual(placement, primitives): THREE.Group

The module defines a small VillageHouseScenePrimitives contract with the existing material, addMesh and addBox operations. The factories create and populate detached roots. The exterior factory receives the already-created roof material; it does not use DOM or CanvasTexture. The interior factory returns the same furnishings group, initially hidden.

The factories do not attach roots to a scene, mutate collision arrays, register lifecycle callbacks or dispose resources. main.ts remains responsible for those application/scene concerns and calls the factories through the public ./game/world entry point.

## Approaches considered

1. Two focused visual factories using the existing shared mesh primitives — selected. This moves feature-owned geometry while reusing existing helper behavior, keeps browser roof-texture creation at the composition boundary, and preserves scene/resource ownership.
2. Move scene attachment and SceneLifecycle disposal into Buildings — rejected. Scene lifetime is composition/technical ownership, not house visual ownership.
3. Duplicate material, addMesh and addBox inside Buildings — rejected. It would create competing technical implementations and risks visual differences.
4. Create a generic scene renderer — rejected. Two concrete factories do not justify a generic abstraction.

## Goals

- Keep exterior and interior authored mesh construction under World/Buildings.
- Reuse shared helper behavior through a minimal feature-specific dependency contract.
- Return detached roots with unchanged position, rotation, scale, visibility, materials, geometry and shadow behavior.
- Keep main.ts as the composition owner for scene attachment, root collections, collision arrays and disposal.
- Keep consumers using src/game/world/index.ts.

## Non-goals

- Do not move the general material, addMesh or addBox helpers.
- Do not move browser roof CanvasTexture generation or add browser globals to Buildings.
- Do not move SceneLifecycle, disposal, collision registration, active-interior state or House Interior Session.
- Do not modify layout, collision tuples, entry/exit thresholds, messages, house appearance or game behavior.
- No dependency, GLB asset, R2, physics framework or generic renderer service.

## Behavior and ownership constraints

- Preserve four authored house placements and exact exterior/interior mesh construction, including mesh sizes, positions, colors, material settings and object order.
- Exterior root transform remains position=(placement.x,0,placement.z), rotation.y=placement.rotation, scale=(1.55,1.25,1.55).
- Interior root transform remains position=(placement.x,0.9,placement.z), rotation.y=placement.rotation, visible=false.
- Continue to pass the existing CanvasTexture-backed roof material into the exterior factory.
- Every mesh retains cast/receive shadow behavior from the current addMesh helper.
- Factories return detached roots. The caller attaches them and registers cleanup as today.
- Collision registration order and House Interior Session policy stay unchanged in main.ts / app layer.
- Public World entry exports both factories and their narrowly scoped primitive type.

## Verification

1. RED: add buildings/scene.test.ts importing the missing ./scene module. Use real Three.js objects and explicit primitive functions; exact-head RED should be only TS2307 for the missing module.
2. GREEN: implement the two factories by moving current visual construction statements without appearance or ownership changes.
3. Expose the functions through buildings/index.ts and world/index.ts, then integrate main.ts after PR #339 has landed.
4. Run focused tests, full Vitest, typecheck, production build, character asset validation, Chromium/WebKit E2E and Character Gallery Visual Review.
5. Review geometry/material fidelity and resource lifecycle; verify same-HEAD Preview.
6. Keep Draft until exact-head CI, Preview and review threads are clear.

## Review focus

- Detached-root ownership: neither factory may add its root directly to scene or another global parent.
- Exterior transform: all authored layouts retain their existing position, rotation and non-uniform scale.
- Interior state: the group remains hidden until the existing transition flow selects it.
- Roof texture boundary: no browser API or CanvasTexture creation enters the new module.
- Material/shadow fidelity: roof material is passed by reference and meshes retain current shadow flags.
- Resource lifetime: main.ts remains responsible for disposing attached roots through the existing WorldLifecycle disposer.