# 共通ワールドアセット・ライフサイクル設計

日付: 2026-12-27
対象: `refrain-rpg`

## 目的

キャラクターだけでなく、建物・樹木・地形周辺の環境物・街の小物も、読み込み、表示切替、失敗時のフォールバック、破棄を同じ規則で扱う。ロード経路ごとの独自フラグや `group.clear()` による場当たり的な差し替えを減らし、iPhone Safariでのメモリ破棄と再利用を安全にする。

## 現状

- `CharacterComponent` が仲間・村人・NPC・森の敵の表示ライフサイクルを管理している。
- `loadTreeEnvironmentAssets` は手続き型樹木をfallbackとして作成後、GLBのfoliage cluster / broadleafへ差し替える。現在は子ノードの手動disposeと `group.clear()` が混在している。
- 村の4棟の建物は `addHouse` で手続き型Groupとして構築されている。
- 村と王都の小物は `village-props.ts` / `royal-town-props.ts` で配置ごとのGroupを作るが、生成後の所有権・破棄責任は明示されていない。
- Three.js 0.160.0、GLTFLoader、SkeletonUtilsを既に使用しており、新規依存は不要。

## DDDの適用方針

DDDはドメインの複雑さを整理するために必要な範囲だけ採用する。クラス数や抽象化を増やすこと自体を目的にしない。

### Bounded Context / 責務境界

- **World（ゲームドメイン）**: Actor、Building、Prop、Environmentなど、ゲーム内で意味を持つ対象の識別・位置・状態・相互作用を扱う。戦闘、会話、扉の開閉、宝箱の取得などのルールはこの境界に置く。
- **Visual Asset（表示・アセット）**: Three.js Object3D、GLB/VRM、fallback、AnimationMixerとの接続、読み込み状態、GPUリソース所有権を扱う。AssetComponent / AssetManagerはこの境界に属する。
- **Scene Runtime（実行時の調整）**: 現在のマップ・時代のScene Sessionを開始・終了し、World対象とVisual Assetの対応付け、ロード、破棄順序を調整する。SceneLifecycleはこの境界の調整役とする。

### DDDパターンの使い分け

- **Entity**: ゲーム進行中に同一性を保つActor、Building、Propなどに適用する。Three.jsのMeshやGroupそのものをDomain Entityとして扱わない。
- **Value Object**: 必要になった箇所だけAssetId、AssetUrl、SceneId、WorldPositionなどを導入し、不正な値や座標系の混同を防ぐ。単なる文字列ラッパーを一律に作らない。
- **Aggregate**: 宝箱の取得状態、扉と鍵、Actorの装備など、整合性を一貫して守る必要が出たゲームルールに限定する。全アセットを巨大なAggregateにまとめない。
- **Repository / Domain Service**: ゲームセーブやドメイン状態の永続化・検索が必要な場合に導入する。GLBのキャッシュはドメインRepositoryではなくAssetManagerというInfrastructure Serviceとして扱う。
- **Domain Event**: DoorOpened、ChestClaimed、ActorDefeatedなど、別のドメイン処理が反応する必要がある場合に限る。単なるモデル読み込み完了をDomain Eventにしない。

### 依存ルール

- WorldのルールはThree.js、GLTFLoader、AssetManagerに直接依存しない。
- Visual AssetはWorldの内部ルールを判断せず、表示・ロード・解放だけを担当する。
- Scene Runtime / Application層がWorld対象とVisual Assetを結び付ける。
- ドメイン状態（扉が開いている、宝箱取得済み、建物破壊済み）と表示状態（GLB loading / ready / failed / disposed）を混同しない。
- 現在の実装移行では既存のゲームロジックを大規模に再設計せず、まず境界を明確にし、機能変更時に必要な箇所から段階的に導入する。

## 採用方式

**共通の `AssetComponent` をライフサイクルの唯一の所有者とし、用途別コンポーネントは薄い型付きレイヤーにする。**

- `AssetComponent`: root、fallback、active model、Loading / Ready / Failed / Disposed、非同期完了後の遅延接続拒否、モデル解放を管理する。
- `CharacterComponent`: 既存APIを保つ互換レイヤー。移動・アニメーション・戦闘ロジックは持たない。
- `BuildingComponent`: 家・城・遺跡・店舗などの建物Groupを所有する。
- `EnvironmentComponent`: 樹木・草・岩・地形装飾など環境Groupを所有する。
- `PropComponent`: 家具・宝箱・街灯・市場什器などの小物Groupを所有する。
- `AssetManager`: URL単位でGLTF読み込みPromiseとテンプレートを共有し、同じURLの重複ダウンロードを防ぐ。インスタンスはSkeletonUtils.cloneで作成する。
- `SceneLifecycle`: シーン単位のComponentとAssetManagerを登録し、マップ・時代の終了時にインスタンスを先に解放してからテンプレート資源を解放する。

### リソース所有権

- GLTFテンプレートのGeometry / Material / TextureはAssetManagerが所有し、シーン終了まで保持する。
- インスタンスはテンプレートのGeometryとMaterialを共有する。個別の色変更などが必要なインスタンスだけMaterialをcloneし、共有TextureはAssetManagerが所有する。
- Componentの破棄はインスタンスをSceneから切り離し、インスタンス固有Materialのみ解放する。共有Geometry / Material / Textureは解放しない。
- SceneLifecycleは全Componentの破棄完了後にAssetManagerを破棄し、共有資源を一度だけ解放する。
- 同じGLBを複数のActorや木が使っても、一つのComponentを破棄しただけで他のインスタンスが壊れてはならない。

### 状態契約

- Loading: fallbackを非表示にし、古いモデルを一時表示しない。親rootのTransformとゲーム上のvisibleは変更しない。
- Ready: 検証済みinstanceだけをrootへ追加し、fallbackを同一処理内で非表示にする。
- Failed: 設定で許可されたfallbackのみ表示する。
- Disposed: 後からロードが完了しても接続せず、生成済みinstanceを解放する。以降の状態変更を拒否する。

## 適用範囲と段階

1. 共通基盤を実装し、既存CharacterComponentのAPIと挙動を維持する。
2. 樹木GLB差し替えをEnvironmentComponentへ移し、手動clear/disposeをなくす。
3. 既存の建物Groupと村・王都の小物GroupをBuildingComponent / PropComponentで登録し、SceneLifecycleで所有権を一元化する。
4. GLTFテンプレート共有をAssetManagerへ集約する。既存GLBを再生成・再圧縮しない。

## 非目標

- キャラクター・建物・小物の造形、配置、色、アニメーション、ゲーム進行の変更。
- 現時点でのLOD距離・品質段階の導入。実機計測前に推測でLODを追加しない。
- 全ての手続き型GeometryをGLBへ置換すること。
- React Three Fiberへの移行、新規依存追加、Meshy等による重複アセット生成。
- 実機iPhone Safari確認をCI WebKitテストで代替したと主張すること。

## 成功条件

- すべての用途別Componentが同じ状態遷移とDisposed後の非同期ガードを使う。
- 同じURLを同時に要求してもGLTFロードは一度だけで、独立したScene Objectインスタンスが返る。
- 一つのインスタンスを解放しても同じテンプレート由来の他インスタンスは表示・描画できる。
- シーン終了時にインスタンス固有資源と共有資源が各一度だけ解放される。
- 樹木GLBの読み込み失敗時は既存手続き型樹木が維持される。
- 既存の4棟、街の小物、樹木の見た目・配置・当たり判定を変更しない。
- TypeScript、Vitest、GLB検証、Production build、Chromium / WebKit E2Eが成功する。
