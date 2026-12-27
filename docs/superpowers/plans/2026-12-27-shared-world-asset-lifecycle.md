# Shared World Asset Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate game rules from Three.js presentation and make world asset/resource ownership safe across async replacement and scene teardown.

**Architecture:** Domain contains only gameplay identity/state/rules; Application/Runtime coordinates use cases and scene lifetime; Presentation owns visual components and animation; Infrastructure owns GLTF payload caching and GPU resources. Asset templates, per-instance leases, procedural scene resources, and visual lifecycle have explicit, non-overlapping ownership.

**Tech Stack:** TypeScript, Three.js 0.160.0, GLTFLoader, SkeletonUtils, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-shared-world-asset-lifecycle-design.md`

## Global Constraints

- Preserve Three.js and existing Node.js 24 / npm 10.9.2 CI environment.
- Add no runtime dependency.
- Reuse existing GLB/VRM and animations; do not regenerate or recompress assets.
- Preserve visuals, placement, transforms, collision, movement, battle and animation behavior.
- Keep Domain free of Three.js, GLTFLoader, DOM and renderer types.
- Do not dispose shared Geometry / Material / Texture from an individual instance.
- iPhone Safari remains the priority; Playwright WebKit is not physical-device acceptance.
- Do not add speculative LOD before profiling.

## Review Focus

- Late GLTF load after component or scene disposal must never reconnect to a dead root.
- Two instances sharing a template must remain independently renderable after one release.
- SkeletonUtils.clone creates per-instance skeletons while retaining shared geometry/material references.
- Procedural fallback and GLB canopy must not be disposed through the same ownership path.
- Multiple props share Geometry / Material; one prop removal must not invalidate siblings.
- Detached fallbacks remain owned until attached and replaced; sibling fallback roots sharing GPU resources are released as one batch.
- Character model construction, animation mixer setup, and late forest-wolf loads release staged resources when construction fails or completes after teardown.
- Partial AssetManager material cloning and nested ShaderMaterial textures/images are released without disposing template-owned textures.

---

### Task 1: Make visual component release deterministic

**Files:**
- Modify: `src/game/asset-component.ts`
- Test: `src/game/asset-component.test.ts`

**Interfaces:**
- Preserve `AssetComponent(root, options)`, `beginLoading()`, `setReady(model, release?)`, `fail()`, `dispose()`.
- Add explicit `disposeFallbackOnDispose?: boolean` only if a real owner needs it; default fallback resource ownership remains with its creator.
- `dispose()` detaches active model and invokes its stored release callback exactly once.

- [x] Add a failing test proving active model release is invoked once on dispose and repeated dispose is idempotent.
- [x] Add failing tests proving a committed model stays visible during replacement and after replacement failure, and late setReady after dispose releases immediately.
- [ ] Run `npm test -- src/game/asset-component.test.ts` and observe expected failures.
- [x] Implement the minimal state/resource transition; do not add gameplay or animation state.
- [ ] Run the focused test and full `npm test`.

### Task 2: Retain GLTF payload and track instance-owned resources

**Files:**
- Modify: `src/game/asset-manager.ts`
- Test: `src/game/asset-manager.test.ts`

**Interfaces:**
- `AssetLoader.loadAsync(url)` returns `{ scene: THREE.Object3D; animations?: readonly THREE.AnimationClip[] }`.
- Add `loadAsset(url)` returning a cached payload; keep `loadTemplate(url)` as a scene-only compatibility helper.
- Keep `createInstance(url, options?)` returning Object3D and add `getAnimations(instance)`.
- Instance records own cloned Skeletons, InstancedMesh buffers and optional cloned Materials; shared template Geometry / Material / Texture / ImageBitmap remain template-owned, including resources used by Mesh / Line / Points.

- [x] Add failing tests for animation clip retention and per-instance animation lookup.
- [x] Add skinned and InstancedMesh fixtures proving Skeletons and instance buffers are distinct and disposed once on release.
- [x] Add/retain tests for in-flight dedupe, failed-load retry, clone isolation, shared texture lifetime, ImageBitmap close, Line / Points cleanup, shared resources across template URLs, late load after manager disposal and idempotent dispose.
- [ ] Run `npm test -- src/game/asset-manager.test.ts` and observe expected failures.
- [x] Implement template payload cache and per-instance ownership records. Do not dispose shared template resources from releaseInstance.
- [ ] Run focused and full unit tests.

### Task 3: Formalize scene resource teardown

**Files:**
- Modify: `src/game/scene-lifecycle.ts`
- Test: `src/game/scene-lifecycle.test.ts`
- Create if needed: `src/game/scene-resource-scope.ts` and focused tests.

**Interfaces:**
- Register visual components and arbitrary idempotent resource disposers.
- Scene teardown invalidates components before shared resource disposers.
- Registration after teardown immediately releases the late resource.
- All registered disposers are attempted even if one throws; first error is rethrown after cleanup.

- [x] Add failing tests for duplicate registration, reverse order, late disposer registration and cleanup continuation after one disposer throws.
- [ ] Run focused tests and observe expected failures.
- [x] Implement the smallest scope API that supports the tree and props integration.
- [ ] Run focused and full unit tests.

### Task 4: Migrate tree replacement without disposing shared GLB resources

**Files:**
- Modify: `src/main.ts`
- Modify: `src/game/tree-asset-runtime.ts`
- Test: `src/game/tree-asset-runtime.test.ts`
- Reuse: `src/game/asset-manager.ts`, `src/game/environment-component.ts`

**Interfaces:**
- One AssetManager owns the foliage and broadleaf GLTF templates for the world scene.
- Procedural trunk/root/branch/leaf fallback resources are distinguishable from imported GLB resources.
- Per-tree EnvironmentComponent owns the replacement transition; full broadleaf instances use AssetManager leases.
- The shared foliage template remains alive while any canopy instance uses it.

- [x] Add failing tests for tree fallback preservation, instance isolation and ensuring removal of one tree does not dispose shared foliage template resources.
- [ ] Run focused tests and observe expected failures.
- [x] Separate procedural fallback nodes from imported canopy nodes; never traverse a mixed group and dispose all meshes.
- [x] Route GLTF template/instance loading through AssetManager while retaining current Meshopt configuration and optional-failure behavior.
- [ ] Run tree tests, full unit tests and focused E2E assertions.

### Task 5: Register building and prop resource ownership

**Files:**
- Modify: `src/main.ts`
- Modify: `src/game/village-props.ts`
- Modify: `src/game/royal-town-props.ts`
- Modify: `src/game/modular-parts.ts`
- Test: `src/game/scene-lifecycle.test.ts` and relevant E2E tests.

**Interfaces:**
- Props builders return an idempotent disposer or register their owned resources with the scene scope.
- Do not keep no-op BuildingComponent / PropComponent wrappers for static roots; introduce a typed visual component only when it owns a real replacement lifecycle.
- Disposers collect unique Geometry / Material / Texture references and release each once.
- Only nodes/resources created by a builder are disposed; pre-existing town/building children remain untouched.
- Existing collision registration and layout remain unchanged.

- [x] Add tests proving shared resources are disposed once and unrelated scene resources are not disposed.
- [ ] Run focused tests and observe expected failures.
- [x] Implement owner-scoped cleanup for village and royal-town props.
- [x] Register cleanup with the world SceneLifecycle; do not alter placement or collision.
- [ ] Run focused and full unit tests plus Chromium/WebKit E2E.

### Task 6: Register character and animation owners with the scene scope

**Files:**
- Modify: `src/game/external-character-runtime.ts`
- Modify: `src/main.ts`
- Test: `src/game/scene-lifecycle.test.ts`

**Interfaces:**
- Configure the active SceneLifecycle before any character loads.
- Register each CharacterComponent and its CharacterAnimationController with the scene scope.
- Register one scene-level character-root disposer that tracks live actor roots; it runs after all components/animators and releases remaining fallback resources in one deduplicated traversal. Explicit actor removal removes that root from the tracked set.
- Reverse registration order ensures animation stops before its model instance is released.
- Existing explicit `disposeCharacter` calls remain safe and idempotent.

- [x] Add a focused lifecycle test proving an animation owner is disposed before its character visual component.
- [x] Register CharacterComponent at creation, CharacterAnimationController after validated construction, and one scene-level disposer for remaining actor fallback resources.
- [x] Verify late character loads after scene disposal cannot attach a model or retain a running mixer.
- [ ] Run character lifecycle unit tests and the existing Chromium / WebKit character E2E suite.

### Task 7: Domain boundary guard and architecture documentation

**Files:**
- Create only if a real Domain module is introduced: `src/game/domain/**`
- Test: an import-boundary test or existing lint/typecheck configuration.
- Update: spec and plan.

- [x] Do not create empty Domain Entity/Repository/Aggregate/EventBus scaffolding.
- [x] No Domain modules were introduced; the conditional import-boundary guard is not applicable.
- [x] Document that Domain/Bounded Context decisions are based on gameplay rules, not visual asset categories.
- [ ] Run typecheck and all unit tests.

### Task 8: Full verification and review

**Files:** all files changed above.

- [ ] Run `npm run typecheck`.
- [ ] Run `npm test`.
- [ ] Run `npm run inspect:character-assets`.
- [ ] Run `npm run validate:gltf`.
- [ ] Run `npm run build`.
- [ ] Run `npm run test:e2e` in Chromium desktop and WebKit mobile CI.
- [x] Perform a Superpowers-guided self-review of the full changed code paths; an independent review-agent tool is unavailable in this session.
- [x] Fix the valid findings with regression coverage: detached/batched fallback release, shared fallback resources, staged character and forest model/mixer cleanup, partial animation-controller and material-clone construction, and nested texture/image ownership.
- [ ] Repeat the full diff review after CI and confirm zero unresolved valid findings.
- [ ] Update Issue #124 checkboxes and PR #123 description with exact verification evidence. Keep the PR draft until every required CI job is green and the review is clean.
