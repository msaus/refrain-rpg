# 共通キャラクター表示ライフサイクル 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 仲間・村人・NPC・森の敵のモデル差し替えを共通ライフサイクルで管理し、読み込み中の旧モデル表示と非同期破棄後の再接続を防ぐ。

**Architecture:** `CharacterComponent` がActor Group配下のfallbackとactive modelの表示状態、Loading / Ready / Failed / Disposedを所有する。既存のGLBロード、モデル構築、移動、アニメーションは現状の専用処理を維持し、各経路から共通コンポーネントを呼び出す。

**Tech Stack:** TypeScript, Three.js 0.160.0, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-unified-character-lifecycle-design.md`

## Global Constraints

- 新規依存を追加しない。
- 既存のGLB、VRM、Meshy出力、アニメーションクリップを再生成・置換しない。
- Actorの移動Transformと親Groupの可視状態はライフサイクル管理から分離する。
- Loading中は旧モデルを表示しない。Failed時のみ明示設定に従ってfallbackを表示する。
- `disposeCharacter` でgeometry / material / texture / skeleton / animatorを適切に解放する。
- 実機iPhone Safariの確認をCI WebKit合格と混同しない。

## Review Focus

- ロード中にギャラリーを閉じた場合: Actorの本来の可視状態を維持し、fallbackを再表示しない。
- ロード失敗時: 許可されたfallbackだけを表示し、loading状態を残さない。
- Disposed後にGLBが到着した場合: Actorへ追加せず、モデルとAnimatorを解放する。
- 複数の呼び出し元から同一Actorのロードが要求された場合: 既存のPromise共有を維持し、コンポーネントを二重生成しない。
- 静的なGearとSkinnedMeshを持つ人型: 同じ表示契約で扱い、各専用ローダーの検証要件を維持する。

---

### Task 1: 正しいギャラリー競合を再現するE2Eテスト

**Files:**
- Modify: `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: 現行 `window.__gameDebug`、イントロ画面と `#character-gallery-close`。
- Produces: Seriaの `loading` / `loaded` / 親Actorの `visible` / fallback表示状態を検証する再現テスト。

- [x] **Step 1: 薬草師テストをSeriaギャラリー遅延テストへ置換**
  - `seria.glb` の応答をPlaywright routeで保留する。
  - イントロ全6行を進め、自動で開く仲間ギャラリーを待つ。
  - GLBが保留中であることを確認してギャラリーを閉じる。
  - 閉じた後もSeriaのActorが可視状態を保ち、fallbackが非表示であることを検証する。
  - 応答を解放し、ロード後にGLBがReadyとなりfallbackが非表示のままであることを検証する。

- [x] **Step 2: CIで現行実装の失敗を確認**
  - Run: GitHub Actions CI（WebKit mobile E2E、Chromium desktop E2E）。
  - Expected: 新しいfallback表示アサーションが現行実装で失敗する。失敗がテスト不備や環境エラーでないことを確認する。

- [x] **Step 3: Commit**
  - Message: `test: reproduce party gallery character fallback race`

### Task 2: 共通CharacterComponentと仲間ローダーの統合

**Files:**
- Create: `src/game/character-component.ts`
- Modify: `src/game/external-character-runtime.ts`
- Modify: `src/main.ts`
- Test: Task 1のPlaywrightテスト

**Interfaces:**
- Produces: `CharacterComponent(root, options)`、`beginLoading()`、`setReady(model)`、`fail()`、`dispose()`、`state`、`fallbackVisible`。
- `external-character-runtime.ts` は既存の `disposeCharacter` をfallback / late model disposerとして渡す。

- [x] **Step 1: CharacterComponentを実装**
  - fallbackノードを初期化時に捕捉する。
  - `beginLoading` でfallbackを非表示にする。
  - `setReady` で、未破棄の場合のみモデルを親Groupに登録し、fallbackを解放する。破棄済みなら到着モデルを即時解放しfalseを返す。
  - `fail` でfallbackを明示設定に従って再表示する。
  - `dispose` は以降のsetReadyを拒否する。

- [x] **Step 2: Party humanoid / Gearローダーを統合**
  - ロード開始時にActorのCharacterComponentをloadingにする。
  - GLBのmesh・rig・animation検証完了後のみsetReadyする。
  - 例外時はfailし、既存エラー経路を維持する。
  - Animator作成後にDisposedが判明した場合はAnimatorも解放する。

- [x] **Step 3: Debug diagnosticsを追加**
  - `characterAssets` に `fallbackVisible` と `lifecycleState` を追加。
  - E2Eからロード中と成功後の状態を観測できるようにする。

- [x] **Step 4: Task 1を再実行**
  - Run: CI WebKit mobile / Chromium desktop E2E。
  - Expected: Seria fallback競合テストが成功する。

- [x] **Step 5: Commit**
  - Message: `feat: add shared character visual lifecycle`

### Task 3: 村人・長老・王・森の敵へ展開

**Files:**
- Modify: `src/main.ts`
- Modify: `src/game/character-component.ts`（必要な境界のみ）
- Test: 既存E2EとTask 1の回帰テスト

**Interfaces:**
- Consumes: Task 2の `CharacterComponent`。
- Produces: 村人・Story NPC・森の敵が同じLifecycle state contractを使う実装。

- [x] **Step 1: 村人とStory NPCの生成時にComponentを紐付け**
  - 仮モデルを作成した段階でComponentを保持し、GLBロード直前にLoadingへ遷移する。

- [x] **Step 2: 村人・長老・王のモデル差し替えをsetReadyへ変更**
  - `group.clear()` で表示状態を直接操作せず、既存のモデル構築・アクセサリー・props・アニメーション設定後に一括コミットする。
  - ロード例外時は各ComponentをFailedへ遷移させる。

- [x] **Step 3: 森の敵のfallback/model切替をComponentへ統合**
  - 森の敵GLBのロード開始でLoading、モデル装着後Ready、失敗時Failedへ遷移する。
  - 森の敵固有のアニメーションMixerとbattle-purposeによる表示切替は維持する。

- [x] **Step 4: 破棄経路を統合**
  - pagehide時に各Componentを先にDisposedへ遷移させ、その後既存のリソース解放を行う。
  - 遅延ロード完了がDisposed Actorへモデルを再接続しないことを確認する。

- [x] **Step 5: Commit**
  - Message: `refactor: unify npc and enemy character lifecycle`

### Task 4: 全体検証と仕上げ

**Files:**
- Modify: `docs/superpowers/specs/2026-12-27-unified-character-lifecycle-design.md`（必要なら実装差分を追記）
- Modify: `README.md`（開発者向けのアーキテクチャ説明が必要な場合のみ）

- [ ] **Step 1: 全CI検証**
  - Run: `npm run typecheck`、`npm test`、`npm run inspect:character-assets`、`npm run validate:gltf`、`npm run build`、`npm run test:e2e`。
  - Expected: 各コマンドが終了コード0。GitHub ActionsのWebKit / Chromiumジョブが成功。

- [ ] **Step 2: Branch review**
  - 変更差分と状態遷移、非同期ロードの破棄競合、アセット解放を再点検する。
  - サブエージェントが使えない場合はself-reviewとし、その制約を報告する。

- [ ] **Step 3: PR #122を更新**
  - PR本文に共通Lifecycle設計、検証結果、実機Safari未確認を記録する。
  - PR #114は別作業として変更・マージしない。
