# CI並列化・実行時間短縮 設計書

- Issue: [#130](https://github.com/msaus/refrain-rpg/issues/130)
- 対象ベース: `main` @ `24a2a5a178d87e5146cf4be751cb87464387cfa6`
- 作成日: 2026-12-28

## 目的

既存の検証を一切削らず、GitHub Actions の必須CIを短縮する。目標はPR開始から全必須チェック完了まで3分以内だが、runner待ち・同時実行枠・キャッシュ状態を含む複数回の実測で評価し、達成を保証値として扱わない。

## 現状と観測

- `.github/workflows/ci.yml` は変更検知、Turborepoによるtypecheck/unit/build、Playwright E2E、キャラクター視覚確認で構成される。
- Playwrightは `fullyParallel: true`、CI worker数1。現行E2E matrixはWebKit 1 shard、Chromium 2 shards。
- 視覚確認は1テスト内で7体を順番に選択し、各キャラクターの正面・背面の計14枚とギャラリーUI画像を保存する。モデルはギャラリー選択時に遅延ロードされる。
- `window.__gameDebug().requestAllPartyAssets()` は全パーティモデルを順番にロードするAPIであり、個別ロードAPIは公開されていない。個別テストは既存のギャラリー選択UIを通じて対象モデルをロードする。
- 直近のmain push runはPRテンプレートのみの変更で検証jobがスキップされており、性能比較の基準には使えない。以前の完全なCI runは全job成功しているが、job単位の開始・終了時刻を別途取得して基準値として記録する必要がある。

## アプローチ

1. **Playwright shardを増やし、視覚確認をテスト単位に分割（採用）**
   - 通常E2EはChromium 4 shards、WebKit 2 shards。既存の1 worker/runnerと全テストを維持する。
   - 視覚確認を「UI/7体ロスター確認」と「キャラクターごとの正面・背面撮影」に分割し、7体の画像を各1回ずつ必ず生成する。視覚確認は3 shardsで並列実行する。
   - 各キャラクターのロードはギャラリー選択操作を使い、テスト専用の本番APIを増やさない。
   - トレードオフ: runner起動・npm ci等の固定費と並列runner消費が増える。実測で待ち時間や総所要時間が悪化した場合はshard数を調整する。

2. **単一の巨大視覚テストを維持し、通常E2Eだけshard増加**
   - 実装リスクは低いが、視覚確認が直列のまま残り、現状の主要ボトルネックを解消できないため不採用。

3. **CI検証を削除・条件付き非必須化**
   - 時間だけは短く見えるが、品質要件に反するため不採用。

## 設計

### Playwright

- CI worker数は1を維持し、同一runner上のWebGLコンテキスト競合を避ける。
- `fullyParallel: true` を維持し、テスト単位のshardingを使う。
- 通常E2E matrix:
  - `chromium-desktop`: shard 1/4〜4/4
  - `webkit-mobile`: shard 1/2〜2/2
- 視覚確認:
  - ロスター/UI確認テストで7名全員の表示名とギャラリー操作を検証し、UI証跡を保存。
  - 7つの独立テストで各キャラクターを選択し、モデルのロード成功、正面・背面のカメラ遷移、2枚のcanvas画像を保存。
  - 3 shardsで実行し、テスト単位に分配する。
  - 画像ファイル名にキャラクターIDを含め、各テストのPlaywright output directoryに保存する。Artifact名にはshard番号を含める。
- 14枚のキャラクター画像とUI証跡を削除・省略しない。ロード失敗・撮影失敗は必須CI失敗とする。

### CI workflow

- 変更検知、Turborepo、Vercel Remote Cache、npm audit報告、GLB/character/glTF検証は維持する。
- 失敗jobのみ再実行する運用を前提とし、workflow内に成功jobの再実行を追加しない。
- Playwright browser cacheは現行key/restore-key方針を維持する。
- 必要なjobのparallel matrixを増やし、実測でrunner queue待ちが増えないか評価する。
- 変更検知でCI対象外の変更に対して検証をスキップする既存挙動を維持する。対象ファイルpatternの欠落を回帰テスト/確認で防ぐ。

## 非目標・禁止事項

- unit、typecheck、production build、Chromium/WebKit E2E、17体の配置検証、7体visual review、GLB/glTF検証を削除しない。
- Playwright workerを1より大きくしない。
- Cloudflare Workersの配信構成、静的アセット配置、R2不使用方針を変更しない。
- Vercel Remote Cache/Turborepoを置き換えない。
- 3分を達成したと根拠なく宣言しない。

## 完了判定

- 必須検証がすべて実行・成功し、全7体の視覚証跡が揃う。
- Remote Cacheのread/writeと実際のcache hitを確認する。
- PR headで複数回測定し、runner待ち時間、各jobの実行時間、全必須チェックの開始から完了までを記録する。
- 3分未達の場合は最大要因と全検証維持時の実測下限を報告する。
- Superpowersレビューで正当な未解決指摘が0件。
