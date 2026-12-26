# 時環のリフレイン — TDD基盤

このリポジトリは、旧単一HTML試作を置き換えるためのTypeScript/Vite/Three.jsプロジェクトです。

## セットアップ
```bash
npm install
npx playwright install
```

## TDD/テスト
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
Leonの統合・圧縮済みGLB public/assets/characters/leon.glb はGitにコミット済みです。Viteが dist/assets/characters/leon.glb として同梱し、ゲームは /assets/characters/leon.glb から読み込みます。村人は既存のQuaterniusモデルを維持しながら、1人目にLeonの元リグを使う試験導入を行っています。`npm run dev` と `npm run build` は、`villager-base.glb` と同じ骨格のIdle / Walk / Run / Attack / Damage / Victoryを統合した `villager-leon.glb` を自動生成します。GLB読み込み失敗時はローカルモデルを表示します。

GLBはスキンメッシュと5種類のアニメーション（Idle / Walk / Attack / Damage / Victory）を含みます。Meshopt + KTX2/Basisで圧縮し、約1.22 MiBです。圧縮・検証手順は docs/character-art/meshopt-ktx2-mobile-pipeline.md、配信設定は docs/character-art/cloudflare-workers-character-assets.md を参照してください。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、カメラ追従、タッチ/キーボード移動、セーブ、基本的な章進行の土台、Leon限定のGLB読み込みランタイム
- テスト: 移動、会話中の移動停止、マップ境界、HP/MP、セーブデータ検証、Playwright起動/操作スモーク
- 未実装: 完成版の会話演出、敵AI、戦闘UI、仲間加入、ダンジョン、章全体のシナリオ、ゲーム全体の音楽・効果音
- LeonのIdle / Walk / Attack / Damage / VictoryアニメーションはGLBに収録済みです。ゲーム全体の演出・各キャラクター固有モーションは今後の開発対象です。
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
