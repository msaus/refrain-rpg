# 時環のリフレイン — TDD基盤

このリポジトリは、旧単一HTML試作を置き換えるためのTypeScript/Vite/Three.jsプロジェクトです。

## セットアップ
```bash
npm install
npx playwright install
```

## TDD/テスト

GitHub上でテストのRED/GREENを確認して進める標準手順は [GitHub Actionsを使ったTDD開発手順](docs/development/github-actions-tdd-workflow.md) を参照してください。
```bash
npm test                 # Vitest: ゲームロジック単体テスト
npm run test:e2e         # Playwright: ブラウザ起動・操作テスト
npm run build            # TypeScript検査 + 本番ビルド
```

## ローカル起動
```bash
npm run dev
```

## Cloudflare Workersへの配置
Viteの dist/ をWorkersの静的アセットとして配信します。ゲーム本体とキャラクターGLBは同じWorker・同じオリジンから配信します。独自ドメイン、R2バケット、外部アセットURL、CORS設定は不要です。

本番デプロイは main へのpushでGitHub Actionsが実行します。TypeScript検査、単体テスト、PlaywrightのChromium/WebKit E2E、本番ビルド、GLB/Basisアセット検証がすべて成功した後にWranglerで配信します。手動実行も main 以外からの本番デプロイはできません。GitHub Actionsの cloudflare environmentに既存の CLOUDFLARE_API_TOKEN と CLOUDFLARE_ACCOUNT_ID が必要です。

## キャラクターGLB
Leonの統合・圧縮済みGLB `public/assets/characters/leon.glb` はGitに保持し、操作キャラクターに読み込みます。読み込みに失敗した場合は `createLeonV2Protagonist` をフォールバックとして使用します。村人用には別の保存済み元Leonリグ `public/assets/characters/source/leon/villager-base.glb` を使用します。他の6人の仲間も既存のローカルGLBを表示時に読み込みます。

Leon GLBはスキンメッシュと6種類のアニメーション（Idle / Walk / Run / Attack / Damage / Victory）を含みます。Meshopt + KTX2/Basisで圧縮済みです。ただし、ターンアラウンドとの見た目の一致・接地・アニメーションのiPhone Safari実機確認は未完了であり、モデルの最終承認とは区別します。圧縮・検証手順は `docs/character-art/meshopt-ktx2-mobile-pipeline.md` を参照してください。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、カメラ追従、タッチ/キーボード移動、セーブ、基本的な章進行の土台、パーティとNPCのGLB読み込みランタイム
- テスト: 移動、会話中の移動停止、マップ境界、HP/MP、セーブデータ検証、Playwright起動/操作スモーク
- 未実装: 完成版の会話演出、敵AI、戦闘UI、仲間加入、ダンジョン、章全体のシナリオ、ゲーム全体の音楽・効果音
- LeonのIdle / Walk / Run / Attack / Damage / VictoryアニメーションはGLBに収録済みです。ゲーム全体の演出・各キャラクター固有モーションは今後の開発対象です。
- iPhone Safari実機テストは、実機またはBrowserStack等での確認が必要です。Playwrightで実機確認を代替したとは扱いません。

### Tripo character production
- [Tripo production pipeline and seven character turnaround references](docs/character-art/tripo-production-pipeline.md)

### Candidate free character resources
- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) — CC0
- [Vinish.Dev Base Bodies](https://vinish.dev/free-3d-models/base-bodies) — CC BY 4.0; attribution required

## commit前のローカル検証

commit前に型エラー・ユニットテスト失敗・本番ビルド失敗を検出するには、Gitフックを有効にします。

```bash
git config core.hooksPath .githooks
```

以後、commit時に `npm run validate:precommit` が実行されます。型チェック、Vitest、本番ビルド（キャラクターアセット検証を含む）のいずれかが失敗した場合、commitを中止します。

フックを使わず手動で確認する場合:

```bash
npm run validate:precommit
```

初回セットアップ時と、別の作業コピーを作成したときは、各作業コピーでGitフックの有効化が必要です。GitHub ActionsのCIとブラウザE2Eは引き続き最終検証として実行されます。

## GitHub Codespaces

リポジトリには `.devcontainer/devcontainer.json` を用意しています。Codespacesを作成すると、CIと同じNode.js 24.22.1系・npm 10.9.2を使い、依存関係、Chromium/WebKit、Gitフックを初期設定します。

1. GitHubでこのリポジトリを開き、**Code → Codespaces → Create codespace on main** を選択します。
2. Codespaceが起動したら、ターミナルで `npm run typecheck`、`npm test`、`npm run build` を実行できます。
3. `npm run dev` でViteを起動すると、5173番ポートが転送されます。
4. TypeScriptの診断はVS Code内蔵TypeScript Language Serverで表示されます。Error Lens拡張でエラーをエディタ上にインライン表示できます。
5. commit時には `.githooks/pre-commit` が `npm run validate:precommit` を実行します。

Codespacesの作成・起動自体はGitHub上で行ってください。GitHub MCPのリポジトリ操作機能だけではCodespaces内のシェルへ直接接続できないため、ChatGPTからの直接ターミナル操作には別途リモート実行ブリッジが必要です。


## キャラクター監査ツール

既存の7体のGLBを変更せずに構造確認するには、次を実行します。

```bash
npm run inspect:character-assets
```

glTF Transformでシーン、メッシュ、マテリアル、テクスチャ、アニメーションクリップを読み取り、6体の人型キャラクターに必要な6種類のモーションがあること、Gearが静的モデルであることを検査します。このコマンドはGLBを書き換えません。

Playwright E2Eには `@axe-core/playwright` によるギャラリーのアクセシビリティ検査を含みます。Three.jsの描画コール・三角形数・ジオメトリ数・テクスチャ数は `window.__gameDebug().rendererInfo` で確認できます。これらは性能診断値であり、実機での見た目の承認を代替しません。


### Khronos公式glTF Validator

7体のキャラクターGLBをglTF 2.0仕様に照らして検査するには、次を実行します。

```bash
npm run validate:gltf
```

エラーが1件でもあればコマンドは失敗します。警告・情報・ヒントもアセット別にJSONで表示します。既存のglTF Transform検査とは別の検査であり、ファイルは読み取り専用です。
