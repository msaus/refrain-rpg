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
Leonの統合・圧縮済みGLB public/assets/characters/leon.glb はGitにコミット済みです。Viteが dist/assets/characters/leon.glb として同梱し、ゲームは /assets/characters/leon.glb から読み込みます。他の6人とNPCは既存のローカルモデルを維持します。GLB読み込み失敗時はローカルLeonを表示します。

GLBはスキンメッシュと5種類のアニメーション（Idle / Walk / Attack / Damage / Victory）を含みます。Meshopt + KTX2/Basisで圧縮し、約1.22 MiBです。圧縮・検証手順は docs/character-art/meshopt-ktx2-mobile-pipeline.md、配信設定は docs/character-art/cloudflare-workers-character-assets.md を参照してください。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、カメラ追従、タッチ/キーボード移動、マップ別セーブ、第1〜9章、王妃の地下遺跡、原始時代の水源の谷、文明時代の水路都市、崩壊した未来の避難所、時空の裂け目、超未来の軌道都市、王妃の時代の王宮庭園、時代融合の収束領域、アシャ・リゼ・ギア・ゼレヴァンの加入、三つの封印/水ルーン/アーカイブ端末/電池セル/時間の錨/記憶片/王妃の誓約/時代の断片、各章固有ボスと敵行動予告、レオン・セリア・グラン・アシャ・リゼ・ギア・ゼレヴァンの同行、リゼの電磁パルス、ギアの修復パルス、ゼレヴァンの時縛、ORAメモリー復元、セリアの記憶の真実、Leon限定の圧縮GLB読み込み
- テスト: 移動、会話中の移動停止、マップ境界、HP/MP、旧セーブ互換性、各マップIDと進行データの保存/検証、敵行動サイクル、封印パズル、水ルーン/アーカイブ端末/電池セル/時間の錨/記憶片/王妃の誓約/時代の断片の重複防止・完了判定、Playwrightの第1〜9章遷移・各ボス戦スモーク
- 未実装: ATB（Active / Wait）戦闘、複数敵・敵ごとの高度なAI、装備/所持品/成長/クエスト、最終章のメインシナリオ、残りのダンジョン/ボス/サブクエスト、オリジナル音楽・効果音、全キャラクター固有アニメーション
- LeonのIdle / Walk / Attack / Damage / VictoryアニメーションはGLBに収録済みです。ゲーム全体の演出・各キャラクター固有モーションは今後の開発対象です。
- iPhone Safari実機テストは、実機またはBrowserStack等での確認が必要です。Playwrightで実機確認を代替したとは扱いません。

### Tripo character production
- [Tripo production pipeline and seven character turnaround references](docs/character-art/tripo-production-pipeline.md)

### Candidate free character resources
- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) — CC0
- [Vinish.Dev Base Bodies](https://vinish.dev/free-3d-models/base-bodies) — CC BY 4.0; attribution required
