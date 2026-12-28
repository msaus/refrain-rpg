# DDD migration — Phase 0 source inventory

Date: 2026-12-28
Repository: `msaus/refrain-rpg`
Baseline inspected: `main` at `1810de93729528102ca95be5d92718b637eadd6a`
Working branch: `refactor/battle-feature-boundaries`

## Verified repository state

- PR #114 is merged. Its merge commit is the current `main` head: `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`.
- The branch was integrated with the `main` merge commit `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`; its current PR head is tracked separately below.
- At the time the architecture branch was first inspected, it contained only the plan and design documents. The current branch additionally contains the Dialogue move, Phase 0 inventory, architecture boundary helper/test, and the resource ownership audit described below.
- GitHub compare at PR head `76a0117cce9677a1bb40ce6df6675b2df3174940` reports merge base `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`, 26 commits ahead, and 0 behind. The earlier first-parent/second-parent description was inaccurate: the branch is a linear continuation of `main`, and the existing documentation commits are in that linear history.
- Root `AGENTS.md` and `CLAUDE.md` were not present (GitHub returned 404). `docs/AI_OUTPUT_VERIFICATION.md` is the repository-level AI workflow rule document.
- `package.json` uses TypeScript 5.7, Vite 6, Three.js 0.160, Vitest 3, and Playwright. The UI is plain HTML/TypeScript; React and Tailwind are not dependencies.
- `src/main.ts` is 2,908 lines / 148,243 bytes at this baseline and imports Three.js, camera-controls, GLTF/KTX2/Meshopt/SkeletonUtils plus most game modules directly.
- `src/game/` contains 26 production TypeScript modules and 22 colocated `.test.ts` files.

## Preliminary responsibility map

This is a source-level classification from all current `src/**/*.ts` modules and tests, direct static imports, the generated manifest, scripts, E2E source, and `src/main.ts` entry-point imports. It is not a complete runtime call graph. Dialogue was merged by PR #127. The next planned pure group is the Battle feature; this inventory remains the pre-migration responsibility map.

| Current module(s) | Observed responsibility | Candidate destination / treatment |
|---|---|---|
| `state.ts` | Game state, player movement and serialization; no external import observed | Candidate pure game-state feature. Decide whether it remains app state or becomes a feature only after tracing consumers/save contract. |
| `dialogue/index.ts` | Dialogue progression/session rules; no external import observed | Moved from `src/game/dialogue.ts` to `src/game/dialogue/index.ts` on PR #127; existing test moved alongside it. `main.ts` retains `./game/dialogue`, resolved by TypeScript directory-index resolution. |
| `atb-system.ts`, `battle-ai.ts`, `battle-system.ts`, `monster-data.ts` | ATB, enemy intent, battle-turn resolution, monster definitions. `battle-system.ts` imports `battle-ai.ts`. | Candidate `game/battle`; pure rules/data should remain independent of Three.js and DOM. |
| `character-designs.ts`, `villager-appearances.ts` | Character/villager design metadata | Candidate character definitions/data; generated or presentation data must not be mislabeled as domain entities. |
| `companion-follow.ts` | Companion follow-target calculation; no external import observed | Candidate pure character/party rule; verify its input/output semantics before moving. |
| `character-motion.ts` | Character locomotion/motion helpers; imports Three.js | Character presentation/runtime unless a pure calculation can be separated with tests. |
| `model-bounds.ts` | Character/static model bounds and normalization; imports Three.js | Three.js/model presentation adapter; preserve normalization and grounding contracts. |
| `leon-v2-protagonist.ts`, `mechanic-protagonist.ts` | Procedural/fallback protagonist model construction; imports Three.js | Character presentation assets; keep canonical Leon identity and fallback behavior intact. |
| `party-models.ts` | Party model creation; imports Three.js and Leon fallback | Character/party presentation composition. |
| `character-component.ts`, `environment-component.ts` | Visual components; depend on Three.js and `asset-component.ts` | Presentation adapters, not Domain Entities. |
| `external-character-runtime.ts` | Large character GLB runtime; imports Three.js, GLTFLoader, KTX2Loader, MeshoptDecoder, SkeletonUtils, model bounds, asset manager, character component, and scene lifecycle | Keep as a cohesive character runtime initially. Any split must preserve GLTF payload, skeleton/clone, animation, fallback, normalization, async-load, and disposal contracts. |
| `asset-component.ts`, `asset-manager.ts`, `scene-lifecycle.ts` | Shared visual asset state, GLTF template/instance management, and scene resource lifecycle. The first two import Three.js; AssetManager also imports SkeletonUtils. | Technical asset/runtime infrastructure. Preserve Issue #124 ownership, leases, disposal ordering, and late-load behavior; do not rename this a Domain Repository. |
| `epic-world.ts`, `tree-asset-runtime.ts`, `modular-parts.ts`, `village-props.ts`, `royal-town-props.ts` | World backdrop, tree runtime, procedural parts, village/town props | Feature-specific world presentation/definitions. Confirmed: these visual modules use Three.js; village props also import modular parts and AssetManager; royal-town props import AssetManager. There is no `world-props.ts` production module in the current tree; `world-props.test.ts` is an integration test for village and royal-town props. |
| `character-assets.generated.ts` | Generated character asset configuration/manifest | Keep generated output beside its generator/consumer contract; inspect generator script before moving. |

