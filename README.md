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
Viteの dist/ を静的アセットとして配信する構成です。既存WorkerのHTML文字列返却処理にビルド成果物を埋め込まず、wrangler.jsonc の assets 設定に従って dist/ を配信します。

## キャラクターGLB配信（Cloudflare R2）

独自ドメインがなくても、開発・検証中はCloudflare R2のPublic Development URL（r2.dev）で配信できます。R2バケットを作成し、Settings → Public Development URL → Enable から公開URLを有効にしてください。r2.devはCloudflareが開発用途向けに提供するURLで、レート制限があるため本番CDN用途には使わないでください。

現段階では外部GLB配信の対象をLeon 1体に限定しています。他の6人とNPCは既存のローカルモデルを維持します。設定手順、Leon用GLBの配置先、CORS JSON、GitHub Actions変数、検証コマンドは [Cloudflare R2 character asset guide](docs/character-art/cloudflare-r2-character-assets.md) を参照してください。

ローカルでは .env.example を .env.local にコピーし、VITE_CHARACTER_ASSET_BASE_URL にR2のPublic Bucket URLを設定します。GitHub ActionsではRepository → Settings → Secrets and variables → Actions → Variablesに、同名のVITE_CHARACTER_ASSET_BASE_URLを登録してください。これは公開URLなのでSecretではなくVariableです。

```bash
VITE_CHARACTER_ASSET_BASE_URL=https://pub-xxxxxxxx.r2.dev npm run verify:r2-assets
```

この検証はLeonのGLB URL 1件にHEADリクエストを送り、欠落・アクセス不可・Content-Typeの不整合を検出します。実際のブラウザ表示・アニメーション・iPhone Safari実機検証の代わりにはなりません。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、カメラ追従、タッチ/キーボード移動、セーブ、基本的な章進行の土台、外部GLB読み込みランタイム
- テスト: 移動、会話中の移動停止、マップ境界、HP/MP、セーブデータ検証、Playwright起動/操作スモーク
- 未実装: 完成版の会話演出、敵AI、戦闘UI、仲間加入、ダンジョン、章全体のシナリオ、音楽/アニメーション
- 外部GLBはLeonのみを対象とし、`characters/leon.glb` に配置します。R2未設定または読み込み失敗時はLeonを含む既存のローカルモデルを表示します。外部GLBはスキンメッシュ・Idle/Walkアニメーション・モデル境界を検証できた場合だけLeonのフォールバックと置き換えます。他の6人とNPCの外部GLB読み込みは、Leonの確認が終わるまで無効です。GLB本体のR2アップロードとiPhone実機確認は未完了です。
- iPhone Safari実機テストは、実機またはBrowserStack等での確認が必要です。テストを実行したと偽っていません。

### Tripo character production
- [Tripo production pipeline and seven character turnaround references](docs/character-art/tripo-production-pipeline.md)

### Candidate free character resources
- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) — CC0
- [Vinish.Dev Base Bodies](https://vinish.dev/free-3d-models/base-bodies) — CC BY 4.0; attribution required
- [Vinish.Dev Character Animations](https://vinish.dev/free-3d-models/character-animations) — CC BY 4.0; attribution required
