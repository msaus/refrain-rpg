# 共通ワールドアセット・ライフサイクル設計（改訂版）

日付: 2026-12-27
対象: `refrain-rpg`
Issue: #124
関連PR: #122, #123

## 目的

キャラクター、建物、樹木、環境物、小物の表示を安全に切り替え、同一GLB由来の複数インスタンスが互いのGPUリソースを破壊しないようにする。マップ・時代の切り替えやページ終了時には、個別インスタンスを先に無効化し、その後で共有リソースを一度だけ解放する。

同時に、ゲーム上の状態・ルールとThree.jsの表示・リソース所有権を分離する。ただしDDDの形式を先行導入せず、ゲームルールが実際に必要とする範囲に限定する。

## 現状と確認済みの課題

- `CharacterComponent` は共通の表示ライフサイクルを継承するが、Character runtimeは専用GLTF loader、AnimationMixer、Geometry/Material/Texture cloneを独自に管理している。
- `AssetComponent.dispose()` はactive modelを非表示にするだけで、登録されたrelease callbackを呼び出さない。
- `AssetManager` はGLTFのsceneだけをキャッシュし、animation clipsを公開しない。SkeletonUtils.cloneで複製したSkeletonの寿命もinstance leaseに含まれていない。
- `createFoliageCanopy` はGLB templateのGeometry/Materialを複数のInstancedMeshで共有する。後続のlandmark tree差し替えでGroup全体をtraverseして破棄すると、共有template資源まで破棄する危険がある。
- `modular-parts.ts` と村・王都のprops生成は、複数のMesh間でGeometry/Materialを共有する。Groupをremove/clearするだけではGPU資源は解放されない。
- #123で追加された共通Component/Manager/SceneLifecycleは、現時点で `src/main.ts` の樹木・建物・props実行経路に接続されていない。
- 現行のWorld / Visual Asset / Scene Runtimeという分類は、DDDのBounded Contextと技術的なレイヤーを混同している。

## アプローチの比較

### A. ゲーム全体を先に完全なDDDへ再編する — 不採用

Domain Entity、Aggregate、Repository、Domain Eventを全て先行導入し、戦闘・マップ・アセットを一斉に移動する。現状のゲームルールの複雑さに対して過剰であり、表示・配置・戦闘など無関係な挙動まで変更するリスクが高い。

### B. 技術レイヤーとドメインルールを分離し、DDDは必要な箇所だけ導入する — 採用

まずゲーム状態と表示・アセットの依存方向を明確にし、GPUリソース所有権を実装・テストで保証する。Entity等は、宝箱の取得や扉と鍵の整合性など、実際のルールに同一性や不変条件が必要になったときだけ導入する。現在のThree.js構成と既存アセットを維持しながら段階移行できる。

### C. DDDには触れず、アセット管理だけを局所修正する — 不採用

直近のリーク・二重解放リスクは抑えられるが、ゲーム状態をObject3Dへ保存する実装や、今後の機能追加時の依存逆転を防ぐ指針が不足する。

## アーキテクチャ

ここではDomainは問題領域、Application / Presentation / Infrastructureは技術的な責務レイヤーとして扱う。これらを同列のBounded Contextとは呼ばない。

- **Domain**: ゲーム上の同一性、状態、不変条件、ルール。Three.js、GLTFLoader、DOM、AssetManagerをimportしない。
- **Application / Runtime**: ユースケース、ゲーム進行、マップ・時代の開始終了、Domainと表示の調整。ドメイン状態をObject3D.userDataだけに保持しない。
- **Presentation**: Three.js Object3D、キャラクター表示、AnimationMixer、建物・環境・propsの表示、fallbackと視覚状態。
- **Infrastructure**: GLBロード・キャッシュ、GPUリソースの所有と解放、セーブデータI/O等の外部技術。

戦闘・クエスト・インベントリ等を独立したBounded Contextへ分けるのは、独自の用語・ルール・変更理由が育ち、境界を分ける利点が出た時点とする。

