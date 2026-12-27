# Shared World Asset Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** キャラクター・建物・環境物・小物を共通Asset lifecycleとシーン単位のリソース所有権で管理する。

**Architecture:** `AssetComponent` がvisual instanceの状態遷移を所有し、Character / Building / Environment / Propは用途別の薄い型付きクラスとする。`AssetManager` はGLTF templateと読み込みPromiseをURL単位で共有し、`SceneLifecycle` はComponentのinstanceを先に解放してから共有template資源を解放する。

**Tech Stack:** TypeScript, Three.js 0.160.0, GLTFLoader, SkeletonUtils, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-shared-world-asset-lifecycle-design.md`

## Global Constraints

- 新規依存を追加しない。
- 既存GLB、VRM、Meshy出力、アニメーションクリップを再生成・置換しない。
- 既存の見た目、配置、Transform、当たり判定、移動、戦闘、アニメーションを変更しない。
- iPhone Safariを優先し、共有資源の寿命はSceneLifecycleが所有する。
- LODは実機計測前に追加しない。
- CI WebKitと実機iPhone Safariの確認を混同しない。

## DDD境界の実装ルール

- src/game/domain/（または既存構成に沿った同等の境界）にはThree.js importを持ち込まない。
- src/game/assets/等の表示・インフラ側にGLTFLoader、SkeletonUtils、Three.jsリソース所有権を置く。
- Scene/Application側でDomain EntityとVisual Componentを関連付ける。ドメイン状態をObject3D.userDataだけに保存しない。
- このPRではDDD用の空のEntity/Repository/ValueObjectクラスを先行量産しない。扉・宝箱等の具体的なゲームルールを実装するときに、必要なEntity/Aggregate/Value Objectを追加する。
- 既存コードの移動は責務境界の明確化に必要な範囲に限定し、動作変更を混ぜない。

## Review Focus

- 同じURLを同時に要求: GLTFLoaderの呼び出しが一度だけであることをテストする。
- 同一templateから複数instance: 一つの解放が他のinstanceのGeometry / Materialを破棄しないことをテストする。
- Scene終了中にロード完了: Disposed Componentへ接続せずinstanceを解放することをテストする。
- GLTFロード失敗: Environment fallbackが維持され、状態がFailedになることをテストする。
- SceneLifecycleの二重dispose: 共有資源を二度解放しないことをテストする。

---

### Task 1: 共通AssetComponent

**Files:**
- Create: `src/game/asset-component.ts`
- Modify: `src/game/character-component.ts`
- Test: `src/game/asset-component.test.ts`
- Test: `src/game/character-component.test.ts`

**Interfaces:**
- Produces: `AssetComponent(root, options)`, `beginLoading()`, `setReady(model, release?)`, `fail()`, `dispose()`, `state`, `fallbackVisible`.
- CharacterComponent preserves existing constructor and methods by delegating to / extending AssetComponent.

- [ ] **Step 1: Write failing tests** for Loading hides fallback, Ready replaces fallback, Failed restores only permitted fallback, Disposed rejects late models, and repeated dispose is safe.
- [ ] **Step 2: Run the focused Vitest file and verify the expected failures.**
- [ ] **Step 3: Implement AssetComponent** with an injected instance disposer; do not add movement, animation, or gameplay state.
- [ ] **Step 4: Adapt CharacterComponent** without changing its public contract.
- [ ] **Step 5: Run focused tests and full `npm test`.**
- [ ] **Step 6: Commit** `feat: extract shared asset lifecycle component`.

### Task 2: Typed world asset components and SceneLifecycle

**Files:**
- Create: `src/game/building-component.ts`
- Create: `src/game/environment-component.ts`
- Create: `src/game/prop-component.ts`
- Create: `src/game/scene-lifecycle.ts`
- Test: `src/game/scene-lifecycle.test.ts`

**Interfaces:**
- Each typed component exposes the AssetComponent lifecycle while retaining a category-specific type.
- `SceneLifecycle.register(component)`, `registerDisposer(disposer)`, `dispose()`.

- [ ] **Step 1: Write failing tests** for registration, deterministic reverse-order disposal, idempotence, and registration after disposal.
- [ ] **Step 2: Run focused tests and verify expected failures.**
- [ ] **Step 3: Implement SceneLifecycle** so all visual instances are disposed before registered shared-resource disposers.
- [ ] **Step 4: Add typed Building / Environment / Prop wrappers** with no extra behavior beyond category typing.
- [ ] **Step 5: Run focused and full unit tests.**
- [ ] **Step 6: Commit** `feat: add typed world asset lifecycle owners`.

### Task 3: AssetManager template cache and instance leases

**Files:**
- Create: `src/game/asset-manager.ts`
- Test: `src/game/asset-manager.test.ts`

**Interfaces:**
- `AssetManager(loader, cloneScene)`, `loadTemplate(url)`, `createInstance(url, options?)`, `releaseInstance(instance)`, `dispose()`.
- The loader and clone function are injectable for deterministic tests; production uses GLTFLoader and SkeletonUtils.clone.

- [ ] **Step 1: Write failing tests** for in-flight URL deduplication, resolved-template reuse, independent Object3D instances, release isolation, failed-load retry, and manager disposal.
- [ ] **Step 2: Run focused tests and verify expected failures.**
- [ ] **Step 3: Implement URL-keyed Promise/template caching** and track instance-specific material clones separately from shared template resources.
- [ ] **Step 4: Implement releaseInstance** to detach instances and release only instance-owned materials.
- [ ] **Step 5: Implement manager disposal** to release outstanding instances then each template's Geometry / Material / Texture / Skeleton once.
- [ ] **Step 6: Run focused and full unit tests.**
- [ ] **Step 7: Commit** `feat: cache shared gltf templates with safe instance leases`.

### Task 4: Migrate environment trees

**Files:**
- Modify: `src/main.ts`
- Modify: `src/game/tree-asset-runtime.ts`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Each tree root receives an EnvironmentComponent; the existing foliage and broadleaf GLBs are loaded through AssetManager.
- Existing procedural tree trunk / roots / branches remain unchanged and are fallback-owned by EnvironmentComponent.

- [ ] **Step 1: Add a regression test** for tree fallback visibility while GLB loading, Ready state after success, and fallback retention on load failure.
- [ ] **Step 2: Run the focused E2E test and verify it fails before implementation.**
- [ ] **Step 3: Replace manual `group.clear()` and ad-hoc disposal** with EnvironmentComponent transitions and AssetManager instance leases.
- [ ] **Step 4: Run the focused E2E test, then Chromium and WebKit E2E.**
- [ ] **Step 5: Commit** `refactor: manage tree model replacement through asset lifecycle`.

### Task 5: Register buildings and props

**Files:**
- Modify: `src/main.ts`
- Modify: `src/game/village-props.ts`
- Modify: `src/game/royal-town-props.ts`
- Test: `src/game/scene-lifecycle.test.ts` and relevant E2E assertions.

**Interfaces:**
- `addVillageProps` and `addRoyalTownStreetProps` return typed PropComponent instances or a typed registry, while preserving collision registration and existing placement.
- Four house roots are registered as BuildingComponent instances without changing procedural geometry.

- [ ] **Step 1: Write failing tests** for all generated prop roots being registered exactly once and for building / prop disposal detaching only owned roots.
- [ ] **Step 2: Run focused tests and verify expected failures.**
- [ ] **Step 3: Register the four house roots and generated village / royal-town prop roots** with SceneLifecycle.
- [ ] **Step 4: Keep all current transforms, materials, geometry, and collision coordinates unchanged.**
- [ ] **Step 5: Run typecheck, unit tests, E2E, asset inspection, glTF validation, and production build.**
- [ ] **Step 6: Commit** `refactor: register buildings and props with shared asset lifecycle`.

### Task 6: Final verification and review

**Files:**
- Modify: `docs/superpowers/specs/2026-12-27-shared-world-asset-lifecycle-design.md`
- Modify: `README.md` only if architecture docs are required.

- [ ] **Step 1: Run all local validation commands**: `npm run typecheck`, `npm test`, `npm run inspect:character-assets`, `npm run validate:gltf`, `npm run build`, `npm run test:e2e`.
- [ ] **Step 2: Review resource ownership and async races** across all changed files.
- [ ] **Step 3: Request a whole-branch code review**; fix all Critical / Important findings with tests.
- [ ] **Step 4: Verify all GitHub Actions jobs pass** and note that physical iPhone Safari still requires device confirmation.
- [ ] **Step 5: Create / update the PR** with scope, test evidence, and any remaining limitations.
