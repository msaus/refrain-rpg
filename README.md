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
Viteの `dist/` をWorkersの静的アセットとして配信します。ゲーム本体とキャラクターGLBは同じWorker・同じオリジンから配信します。独自ドメイン、R2バケット、外部アセットURL、CORS設定は不要です。

## キャラクターGLB
Leonの統合・圧縮済みGLB `public/assets/characters/leon.glb` はGitにコミット済みです。Viteが `dist/assets/characters/leon.glb` として同梱し、ゲームは `/assets/characters/leon.glb` から読み込みます。他の6人とNPCは既存のローカルモデルを維持します。GLB読み込み失敗時はローカルLeonを表示します。

GLBはスキンメッシュと名前を判別できるIdleまたはWalkクリップを含む必要があります。Attack / Hurt / Victoryも同一GLB内に含まれている場合だけ再生対象になります。6つのMeshy出力は `npm run combine:leon` で同一Rigへ統合し、5種類のアニメーションを1つのGLBに収録しています。圧縮手順は [Meshopt + KTX2 mobile pipeline](docs/character-art/meshopt-ktx2-mobile-pipeline.md)、配信設定は [Cloudflare Workers asset guide](docs/character-art/cloudflare-workers-character-assets.md) を参照してください。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、カメラ追従、タッチ/キーボード移動、セーブ、基本的な章進行の土台、Leon限定のローカルGLB読み込みランタイム
- テスト: 移動、会話中の移動停止、マップ境界、HP/MP、セーブデータ検証、Playwright起動/操作スモーク
- 未実装: 完成版の会話演出、敵AI、戦闘UI、仲間加入、ダンジョン、章全体のシナリオ、音楽/アニメーション
- Leonの統合GLB（約1.22 MiB）を配置済み。Idle / Walk / Attack / Damage / Victoryを収録し、Meshopt + KTX2/Basisの圧縮検証に成功しています。
- iPhone Safari実機テストは、実機またはBrowserStack等での確認が必要です。テストを実行したと偽っていません。

### Tripo character production
- [Tripo production pipeline and seven character turnaround references](docs/character-art/tripo-production-pipeline.md)

### Candidate free character resources
- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) — CC0
- [Vinish.Dev Base Bodies](https://vinish.dev/free-3d-models/base-bodies) — CC BY 4.0; attribution required
