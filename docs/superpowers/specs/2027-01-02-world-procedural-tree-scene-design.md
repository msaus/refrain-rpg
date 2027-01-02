# World Procedural Tree Scene Design

Date: 2027-01-02
Issue: #352

## Intent

Move the authored procedural tree mesh assembly from the large runtime composition module into the existing World Trees feature. This makes the visual factory independently testable while preserving the current runtime ownership and draw-call strategy.

## Current boundary

- `src/main.ts` defines `addTree(x, z, scale)`, which currently constructs the trunk, instanced roots, instanced branches and instanced fallback foliage.
- `src/game/world/trees/tree-asset-runtime.ts` owns reusable procedural materials and optional authored canopy/model helpers.
- The main composition module owns scene placement/attachment, collision circles, EnvironmentComponent registration, WorldLifecycle, optional AssetManager loading, asset replacement and resource disposal.

## Selected design

Add `src/game/world/trees/procedural-scene.ts` with a detached factory:

```ts
export interface ProceduralTreeScenePrimitives {
  addMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh;
}

export interface ProceduralTreeVisual {
  readonly root: THREE.Group;
  readonly proceduralRoot: THREE.Group;
  readonly foliageRoot: THREE.Group;
  readonly fallbackLeaves: THREE.InstancedMesh;
}

export function createProceduralTreeVisual(
  primitives: ProceduralTreeScenePrimitives
): ProceduralTreeVisual;
```

The factory creates only the detached Three.js visual hierarchy. It reuses `createProceduralTreeMaterials` from `tree-asset-runtime.ts`; the injected mesh primitive creates the existing trunk mesh with the exact same shadow behavior as before.

## Invariants to preserve

- Root hierarchy remains `root -> proceduralRoot -> foliageRoot`.
- Trunk: `CylinderGeometry(0.22, 0.38, 3.25, 12, 4)`, local position `(0, 1.62, 0)`, rotation.z `0.035`.
- Roots: 5 instances of `CylinderGeometry(0.035, 0.16, 1.05, 7)`; retain the exact radial transforms.
- Branches: 8 instances of `CylinderGeometry(0.035, 0.13, 1, 8)`; retain angle, length, position, rotation and scale formulas.
- Fallback leaves: 13 instances of `SphereGeometry(0.78, 14, 12)`; retain the existing ring, height, size, matrix and four-color formulas.
- All roots, branches, leaves and trunk remain shadow casters/receivers.
- The root is detached when returned. The factory does not know the world position or scale of an instance.

## Ownership that stays in main

- Per-tree world coordinates, root transform and `scene.add`.
- Collision registration using the existing `0.9 * scale` radius.
- `EnvironmentComponent`, `WorldLifecycle`, tree registry and fallback ownership.
- Optional GLB asset requests, AssetManager instances, replacement and resource disposal.

No browser globals, scene attachment, lifecycle service, loader or collision collection may be introduced into the new Trees module.

## Alternatives considered

1. Extract the detached visual factory and keep world integration in main — selected; it creates a meaningful testable feature boundary without moving orchestration.
2. Move all of `addTree` and the async replacement lifecycle — rejected; this mixes visual construction with scene, collision and asynchronous resource ownership.
3. Create a generic tree renderer or new environment abstraction — rejected; one focused factory is sufficient and existing primitives/material helpers are reusable.

## Verification

- RED: the test imports the not-yet-existing `./procedural-scene`; exact-head CI should report only TS2307 for that module.
- GREEN: add the factory and focused tests for hierarchy, detachment, instance counts and transforms, and shadow flags.
- Integrate via existing World Trees public entry points.
- Keep visual construction parameters and main's ownership logic unchanged.
- Require typecheck, unit tests, production build, Chromium/WebKit E2E, visual reviews, review resolution and same-HEAD Preview before merge.
