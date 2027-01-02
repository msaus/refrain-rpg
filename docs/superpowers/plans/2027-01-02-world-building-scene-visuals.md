# World Buildings Scene Visuals Implementation Plan

> For agentic workers: REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox syntax for tracking.

**Goal:** Move the authored village-house exterior/interior Three.js mesh construction behind the existing World/Buildings public feature boundary.

**Architecture:** Add two focused factories in src/game/world/buildings/scene.ts that return detached THREE.Group roots. They receive existing shared mesh/material helpers as explicit dependencies; main.ts retains scene attachment, collision registration, active-interior state and disposal.

**Tech Stack:** TypeScript, Three.js 0.160, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** docs/superpowers/specs/2027-01-02-world-building-scene-visuals-design.md

## Global Constraints

- Depends on PR #339 / Issue #338; integrate production source only after the Buildings public entry and layout are present on main.
- Preserve exterior transform position=(placement.x,0,placement.z), rotation.y=placement.rotation, scale=(1.55,1.25,1.55).
- Preserve interior transform position=(placement.x,0.9,placement.z), rotation.y=placement.rotation and visible=false.
- Preserve current geometry, colors, material settings, object positions/order, roof texture appearance and shadow flags.
- Reuse shared material, addMesh and addBox; do not duplicate them.
- Keep CanvasTexture creation, scene attachment, collision registration, WorldLifecycle and GPU resource disposal in main.ts.
- No generic renderer abstraction, dependencies, GLB changes, R2 or gameplay changes.

## Review Focus

- Factory roots are detached; the caller remains the sole scene-attachment owner.
- Roof material identity is preserved and passed into exterior roof meshes.
- Visual details and shadow flags remain intact.
- Interiors are initially hidden and become visible only through existing transition flow.
- Collision circles, registration order, entry/exit thresholds and cleanup remain unchanged.
- The new module has no DOM, canvas, scene-global or lifecycle imports.

---

### Task 1: Establish the visual factory contract (RED)

**Files:** Create src/game/world/buildings/scene.test.ts

**Interfaces:**
- Import createVillageHouseVisual, createVillageHouseInteriorVisual and VillageHouseScenePrimitives from ./scene.
- Use a literal structural placement fixture matching VillageHousePlacement; do not import from a Buildings implementation that is not yet on main.
- Use real THREE.MeshStandardMaterial, THREE.Mesh, THREE.BoxGeometry and attach meshes only to the explicit parent argument.

- [x] Step 1: Add an exterior test asserting the returned root is detached, preserves placement X/Z, Y rotation and scale, contains rendered meshes, uses the exact supplied roof material, and retains cast/receive shadow flags.
- [x] Step 2: Add an interior test asserting the returned root is detached, preserves placement X/Z, rotation and Y offset 0.9, starts hidden, contains rendered meshes, and retains shadow flags.
- [x] Step 3: Add test-only disposal for created geometries/materials; do not add lifecycle methods to production classes.
- [x] Step 4: Exact-head run #53217516977 confirmed only the intended TS2307 missing `./scene`; unrelated type diagnostics were absent.

Run: PR CI for the test-only HEAD.
Expected: the new test fails only with TS2307 for the missing ./scene module; no missing layout/barrel imports, implicit-any errors or unrelated diagnostics.

### Task 2: Implement detached visual factories (GREEN)

**Files:**
- Create src/game/world/buildings/scene.ts
- Modify src/game/world/buildings/index.ts
- Modify src/game/world/index.ts

**Interfaces:**
- VillageHouseScenePrimitives.material(color: string, roughness?: number, metalness?: number): THREE.Material
- VillageHouseScenePrimitives.addMesh(geometry, material, x, y, z, parent): THREE.Mesh
- VillageHouseScenePrimitives.addBox(x, y, z, sizeX, sizeY, sizeZ, color, parent): THREE.Mesh
- createVillageHouseVisual(placement, roofMaterial, primitives): THREE.Group
- createVillageHouseInteriorVisual(placement, primitives): THREE.Group

- [x] Step 1: Implement exterior root setup and all authored mesh creation using passed primitives and the injected roof material.
- [x] Step 2: Implement interior root setup and authored furniture/fixture creation using passed primitives; preserve initially hidden state.
- [x] Step 3: Export both functions and the primitive type from buildings/index.ts, then from world/index.ts.
- [ ] Step 4: Run focused scene tests and confirm GREEN; do not add nested implementation imports.

### Task 3: Integrate with the application composition root

**Files:** Modify src/main.ts

- [x] Step 1: Replace only geometry-construction bodies in addHouse and registerInterior with the new factories.
- [x] Step 2: Keep houses.push, houseInteriors.push, collision registrations and scene attachment in main.ts.
- [x] Step 3: Keep the WorldLifecycle disposer, active-interior state and updateInterior transition integration in main.ts.
- [x] Step 4: The original mesh statements were transplanted in their original order with unchanged geometry/material arguments; exact-head CI will provide compilation and runtime verification.

### Task 4: Full verification and review

**Files:** Verify all files changed by Tasks 1–3.

- [ ] Step 1: Run typecheck and the complete Vitest suite.
- [ ] Step 2: Run character asset validation, GLTF validation and production build.
- [ ] Step 3: Run exact-head Chromium/WebKit E2E and all Character Gallery Visual Review groups.
- [ ] Step 4: Review Critical / Important / Minor findings and resolve valid review threads.
- [ ] Step 5: Verify Cloudflare Preview is deployed for the same final HEAD.
- [ ] Step 6: Keep Draft until exact-head CI passes, Preview is deployed and review threads are clear.
- [ ] Step 7: Update Issue #125 with final implementation and verification evidence.