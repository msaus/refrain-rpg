# Character Animation Runtime Design

Date: 2027-01-02
Issue: #334
Parent: #125

## Intent

Separate Character animation policy/playback from the external GLTF/KTX2 asset lifecycle. The Character feature already owns both concerns, but `external-runtime.ts` currently interleaves them. A focused internal module makes animation rules independently testable and easier to evolve without moving shared asset ownership.

## Current state

- `src/game/character/external-runtime.ts` owns the GLTF/KTX2 loaders, shared template/image lifetime, resource cloning/disposal, SceneLifecycle hooks, CharacterComponent integration, staged asset construction, and the CharacterAnimationController.
- Animation policy includes `CharacterMotion`, `filterAnimationClipForRig`, `classifyCharacterMotion`, `selectLocomotionMotion`, the private in-place clip transform, and `CharacterAnimationController`.
- `loadCharacterIntoGroup` constructs the animation controller and `disposeCharacter` disposes it as part of the existing ordered cleanup.
- `src/game/character/index.ts` is the public Character API used by `main.ts`; public consumers do not import the external-runtime implementation path.
- Animation-specific tests are interleaved with GLTF loading/resource ownership tests in `external-runtime.test.ts`.

## Selected design

Create `src/game/character/animation-runtime.ts` to own:
- the `CharacterMotion` type;
- rig-compatible animation clip filtering;
- animation-name classification and locomotion speed selection;
- in-place hip track preparation;
- `CharacterAnimationController`, including preview locking, one-shot transitions, movement-derived locomotion, and controller cleanup.

Keep `external-runtime.ts` responsible for external asset loading, loader configuration, cached GLTF templates, cloned mesh resources, ImageBitmap lifetime, character visual lifecycle, late asset completion, and staged model/build ownership. Keep `AnimationMixerOwner` and `CharacterBuildScope` there because they coordinate temporary mixer/model ownership during asset construction and scene teardown rather than motion policy.

Re-export the same public names from the Character `index.ts`. `main.ts` and all other consumers keep importing through `./game/character`; no public import or gameplay contract changes.

## Approaches considered

1. Split only the Character animation policy/controller into `animation-runtime.ts` — selected because it separates motion naming, clip compatibility, and playback from GLTF/resource ownership while leaving the public Character boundary intact.
2. Move all of `external-runtime.ts` into multiple loader/resource/animation modules — rejected for this slice because the asset loader, shared texture cleanup, async lifecycle, and build-scope ownership are interdependent. That broader split needs a separate dependency map and would raise risk without being necessary to establish the animation seam.
3. Create a generic shared animation framework — rejected because only Character currently needs these rules and the existing Three.js `AnimationMixer` is sufficient.

## Behavior constraints

- Preserve `CharacterMotion`: `idle | walk | run | attack | hurt | victory`.
- Preserve animation-name regexes and precedence exactly.
- Preserve locomotion thresholds: `<0.15` selects idle; `>=6.5` selects run only when a run clip exists; otherwise use walk when available, else idle.
- Preserve the default `0.22` second fade, run-to-walk fallback, one-shot attack/hurt/victory looping/clamping, preview lock, and idle transition after a one-shot finishes.
- Preserve in-place hips track values and exact rig node-name filtering.
- Preserve controller construction failure and disposal semantics: attempt every cleanup action once and surface the first cleanup error after the remaining actions are attempted.
- Preserve `disposeCharacter` ordering and CharacterComponent/SceneLifecycle ownership.
- Preserve all GLTF/KTX2/cache/image-source, cloning, fallback, late-completion, normalization, and grounding behavior.

## File-level design

- `src/game/character/animation-runtime.ts`: animation-specific types, helpers, and controller.
- `src/game/character/animation-runtime.test.ts`: tests for classification, locomotion thresholds, controller construction/disposal, preview lock, and rig compatibility.
- `src/game/character/external-runtime.ts`: imports the controller/type; asset runtime otherwise unchanged.
- `src/game/character/external-runtime.test.ts`: retains asset/resource/lifecycle tests and `AnimationMixerOwner` tests; animation policy tests move out.
- `src/game/character/index.ts`: re-exports moved names from `animation-runtime.ts` with no public API name changes.

## Non-goals

- No new top-level feature boundary or generic animation layer.
- No change to animation assets, clip names, GLB/VRM files, canonical Leon, character visual designs, party formation, movement simulation, battle logic, UI, or character gallery.
- No new dependency.
- No local test execution or physical iPhone Safari verification is claimed when verification uses GitHub Actions.

## Verification

1. Move animation-specific tests to `animation-runtime.test.ts` and import `./animation-runtime` while production source is still unchanged. Exact-head CI must show the expected missing-module `TS2307`.
2. Move the existing implementations unchanged into `animation-runtime.ts`; update only internal imports and the Character public barrel.
3. Run exact-head typecheck, unit tests, production build, pinned Playwright runtime, Chromium/WebKit E2E and visual-review jobs as required by path filters.
4. Self-review Critical / Important / Minor, verify any review findings against source and tests, and resolve fixed threads.
5. Verify exact-head Cloudflare Preview and merge only when CI, Preview, review, and mergeability gates are clear.