### DDDの採用基準

- **Entity**: 固有IDと継続するゲーム状態を持つActor、取得状態を持つ宝箱、開閉ルールを持つ扉等に限定する。単なる建物・街灯・木・MeshはEntityではない。
- **Value Object**: AssetId、SceneId、WorldPosition等について、値の検証や単位・座標系の混同防止が必要になった場合に導入する。文字列のラッパーを一律に作らない。
- **Aggregate**: 報酬二重取得防止、鍵と扉の整合性など、原子的に守る不変条件が存在する場合に導入する。表示モデルやScene全体をAggregateにしない。
- **Repository**: Domain状態の永続化・再構築のために必要な場合に導入する。GLBキャッシュはInfrastructureのAssetManagerでありDomain Repositoryではない。
- **Domain Event**: 複数の独立したドメイン処理が同じ事実に反応する必要がある場合に導入する。単なるGLBロード完了はDomain Eventではない。

## 表示・リソース所有権契約

### 所有者

1. **Asset template owner**: GLTF payload（sceneとanimation clips）をURL単位で共有し、templateのGeometry / Material / Textureと、Textureが所有するImageBitmap等のclose可能な画像ソースを保持する。
2. **Instance lease**: SkeletonUtils.cloneで作ったObject3D instanceと、そのcloneで独立生成されたSkeleton、Material、InstancedMeshのinstance buffer等を記録する。leaseのreleaseはそのinstance固有資源だけを解放し、共有template資源には触れない。
3. **Visual Component**: 表示root、fallback、active instance、状態遷移を管理する。Domain Entityではない。dispose時はactive instanceのrelease callbackを一度だけ実行する。
4. **Scene Resource Scope**: procedural Geometry / Material / Texture、AssetManager、Visual Component等を登録し、終了時にComponent/instanceを先に無効化し、共有資源を後から解放する。
5. **用途別Componentを作る基準**: 非同期のモデル差し替え・fallback・独立した表示状態を実際に持つ対象に限る。現状の静的な建物・propsはscene-owned resource disposerで十分であり、振る舞いのないBuildingComponent / PropComponentの薄いwrapperは維持しない。
6. **Character animation owner**: AnimationMixer / AnimationActionの停止・uncacheを担当する。キャラクターの既存専用loaderとanimation semanticsは、回帰テストを通して段階的に統合する。

### 禁止事項

- Object3DをDomain Entityとして扱わない。
- 共有Geometry / Material / Textureを個別instanceのreleaseでdisposeしない。InstancedMesh本体のinstance bufferは個別instanceの所有資源としてdisposeする。GLTFのLine / Points primitiveもGeometry / Materialの所有権管理対象に含める。
- 共有リソースを参照するMeshを含むGroupを、所有権を確認せずtraverseしてdisposeしない。
- `group.clear()` や `removeFromParent()` をGPUリソースの解放と見なさない。
- 一つのComponentのdisposeで別Componentの共有資源を解放しない。
- Scene終了後に完了した非同期ロード結果をSceneへ接続しない。
- AssetManagerにDomainルールやゲーム進行を持たせない。

### GLTF payload / instance契約

- Loaderは少なくとも `scene` と `animations` を保持する。
- 同一URLの同時ロードは1回にdeduplicateし、失敗したPromiseはcacheから除去して再試行できる。
- instanceはSkeletonUtils.cloneで作り、instance固有Skeletonをleaseで解放する。
- Materialをcloneする場合はcloneしたMaterialのみinstance所有とする。Textureを共有するならtemplate ownerが解放する。
- TemplateのGeometry / Material / Texture / SkeletonはAssetManagerの終了時に一度だけ解放する。
- Manager終了後のload/createInstanceは拒否し、遅れて返ったpayloadは接続せず解放する。

## ライフサイクル

