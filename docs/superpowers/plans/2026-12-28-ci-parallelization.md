# CI並列化・実行時間短縮 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** すべての既存検証を維持したまま、PR必須CIの実測完了時間を短縮する。

**Architecture:** Playwrightのテスト単位shardingを活用し、通常E2Eと7体の視覚証跡を複数runnerに分配する。各runnerはWebGL競合を避けるためworker 1を維持し、Turborepo/Vercel Remote Cacheと既存の変更検知を保持する。

**Tech Stack:** GitHub Actions, Playwright, TypeScript, Turborepo, Vercel Remote Cache.

**Spec:** `docs/superpowers/specs/2026-12-28-ci-parallelization-design.md`

## Global Constraints

- Chromium/WebKit E2E、unit tests、typecheck、production build、character asset checks、glTF validation、17体配置検証、7体visual reviewを削除しない。
- Playwright CI worker数は1を維持する。
- Vercel Remote Cache/Turborepoを維持する。
- Cloudflare Workers静的配信を維持し、R2は使用しない。
- PRはIssue #130を `Closes #130` で関連付ける。
- 失敗jobのみを再実行し、成功jobを不要に再実行しない。

## Review Focus

- shard分割でテストが欠落・重複しないこと。
- WebKit/Chromiumで同じE2Eテストの前提が壊れないこと。
- キャラクター視覚確認で7体すべてが正しく選択・ロードされ、14枚すべての画像が生成されること。
- Playwright artifact名がmatrix間で衝突しないこと。
- 変更検知patternの変更により必要な検証jobがスキップされないこと。

---

### Task 1: 視覚確認テストを独立した単位に分割

**Files:**
- Modify: `e2e/smoke.spec.ts`

**Interfaces:**
- Existing UI: `#character-gallery-toggle`, `#character-gallery-select-<id>`, `#character-gallery-view-front`, `#character-gallery-view-back`.
- Existing debug contract: `window.__gameDebug().characterAssets`; do not add production-only loading API.
- Character IDs: `leon, seria, rize, gran, gear, asha, zelevan`.

- [ ] **Step 1: 既存テストの証跡要件を固定するテスト構造にする**
  - 7体ロスター名の検証とgallery UI screenshotを独立テストにする。
  - 各キャラクター用に独立したtest caseを作り、対象選択後に `characterAssets` の `loaded && !failed` をpollする。
  - 各test caseでfront/backのcamera transitionを待ち、`character-audit-<id>-front.png` と `character-audit-<id>-back.png` を保存する。
- [ ] **Step 2: REDを確認する**
  - 実行: `npm run test:e2e -- --project=chromium-desktop --grep "character gallery visual review"`
  - 分割後のテスト名をgrepし、期待するケース数と証跡ファイル名が確認できること。最初はテスト構造の不一致で失敗することを確認する。
- [ ] **Step 3: 実装する**
  - 共通のgallery起動・キャラクター撮影helperを抽出し、各test caseは1体のみを選択する。
  - 全体のtimeoutは各テストのモデルロード/撮影時間に合わせて設定する。
- [ ] **Step 4: GREENを確認する**
  - 実行: `npm run test:e2e -- --project=chromium-desktop --grep "character gallery visual review"`
  - 期待: UI証跡1件、キャラクター別テスト7件が成功し、14枚の画像が生成される。
- [ ] **Step 5: 既存E2E全体を確認する**
  - 実行: `npm run test:e2e`
  - 期待: 既存の全テストが成功する。

### Task 2: 通常E2Eのshard数を拡張

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Matrix keys remain `project`, `browser`, `shard`, `shard_total`.
- Playwright CLI continues to receive `--shard=<shard>/<shard_total>`.

- [ ] **Step 1: Matrix contractを確認する**
  - Chromium 4 shardsとWebKit 2 shardsのinclude entriesを検証するworkflow-level assertionまたは静的チェックを追加する。
- [ ] **Step 2: REDを確認する**
  - 現行matrixが期待する6組の組合せと一致しない状態で、検証が失敗することを確認する。
- [ ] **Step 3: Matrixを変更する**
  - Chromium shard 1/4〜4/4、WebKit shard 1/2〜2/2を設定する。
  - worker 1、fail-fast false、E2E全テスト、失敗artifact uploadを維持する。
- [ ] **Step 4: GREENを確認する**
  - matrix検証を実行し、重複/欠落なく6組であることを確認する。
  - 各shardをローカル相当で実行可能な範囲で確認する。

### Task 3: 視覚確認を3 shardsに分散しartifactを保持

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Playwright project: `chromium-desktop`.
- Grep targets: visual review UI test and seven character-specific visual tests.
- Artifact names include `matrix.shard`.

- [ ] **Step 1: 視覚確認matrixの期待値を検証する**
  - 3 shardsすべてが `chromium-desktop` の同一テスト集合を対象とすることを確認する。
- [ ] **Step 2: REDを確認する**
  - 現行workflowに3 shard分のvisual matrixがない状態で検証が失敗することを確認する。
- [ ] **Step 3: Workflowを分割する**
  - `visual-review` を3 shard matrixにする。
  - 各jobで `--shard=x/3` を渡し、同じtest grepを使う。
  - Artifact名にshard番号を含め、すべての `test-results/` を保存する。
- [ ] **Step 4: GREENを確認する**
  - workflow YAML/Matrixを検証し、全8 visual testsが3 shardsに配分されることを確認する。
  - CIで7体の14画像とUI証跡を確認する。

### Task 4: CI実測・Remote Cache・変更検知を検証

**Files:**
- Modify: `.github/workflows/ci.yml` only if measured evidence identifies a safe required improvement.
- Update: Issue #130 and PR body/comments with measurements.

- [ ] **Step 1: Baselineを記録する**
  - 完全なCI runのjob開始/終了時刻、queue待ち、総時間を取得する。template-only runは除外する。
- [ ] **Step 2: PR headの全CIを実行する**
  - Chromium/WebKit E2E、visual review、verify、asset/glTF checksがすべて成功することを確認する。
- [ ] **Step 3: Remote Cacheを確認する**
  - PRでremote readが動作し、main pushでremote writeが動作し、実際のcache hitがログにあることを確認する。
- [ ] **Step 4: 複数回計測する**
  - 少なくとも3回の完全なrunでqueue待ちとjob実行時間を記録し、中央値と最長値を報告する。
- [ ] **Step 5: Issue/PRに結果を記録する**
  - 3分達成/未達、ボトルネック、全検証維持時の実測最短値を記載する。

### Task 5: Superpowers reviewと最終検証

**Files:**
- Review all changed files.

- [ ] **Step 1: Superpowers code reviewを実施する**
  - 変更差分とIssue #130の完了条件に照らして独立レビューする。
- [ ] **Step 2: 指摘を検証する**
  - 正しい指摘を修正し、誤った指摘は根拠を記録する。修正後は再レビューする。
- [ ] **Step 3: 全検証を実行する**
  - `npm run typecheck`
  - `npm test`
  - `npm run validate:character-assets`
  - `npm run validate:gltf`
  - `npm run test:e2e`
  - production build
- [ ] **Step 4: PRを更新する**
  - PR bodyに `Closes #130` を含め、計測結果と証跡を添える。
  - 正当な未解決レビュー指摘0件、最新headの必須CI全成功、mergeableを確認する。
