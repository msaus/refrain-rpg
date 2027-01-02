# Chapter Interaction Resolver Design

Date: 2027-01-02
Issue: #354

## Intent

Move the deterministic chapter-progression interaction choice out of `src/main.ts::interact()` into a pure application feature. The resolver chooses the next story action from the chapter stage, nearby-target booleans and optional resident dialogue. It does not execute the result.

## Current state

The current `interact()` chain combines:
- chapter-stage and nearby-target priority;
- chapter/memory/HP/MP state updates;
- authored dialogue and guidance text;
- forest and portal battle setup;
- scene enemy placement/visibility, model loading, animation, battle buttons and HUD updates.

Only the first three are decision policy/content. The latter battle/scene/UI operations must remain in the application composition root.

## Selected API

Create `src/app/world/chapter-interaction/`:

```ts
resolveChapterInteraction({
  chapterStage,
  nearby: { elder, forest, ruins, rize, king, gran, portal },
  resident
})
```

The resolver returns a discriminated decision:
- `dialogue`: authored `DialogueLine[]` and optional `statePatch`;
- `start-forest-battle` with the exact battle-arrival message;
- `start-party-trial-battle` with the exact trial-intro dialogue lines;
- `message`: authored completion/guidance message and optional `statePatch`.

The resolver is deterministic and side-effect free. It uses only plain input data and the existing `DialogueLine` type. The public `index.ts` is the only application feature entry.

## Behavior constraints

- Preserve the current ordered chapter-stage checks and proximity booleans supplied by main.
- Preserve the current thresholds in main: elder/forest/ruins 3.8, Rize 4.2, king/Gran 4.5 and portal 5.
- Preserve every Japanese line, speaker and guidance string exactly.
- Preserve state updates: stage 0 -> chapter 1; stage 2 -> chapter 3/memory 2; stage 3 -> chapter 4/memory 3; stage 4 -> chapter 5/memory 4; stage 5 -> chapter 6/HP 100/MP 30; stage 7 -> chapter 8.
- Stages 1 and 6 return distinct battle commands; the resolver does not start battles.
- Story proximity decisions retain priority over nearby residents; resident dialogue retains priority over generic guidance.
- Dialogue-active and battle-active early returns remain in `main.ts`.
- The resolver must not import Three.js, DOM, GLTF loaders, scene/lifecycle services, HUD, storage or global browser state.

## Ownership

The application composition root continues to:
- calculate proximity from live Three.js objects;
- find the nearest resident and pass its dialogue to the resolver;
- apply any state patch;
- call `showDialogue` / `showMessage`;
- start encounters, load models, position and show the enemy, configure battle actions and update the HUD.

No scene object, Promise, callback or UI panel is passed into the resolver.

## Alternatives considered

1. Pure chapter-interaction resolver plus a composition-root switch — selected; decision policy can be tested without moving runtime ownership.
2. Move the whole `interact()` callback into a controller referencing scene objects and panels — rejected; that would couple story policy to UI, 3D scene and async asset loading.
3. Create a generic narrative/content framework — rejected; existing DialogueSession is sufficient for playback, while this slice needs one explicit chapter decision boundary.

## Verification

1. RED: tests import the missing `./index`; exact-head CI should report only TS2307.
2. GREEN: add the pure resolver and focused transition/fallback tests.
3. Integrate the resolver in `interact()`, retaining early returns and all side effects.
4. Add architecture coverage for the nested application feature entry.
5. Verify typecheck, unit tests, production build, all E2E/Visual Review jobs and same-HEAD Cloudflare Preview.
