# DDD migration — Phase 0 source inventory

Date: 2026-12-28
Repository: `msaus/refrain-rpg`
Baseline inspected: `main` at `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`
Working branch: `docs/ddd-feature-boundaries`

## Verified repository state

- PR #114 is merged. Its merge commit is the current `main` head: `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`.
- The architecture branch previously contained four commits after merge base `beb2e6875b4a04b73c2498c5181ec77f4176b267`, and was one commit behind `main`.
- Comparing that branch with its merge base showed only two added files: the architecture plan and design. No application-code changes were on that branch.
- The branch now includes the current `main` as its first parent and retains its four existing documentation commits as the second-parent history.
- Root `AGENTS.md` and `CLAUDE.md` were not present (GitHub returned 404). `docs/AI_OUTPUT_VERIFICATION.md` is the repository-level AI workflow rule document.
- `package.json` uses TypeScript 5.7, Vite 6, Three.js 0.160, Vitest 3, and Playwright. The UI is plain HTML/TypeScript; React and Tailwind are not dependencies.
- `src/main.ts` is 2,908 lines / 148,243 bytes at this baseline and imports Three.js, camera-controls, GLTF/KTX2/Meshopt/SkeletonUtils plus most game modules directly.
- `src/game/` contains 26 production TypeScript modules and 22 colocated `.test.ts` files.

## Preliminary responsibility map

This is a source-level classification from file names, source headers/import declarations, tests, and current entry-point imports. It is a working map, not yet a complete runtime ownership or call-graph audit. No source file has been moved.

| Current module(s) | Observed responsibility | Candidate destination / treatment |
|---|---|---|
| `state.ts` | Game state, player movement and serialization; no external import observed | Candidate pure game-state feature. Decide whether it remains app state or becomes a feature only after tracing consumers/save contract. |
| `dialogue.ts` | Dialogue progression/session rules; no external import observed | Candidate `game/dialogue`; preserve current session API and tests. |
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
| `epic-world.ts`, `tree-asset-runtime.ts`, `modular-parts.ts`, `village-props.ts`, `royal-town-props.ts`, `world-props.ts` | World backdrop, tree runtime, procedural parts, village/town props and world prop composition | Feature-specific world presentation/definitions. Confirmed: village and royal-town props use Three.js; village props also import modular parts and AssetManager; royal-town props import AssetManager. The complete role/importer details for `world-props.ts` remain to be verified. |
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

The complete importer/importee graph is not yet signed off: indirect references, generated-module consumers, and test-only edges still need a dedicated scan. A full read of the current `src/main.ts` found no dynamic `import()` expressions in that file; this does not prove that no other source file uses dynamic imports.

## Recommended first migration slice (not yet implemented)

### Dialogue

- `src/game/dialogue.ts` is currently a small pure module (2 functions, 2 exported types) with no imports from Three.js, DOM, browser APIs, or other project modules.
- `src/game/dialogue.test.ts` contains three focused behavior tests: ordered session creation, one-line advancement/close behavior, and empty input.
- `src/main.ts` imports `beginDialogue`, `advanceDialogue`, `DialogueLine`, and `DialogueSession` directly.
- This makes Dialogue the lowest-risk first candidate for a feature folder, subject to a repository-wide importer check in a local checkout. Suggested destination: `src/game/dialogue/` with a single public entry point; do not introduce Domain/Application/Infrastructure subfolders until real responsibilities emerge.
- Preserve the exact null/clone/index semantics and keep the existing tests alongside the feature. Add an architectural test that rejects Three.js/DOM/browser dependencies from the pure dialogue module; first observe the intended failure, then implement the smallest boundary guard under TDD.
- `state.ts` is a later candidate, not the first slice: its deserializer enforces save compatibility, field validation, and numeric clamping. Moving it should include explicit legacy-save contract tests and an importer audit.

## E2E and debug contracts observed in the current source

- `src/main.ts` exposes `window.__gameDebug` with runtime readiness, game state, character loading/visibility/failure state, animation modes, character placement/bounds, gallery camera state, and renderer diagnostics.
- The current `e2e/smoke.spec.ts` uses the selectors listed below. These are external contracts even though they are not exported TypeScript APIs.
- `src/main.ts` contains no dynamic `import()` expressions in the full-file scan. A repository-wide dynamic-import scan remains outstanding.

## Resource and behavior contracts that constrain the migration

- Character GLB template, cloned instance, Skeleton, AnimationMixer/Action, Geometry, Material, Texture, ImageBitmap, InstancedMesh buffers, and scene-owned procedural resources have distinct ownership/lifetime concerns.
- Scene teardown must invalidate instances before releasing shared resources; late async completions must not attach to a disposed scene.
- Character-specific animation behavior remains in its current specialized runtime until a safe seam is demonstrated.
- Preserve canonical Leon, all seven existing character identities/assets, Idle/Walk/Run/Attack/Damage/Victory clip names where applicable, normalization/grounding, fallback, gallery/debug contracts, and asset URLs.
- Keep same-origin Cloudflare Workers static asset delivery. No Cloudflare R2 migration.
- Preserve save/load behavior and the public `window.__gameDebug` hook. The current Playwright contract includes `#opening-next`, `#hud`, `#dialogue`, `#load`, `#interact`, `#character-gallery-toggle`, `#character-gallery-close`, `#character-gallery-select-*`, `#character-gallery-view-*`, `#zoom-in`, `#zoom-out`, `#zoom-level`, `.actions`, `.zoom-controls`, `.character-gallery-roster`, `.character-gallery-panel`, `[data-dir]`, `[data-gallery-motion]`, and `canvas`. Preserve these selectors or migrate them only with explicit E2E coverage.
- Keep Tailwind/CSS work separate. The minimum supported Safari version still needs confirmation before any Tailwind major-version choice.

## Verification status

- Source and repository metadata were inspected through GitHub MCP.
- No local checkout or Codespaces terminal was available in this session. Therefore `npm run typecheck`, `npm test`, `npm run build`, asset validators, and E2E were **not run here**.
- The exact `main` SHA has a CI run: [run #52190935194](https://github.com/msaus/refrain-rpg/actions/runs/52190935194). Its **Typecheck, unit tests and production build** job succeeded, including `npm run typecheck`, `npm test`, character asset inspection, Khronos glTF validation, and `npm run build`. The **WebKit mobile E2E** job also succeeded. The **Chromium desktop E2E** job was cancelled, so the overall workflow conclusion is `cancelled`; a complete green baseline is not established.
- Issue #124 also records a prior successful CI run for the asset-lifecycle work (run #52102859957), but the exact-main run above is the relevant baseline evidence for this migration.
- Root `AGENTS.md` and `CLAUDE.md` were absent; nested instruction files and the full workflow/selector/resource ownership scan remain to be checked.

## Next safe steps

1. Finish the complete source/test/importer/dynamic-import/debug-selector/asset-ownership inventory.
2. Establish a fresh baseline by running the repository's CI workflow against this exact main-derived branch; do not mark it as a local test run.
3. Confirm the minimum supported iOS/Safari version from product requirements.
4. Add a narrow dependency-boundary test before moving any production module; observe RED and GREEN in an executable environment.
5. Migrate only the lowest-risk pure module group, preserving behavior and running the complete required checks.
