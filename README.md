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
Viteの `dist/` を静的アセットとして配信する構成にします。既存WorkerのHTML文字列返却処理に、このHTMLを埋め込まず、Viteのビルド成果物一式を静的アセットとして配信してください。Workersのデプロイ方式（Wrangler設定）は既存プロジェクトに合わせて追加が必要です。

## 現時点の範囲
- 実装済み: Three.jsの3Dシーン、主人公、村の簡易環境、カメラ追従、タッチ/キーボード移動、セーブ、基本的な章進行の土台
- テスト: 移動4方向、会話中の移動停止、マップ境界、HP/MP、セーブデータ検証、Playwright起動/操作スモーク
- 未実装: 完成版の会話演出、敵AI、戦闘UI、仲間加入、ダンジョン、章全体のシナリオ、音楽/アニメーション
- iPhone Safari実機テストは、実機またはBrowserStack等での確認が必要です。テストを実行したと偽っていません。


## Character asset credit

The player knight uses the **KayKit Knight** community asset by Kay Lousberg, distributed on GameCrew under the **CC0 1.0 Universal** license. The GLB includes a rigged humanoid skeleton and animation clips. Source: https://gamecrew.ai/library/community--model-knight-016c53
