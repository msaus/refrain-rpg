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


## Character art and assets

The current player and village residents are bespoke Three.js procedural characters. The village has eight profession-specific resident variants with different proportions, faces, hairstyles, clothing, and equipment. Their idle gestures and ambient movement are animated in the scene.

A separate concept-art sheet was generated as a visual direction reference. It is not currently shipped as a runtime asset. AI-generated concept art is not a substitute for rigged 3D character models; the runtime characters remain procedural until suitable redistributable models are integrated.

### Candidate free character resources

- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) — CC0, humanoid rig, GLTF/FBX/Blend, optimized game topology. Confirm the exact downloaded Standard pack contents before integration.
- [Vinish.Dev Base Bodies](https://vinish.dev/free-3d-models/base-bodies) — GLB, rigged humanoid bodies, CC BY 4.0; attribution required.
- [Vinish.Dev Character Animations](https://vinish.dev/free-3d-models/character-animations) — GLB animation clips, CC BY 4.0; attribution required.

No external character model is currently bundled into the game. Any future integration must preserve license notices and be tested for mobile download size and animation compatibility.
