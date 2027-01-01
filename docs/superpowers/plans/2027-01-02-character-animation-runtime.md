# Character Animation Runtime Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Separate Character animation policy/playback from GLTF/KTX2 asset ownership without changing the public Character API or runtime behavior.

**Architecture:** `animation-runtime.ts` will contain only motion classification, clip compatibility, in-place preparation, and `CharacterAnimationController`. `external-runtime.ts` keeps asset loading, resource ownership, SceneLifecycle integration, staged model cleanup, `AnimationMixerOwner`, and `CharacterBuildScope`; `index.ts` preserves the same public export surface.

**Tech Stack:** TypeScript, Three.js AnimationMixer/AnimationClip, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-character-animation-runtime-design.md`

## Global Constraints

- Preserve CharacterMotion values and current animation-name matching expressions/precedence.
- Preserve locomotion cutoffs `<0.15` and `>=6.5`, run fallback, `0.22` second fade, one-shot and preview-lock semantics.
- Preserve in-place hips transforms, rig node-name filtering, controller error/disposal behavior, and the existing `disposeCharacter` cleanup order.
- Keep external GLTF/KTX2 loaders, cached template lifetime, ImageBitmap/resource disposal, SceneLifecycle, `AnimationMixerOwner`, and `CharacterBuildScope` in `external-runtime.ts`.
- Keep `main.ts` and all other consumers on the Character public entry; no new dependency, top-level feature, or generic animation layer.

## Review Focus

- Constructor failure while creating an AnimationAction — stop and uncache the partially-created mixer, but preserve the original constructor error.
- Cleanup failure while stopping actions — uncache and clear remaining state before surfacing the first error.
- Empty/missing locomotion clips and unavailable run clips — maintain idle/walk fallback behavior.
- Preview playback while the actor moves — preview remains selected until explicitly restored.
- Rig mismatch and malformed track names — drop only incompatible tracks and do not mutate the original clip.

---

### Task 1: Move animation tests to their responsibility file (RED)

**Files:**
- Create: `src/game/character/animation-runtime.test.ts`
- Modify: `src/game/character/external-runtime.test.ts`

**Interfaces:**
- Test imports: `CharacterMotion`, `classifyCharacterMotion`, `selectLocomotionMotion`, `filterAnimationClipForRig`, and `CharacterAnimationController` from `./animation-runtime`.
- Asset/runtime tests continue importing GLTF/resource/SceneLifecycle APIs from `./external-runtime`.

- [ ] Step 1: Move the existing Character animation clip mapping tests, locomotion selection tests, controller construction cleanup test, controller disposal error test, preview-lock tests, and rig compatibility tests into `animation-runtime.test.ts` without changing their assertions.
- [ ] Step 2: Remove those test groups and moved-symbol imports from `external-runtime.test.ts`; retain `AnimationMixerOwner`, staged cleanup, GLTF, resource, and scene lifecycle tests.
- [ ] Step 3: Run exact-head GitHub Actions while `animation-runtime.ts` does not yet exist.
  - Expected: TypeScript reports `TS2307` for the new `./animation-runtime` imports only. Do not accept unrelated failures as the RED checkpoint.

### Task 2: Extract the Character animation implementation (GREEN)

**Files:**
- Create: `src/game/character/animation-runtime.ts`
- Modify: `src/game/character/external-runtime.ts`
- Modify: `src/game/character/index.ts`

**Interfaces:**
- `export type CharacterMotion = 'idle' | 'walk' | 'run' | 'attack' | 'hurt' | 'victory'`.
- `export function filterAnimationClipForRig(clip: THREE.AnimationClip, root: THREE.Object3D): THREE.AnimationClip`.
- `export function classifyCharacterMotion(name: string): CharacterMotion | null`.
- `export function selectLocomotionMotion(speed: number, hasWalk: boolean, hasRun: boolean): 'idle' | 'walk' | 'run'`.
- `export class CharacterAnimationController` with existing constructor, `hasMotion`, `getActiveMotion`, `play`, `update`, and `dispose` signatures.

- [ ] Step 1: Add the new module by moving the existing implementations unchanged; add a module-private cleanup helper with the same attempt-all / rethrow-first-error behavior used by the current controller.
- [ ] Step 2: Update `external-runtime.ts` to import `CharacterAnimationController` and the `CharacterMotion` type; remove the moved definitions and do not alter asset loading or resource ownership.
- [ ] Step 3: Move the public barrel re-exports for the five moved symbols from `external-runtime.ts` to `animation-runtime.ts`. Keep all public names and the `main.ts` import unchanged.
- [ ] Step 4: Run the Character animation test file and the full TypeScript/unit/production-build CI; verify all moved tests pass unchanged.

### Task 3: Whole-branch verification and review

**Files:**
- Verify: `src/game/character/animation-runtime.ts`
- Verify: `src/game/character/external-runtime.ts`
- Verify: `src/game/character/index.ts`
- Verify: `src/game/character/animation-runtime.test.ts` and `external-runtime.test.ts`

- [ ] Step 1: Compare the moved logic and test assertions against the base implementation; check all listed behavior constraints.
- [ ] Step 2: Run exact-head typecheck, unit, production build, pinned Playwright runtime, and applicable Chromium/WebKit/visual-review jobs.
- [ ] Step 3: Verify Cloudflare Preview for the exact tested HEAD.
- [ ] Step 4: Self-review Critical / Important / Minor; validate each finding against code and test behavior; resolve only fixed threads.
- [ ] Step 5: Merge only when exact-head CI succeeds, Preview is deployed, all valid review threads are resolved, and the PR is mergeable; then verify post-merge main CI and production deploy.