- **Loading**: fallbackを隠す。既にReadyになったactive modelがある場合は、置換が成功するまで表示を維持する。親rootのTransformとゲーム上のvisibleは変更しない。
- **Ready**: 検証済みinstanceをrootへ接続し、fallbackを同一処理内で隠す。置換した旧instanceのreleaseを一度だけ行う。
- **Failed**: active modelがある場合はそれを維持する。active modelがない初回ロード失敗の場合のみ、設定されたfallbackを表示する。
- **Disposed**: active instanceをdetachしrelease callbackを一度だけ実行する。以後の遷移を拒否し、遅延ロード結果はreleaseする。

Scene終了時の順序:
1. Scene scopeをDisposedにし、新規登録・ロード完了の接続を拒否する。
2. Visual ComponentとAnimation ownerを逆順で無効化し、個別instanceを解放する。
3. procedural resource ownerとAssetManagerを解放する。
4. すべての解放処理を試行し、例外があっても後続resource cleanupを継続する。

## 適用範囲

1. AssetComponentのactive instance releaseとfallback所有権を明確化する。
2. AssetManagerでGLTF payload、animation clips、instance lease、Skeleton/Material ownershipを管理する。
3. SceneLifecycleをScene Resource Scopeとして利用し、disposer順と遅延登録をテストする。
4. 樹木のprocedural fallbackとGLB template/instanceを分離し、共有template資源を個別treeの差し替えでdisposeしない。
5. 村・王都のpropsと建物のprocedural resource cleanupを所有者単位で登録する。
6. Character専用animation runtimeは維持し、共通基盤への移行は同等のアニメーション・表示テストを用意できる範囲に限定する。

## 非目標

- 全ての建物・props・木をDomain Entity化すること。
- 空のEntity / Aggregate / Repository / EventBus等を先行量産すること。
- React Three Fiberへの移行、新規依存追加。
- 既存GLB/VRM、Meshy出力、アニメーションクリップの再生成・再圧縮。
- 見た目、配置、Transform、当たり判定、移動、戦闘、アニメーションの意図しない変更。
- 実機iPhone Safari確認をPlaywright WebKitで代替したと主張すること。
- 実測前の推測によるLOD導入。

## 受け入れ条件

- Domainコードが存在する場合、Three.js / GLTFLoader / DOMをimportしない。
- AssetComponentのdispose/replacementはactive instance releaseを高々一度だけ実行する。
- 同じURLの同時ロードは一回で、失敗後の再試行が可能。
- 同じtemplateから作った複数instanceは、片方のrelease後も他方が描画可能。
- instance releaseはinstance固有Skeleton/Material/InstancedMesh bufferだけを解放し、共有template Geometry/Material/Texture/ImageBitmapを解放しない。
- AssetManager disposeはtemplate資源を一度だけ解放し、遅延ロード結果を接続しない。
- Tree fallback交換で共有GLB資源をdisposeせず、GLB失敗時はprocedural fallbackが残る。
- Props/建物の共有Geometry/Materialを所有者単位で一度だけ解放できる。
- 既存の外観、位置、Transform、衝突、キャラクターアニメーションを維持する。
- TypeScript、全Vitest、GLB検証、Production build、Chromium E2E、WebKit mobile E2Eが成功する。
- CI成功後に差分レビューを実施し、重大な所有権・非同期競合の指摘が残らない。


## 例外時の追加所有権保証

- キャラクターSceneの複製はtransactionalに扱う。後続MeshのGeometry / Material / Texture cloneが失敗した場合、複製開始時に追跡したinstance-owned Geometry / Material / Texture / Skeleton / InstancedMesh bufferだけを解放し、source templateの資源は解放しない。
- Visual rootへの候補instance追加が失敗した場合、候補instanceのdetach/releaseを一度だけ試行し、ComponentをFailedへ遷移させる。既存active modelがある場合は維持し、初回ロードの場合はfallbackを再表示する。
