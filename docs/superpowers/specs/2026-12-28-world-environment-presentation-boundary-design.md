# World Environment Presentation Boundary Design

Date: 2026-12-28
Status: Approved for incremental execution under the user's instruction to continue the DDD migration.
Tracking issue: #125.
Parent design: `docs/superpowers/specs/2026-12-27-ddd-feature-boundaries-design.md`.

## Intent

Complete the next small World ownership slice by moving the remaining backdrop and procedural tree presentation modules behind the existing `src/game/world/index.ts` public entry point. This is a behavior-preserving source move, not a scene redesign.

## Current state

- World props already live under `src/game/world/props/` and are exposed through the World entry point.
- `src/game/epic-world.ts` is imported directly by `main.ts`.
- `src/game/tree-asset-runtime.ts` and its unit tests remain at the `src/game` root. `main.ts` uses its functions, and `asset-manager.test.ts` uses two of them to verify tree/asset-manager ownership integration.
- `AssetManager`, `EnvironmentComponent`, and `SceneLifecycle` own shared technical resource lifetimes and remain outside this World slice.

## Selected approach

Move the backdrop to `src/game/world/backdrop.ts`; move tree helpers and their focused tests to `src/game/world/trees/tree-asset-runtime.ts` and its colocated test. Extend the existing World entry point to export the current public functions and types. Route both `main.ts` and the AssetManager integration test through `./world`.

Alternatives considered:
1. Move all remaining Three.js scene/runtime infrastructure into World — rejected because AssetManager and SceneLifecycle are shared technical owners, not World-only feature behavior.
2. Move only the backdrop and leave tree helpers at the root — rejected because it leaves a World-specific runtime and its tests outside the already-established World boundary.
3. Move backdrop and tree presentation together while retaining shared resource managers — selected because it completes a cohesive World presentation slice without changing resource ownership.

## Goals

- Keep all World feature imports outside `src/game/world/` routed through `src/game/world/index.ts`.
- Keep the tree helper tests next to the moved implementation.
- Preserve existing public function/type signatures and all scene geometry, material, transform, normalization, and canopy algorithms byte-for-byte.
- Preserve the existing AssetManager/tree integration assertions and resource disposal semantics.

## Non-goals

- Do not move or redesign `AssetManager`, `AssetComponent`, `EnvironmentComponent`, or `SceneLifecycle`.
- Do not change `main.ts` scene composition or call sites beyond imports.
- Do not change terrain, lighting, tree placements, meshes, materials, GLB paths, character assets, gameplay, or Cloudflare delivery.
- Do not add DDD layers, new abstractions, dependencies, or generated assets.
- Do not adopt Tailwind or change CSS.

## Resulting structure

```text
src/game/world/
  index.ts
  backdrop.ts
  props/...
  trees/
    tree-asset-runtime.ts
    tree-asset-runtime.test.ts
```

The World entry point exposes `addEpicWorldBackdrop`, the four existing tree helper functions, their existing option/material types, and the already-published prop APIs. Internal tree modules remain private to the feature.

## Verification

- A regression test rejects direct imports of the moved root modules from `main.ts` and `asset-manager.test.ts`, and verifies the integration test uses the World public entry point.
- Preserve all existing tree-runtime and asset-manager integration tests.
- Confirm old root paths are deleted and no stale references remain in `src/`, `scripts/`, or `e2e/`.
- Run typecheck, full unit suite, production build (including asset validators), and exact-head Chromium/WebKit CI.
- No local checkout is available in this iPhone-first workflow; do not claim local RED/GREEN or local test execution. Exact-head CI is the executable verification gate.
- Physical iPhone Safari visual verification remains a separate manual acceptance check.