## Confirmed import edges from inspected module declarations

- `battle-system.ts → battle-ai.ts`
- `character-component.ts → asset-component.ts`
- `environment-component.ts → asset-component.ts`
- `external-character-runtime.ts → model-bounds.ts, asset-manager.ts, character-component.ts, scene-lifecycle.ts`, plus Three.js GLTF/KTX2/Meshopt/SkeletonUtils modules.
- `party-models.ts → leon-v2-protagonist.ts`
- `village-props.ts → modular-parts.ts, asset-manager.ts`
- `royal-town-props.ts → asset-manager.ts`
- `main.ts` directly imports the battle, dialogue, state, character, party, world, asset, and scene-lifecycle modules listed above, as well as the Three.js loaders and rendering libraries.

Direct static imports were inspected for all current `src/**/*.ts` production and test files. A scan of all 62 TypeScript/JavaScript files under `src/`, `scripts/`, and `e2e/` found no executable dynamic `import()` or `require()` calls; apparent matches in the architecture test are source-code fixture strings. In addition to the edges above, `character-assets.generated.ts` imports the `PartyCharacterId` type from `external-character-runtime.ts`; `asset-manager.test.ts` imports `tree-asset-runtime.ts` and `environment-component.ts`; `external-character-runtime.test.ts` imports `model-bounds.ts`, `scene-lifecycle.ts`, `asset-manager.ts`, and `character-component.ts`; `scene-lifecycle.test.ts` imports the asset/character/environment components and character runtime; and `world-props.test.ts` imports village and royal-town props. Other focused tests import their corresponding production module. `main.ts` imports all runtime features directly, including `./game/dialogue` (directory entry). This is a static-import map, not a runtime call graph. Dynamic import and CommonJS `require()` syntax is absent from the scanned source/scripts/E2E files.

## Dialogue migration status

