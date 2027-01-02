# World Procedural Tree Scene Implementation Plan

> **Required Superpowers workflow:** use `using-superpowers`, `test-driven-development`, `systematic-debugging` and `verification-before-completion`. Establish and verify RED before production implementation.

**Goal:** Isolate procedural tree mesh assembly in the existing World Trees feature without changing world behavior or ownership.

**Design:** `docs/superpowers/specs/2027-01-02-world-procedural-tree-scene-design.md`

**Issue:** #352

## Task 1 — RED contract tests

Files:
- Add `src/game/world/trees/procedural-scene.test.ts`

Steps:
1. Use real Three.js groups, meshes and instanced meshes with a test-only injected `addMesh` implementation.
2. Assert the returned visual root is detached and that `root -> proceduralRoot -> foliageRoot` ownership is exact.
3. Assert the trunk geometry/position/rotation, root/branch/leaf instance counts (5/8/13), representative first instance transforms and all shadow flags.
4. Dispose all test-created geometries/materials after each test.
5. Commit test + design + plan only.
6. Run exact-head CI and confirm the only failure is TS2307 for missing `./procedural-scene`; investigate any unrelated diagnostic before continuing.

## Task 2 — GREEN detached factory

Files:
- Add `src/game/world/trees/procedural-scene.ts`
- Update `src/game/world/trees/index.ts`
- Update `src/game/world/index.ts`
- Update `src/main.ts`

Steps:
1. Move the mesh construction formulas verbatim into `createProceduralTreeVisual`.
2. Reuse the existing `createProceduralTreeMaterials`; inject only the existing `addMesh` primitive for trunk construction.
3. Return the detached roots and fallback leaves required by the existing `treeVisuals` registry.
4. In `main.ts`, preserve root transform, scene attachment, collision registration, WorldLifecycle/EnvironmentComponent ownership, async GLB replacement and fallback disposal.
5. Export the factory and its types through the existing World Trees and World barrels.
6. Run focused tests, then exact-head typecheck/unit/build and full CI.

## Task 3 — Review and integration gates

1. Verify the diff contains no geometry/formula changes or moved lifecycle ownership.
2. Validate every review comment and resolve corrected threads.
3. Verify all exact-head CI jobs, same-HEAD Cloudflare Preview, mergeability and zero unresolved review threads.
4. Merge only after all gates are satisfied.
