# Chapter Proximity — Game Story Domain Design

Date: 2027-01-02
Issue: #409

## Intent

Move chapter-stage proximity policy and its numeric thresholds out of the application composition root and into the Game Story domain. Keep Three.js position access and all runtime effects in `src/main.ts`; preserve every current interaction and prompt behavior.

## Current responsibilities

`src/main.ts` currently performs two related calculations:

- `interact()` compares the player position with the seven chapter targets, gates each target by `chapterStage`, and builds `ChapterInteractionNearby`.
- `updateInteractLabel()` repeats four of the same thresholds before passing booleans to the app-owned `resolveInteractionPrompt`.

The thresholds are 3.8 for Elder / Forest / Ruins, 4.2 for Rize, 4.5 for King / Gran, and 5 for Portal. The chapter gates are stages 0 through 5 for their respective targets and stages 6 or 7 for Portal.

There is one intentional distinction: the Elder HUD prompt is distance-only and remains visible at any stage, while the Elder chapter event is active only at stage 0. The extraction must preserve this.

## Chosen boundary

Create `src/game/story/chapter-proximity.ts` and export its public API through `src/game/story/index.ts`.

Public API:

```ts
export const CHAPTER_PROXIMITY_THRESHOLDS: Readonly<{
  elder: 3.8;
  forest: 3.8;
  ruins: 3.8;
  rize: 4.2;
  king: 4.5;
  gran: 4.5;
  portal: 5;
}>;

export type ChapterProximityTarget = keyof typeof CHAPTER_PROXIMITY_THRESHOLDS;
export type ChapterProximityDistances = Readonly<Record<ChapterProximityTarget, number>>;

export function isWithinChapterProximity(
  target: ChapterProximityTarget,
  distance: number
): boolean;

export function resolveChapterProximity(input: {
  chapterStage: number;
  distances: ChapterProximityDistances;
}): ChapterInteractionNearby;
```

`resolveChapterProximity` owns the story event's stage gating and returns the existing `ChapterInteractionNearby` shape. `isWithinChapterProximity` centralizes the strict less-than threshold comparison and lets the HUD continue to show the Elder label regardless of stage. The prompt label's priority and copy remain in the app feature.

`src/main.ts` remains responsible for measuring distances with Three.js and adapting those numeric values into the pure Game Story API. It continues to own resident search, dialogue display, battle startup, HUD updates, and other side effects.

## Alternatives considered

1. **Pure Game Story proximity policy (chosen):** move the distance thresholds and chapter-stage gating into a pure function; keep coordinate reads and effects in the app. This gives story interaction rules one owner without bringing runtime dependencies into the domain.
2. **Move only numeric constants:** rejected because stage-specific target gating would remain in `main.ts`, leaving the actual chapter rule split across layers.
3. **Move Three.js position checks into Game Story:** rejected because it would couple the domain to Three.js and world objects.

## Behavior invariants

- Keep the strict `distance < threshold` rule; equality is outside the interaction radius.
- Preserve thresholds: Elder 3.8, Forest 3.8, Ruins 3.8, Rize 4.2, King 4.5, Gran 4.5, Portal 5.
- Preserve target gates: Elder stage 0; Forest stage 1; Ruins stage 2; Rize stage 3; King stage 4; Gran stage 5; Portal stages 6 and 7.
- All chapter targets are false at other stages, even when their distance is zero.
- Preserve the HUD distinction: Elder prompt uses its raw distance threshold at every stage; Rize / King / Gran prompts remain stage-gated.
- Keep all Three.js, DOM, browser and application dependencies out of Game Story.
- Do not change resident proximity selection or prompt priority/text.

## Non-goals

- No change to world geometry, character/prop positions, chapter progression outcomes, save data or stage numbering.
- No resident lookup abstraction, general quest framework, event bus or generic proximity engine.
- No move of UI prompt labels into the Game Story domain.

## Validation

Use TDD: first add tests importing the not-yet-exported Game Story API and verify RED. Then implement threshold and stage-gating functions, wire `main.ts`, and verify focused tests, architecture boundaries, full unit tests, typecheck, production build, exact-head CI and Cloudflare Preview.