- PR #127 moves `src/game/dialogue.ts` to `src/game/dialogue/index.ts` and moves the existing three-test file to `src/game/dialogue/index.test.ts`.
- The move preserves the module's two functions and two exported types. `src/main.ts` continues to import from `./game/dialogue`; TypeScript's bundler module resolution resolves the directory entry.
- The move occurred before Phase 1 automated dependency-boundary checks were implemented. This is a sequencing deviation from the plan and is recorded explicitly; no additional production files should move until Phase 1 is complete.
- Code head `5f303c14fd16c30e116c7415c493d082f00a7dd7` passed all CI, including both E2E jobs, in run [#52203268825](https://github.com/msaus/refrain-rpg/actions/runs/52203268825). The latest PR head at this inventory snapshot was the documentation-only follow-up `76a0117cce9677a1bb40ce6df6675b2df3174940`; run [#52203881171](https://github.com/msaus/refrain-rpg/actions/runs/52203881171) passed typecheck, 222 unit tests, asset inspection, glTF validation, production build, and WebKit mobile E2E. Chromium desktop reached its 20-minute job limit after the first Leon GLB test failed once and 23 other tests passed; its scheduled retry was cancelled before completion. The failure artifact showed that the `heroUsesExternalGlb` poll used the default 5-second timeout immediately after the GLB load checks. The poll is being extended to 30 seconds and the asset-heavy test timeout to 180 seconds; no production runtime code is changed by this fix.
- `state.ts` remains a later candidate: its deserializer enforces save compatibility, field validation, and numeric clamping. Moving it requires explicit legacy-save contract tests and an importer audit.

## E2E and debug contracts observed in the current source

- `src/main.ts` exposes `window.__gameDebug` with runtime readiness, game state, character loading/visibility/failure state, animation modes, character placement/bounds, gallery camera state, and renderer diagnostics.
- The current `e2e/smoke.spec.ts` uses the selectors listed below. These are external contracts even though they are not exported TypeScript APIs.
- The current source tree contains `src/game/world-props.test.ts` but no `src/game/world-props.ts`; that test covers village and royal-town prop rendering.

## Resource and behavior contracts that constrain the migration

- `AssetManager` caches complete GLTF template loads by URL. Template Geometry/Material/Texture/image sources remain manager-owned; each instance lease owns its Skeletons, InstancedMesh buffers, and optional cloned Materials. Releasing one instance must not invalidate sibling instances or shared template resources. Manager disposal releases instances before templates; a load completing after manager disposal is immediately disposed and rejected.
- Character instances use `SkeletonUtils.clone` and then clone Geometry, Material, and Texture resources per actor. Partial clone failures release only resources created by that clone. Animation owners stop actions and uncache mixer roots on disposal.
- `AssetComponent` marks itself disposed before detaching/releasing the active model, releases each model once, and maintains fallback visibility/replacement rules.
- `SceneLifecycle` invalidates registered components in reverse registration order before running shared-resource disposers in reverse order; it continues cleanup after individual errors and reports the first failure.
- Character scene teardown releases loaded source GLTFs, character roots, the KTX2 worker pool, and tracked ImageBitmap sources in the registered reverse order. Late character loads check the disposed scene state and release the source asset rather than attaching it.
- Character GLB template, cloned instance, Skeleton, AnimationMixer/Action, Geometry, Material, Texture, ImageBitmap, InstancedMesh buffers, and scene-owned procedural resources have distinct ownership/lifetime concerns. Preserve these boundaries during migration.
- Character-specific animation behavior remains in its current specialized runtime until a safe seam is demonstrated.
- Preserve canonical Leon, all seven existing character identities/assets, Idle/Walk/Run/Attack/Damage/Victory clip names where applicable, normalization/grounding, fallback, gallery/debug contracts, and asset URLs.
- Keep same-origin Cloudflare Workers static asset delivery. No Cloudflare R2 migration.
- Preserve save/load behavior and the public `window.__gameDebug` hook. The current Playwright contract includes `#opening-next`, `#hud`, `#dialogue`, `#load`, `#interact`, `#character-gallery-toggle`, `#character-gallery-close`, `#character-gallery-select-*`, `#character-gallery-view-*`, `#zoom-in`, `#zoom-out`, `#zoom-level`, `.actions`, `.zoom-controls`, `.character-gallery-roster`, `.character-gallery-panel`, `[data-dir]`, `[data-gallery-motion]`, and `canvas`. Preserve these selectors or migrate them only with explicit E2E coverage.
- Keep Tailwind/CSS work separate. The minimum supported Safari version still needs confirmation before any Tailwind major-version choice.

## Verification status

- Repository source files, direct static imports, current PR metadata, and GitHub Actions state were inspected through GitHub MCP.
- No local checkout or Codespaces terminal was available in this session. Therefore no local `npm run typecheck`, `npm test`, `npm run build`, asset-validator, or E2E command is claimed. The AST parser and cycle-detection helpers were separately exercised in an isolated Node scratch harness (2 tests passed); this is not a substitute for the repository's Vitest suite.
- Exact `main` SHA: `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`. Its CI run [#52190935194](https://github.com/msaus/refrain-rpg/actions/runs/52190935194) had Typecheck/unit/build and WebKit mobile E2E succeed; Chromium desktop E2E was cancelled, so a fully green main baseline was not established.
- PR #127 latest head at this snapshot: `76a0117cce9677a1bb40ce6df6675b2df3174940`; its CI run [#52203881171](https://github.com/msaus/refrain-rpg/actions/runs/52203881171) passed Detect changes, Typecheck/unit (222/222), asset inspection, glTF validation, production build, and WebKit mobile E2E. Chromium desktop was cancelled at the 20-minute job limit after one first-attempt failure and 23 passing tests; the failure artifact and retry state were inspected. The failure is addressed in the follow-up commit by increasing the GLB-confirmation poll timeout. The PR remains Draft and must not be merged until the follow-up head has all required checks green.
- Root `AGENTS.md` and `CLAUDE.md` were absent; `docs/AI_OUTPUT_VERIFICATION.md` was read. The supported minimum iOS/Safari version is not documented in the inspected product requirements and remains unresolved; this blocks the separate Tailwind version decision, not the current feature-boundary work.
- Cloudflare reports the preview deployed for exact PR head `76a0117cce9677a1bb40ce6df6675b2df3174940` at `https://5fdeeb8b-refrain-rpg.mspipi.workers.dev`. The available web inspection tool could not open the preview, so no visual/gameplay check is claimed.
- Issue #124 records a prior successful CI run for asset-lifecycle work (run #52102859957), but it is not a substitute for the exact-main baseline above.

## Next safe steps

1. Finish and review PR #127's exact-head Chromium and WebKit E2E jobs; do not merge while either is pending or failed.
2. Complete a separate whole-branch review, independently validate findings, then mark PR #127 ready and merge only when all required checks are green and the head SHA is unchanged.
3. Confirm the minimum supported iOS/Safari version before the separate Tailwind phase; this does not block the next pure feature migration.
4. Only after Phase 1 is merged, migrate the battle rules/data group as one cohesive slice, preserving behavior and running the complete required checks.


## Update after PR #127 merge — 2026-12-28

- PR #127 merged to `main` as `1810de93729528102ca95be5d92718b637eadd6a`.
- The merged tree's CI run #52216201631 passed typecheck, unit tests, asset inspection, glTF validation, production build, Chromium Desktop E2E, WebKit Mobile E2E, and the isolated seven-character visual review.
- Phase 1 dependency-boundary checks are now an enforced baseline. The next slice is the pure Battle feature: ATB, enemy intent/AI, party battle resolution, and monster catalog/data. The existing behavior and tests are to move together; no combat mechanics are changed.
- PR #126 (Turborepo/Vercel Remote Cache) remains a separate open PR, currently diverged from main and with a prior Chromium E2E failure. This Battle slice is based on the merged main commit and does not include or duplicate PR #126 changes.
