# Chapter World Availability — Game Story Domain Design

Date: 2027-01-02
Issue: #411

## Intent

Move the chapter-stage rules that unlock named story locations and characters into the Game Story domain. Keep scene object mutation and rendering in `src/main.ts`; preserve every existing stage condition exactly.

## Current responsibilities

`src/main.ts:updateHud()` currently embeds these rules:

- Forest investigation marker: visible only at chapter stage 1.
- Ruins investigation marker: visible only at chapter stage 2.
- Rize: visible from stage 3 onward.
- King, king court, royal town and smithy anvil: visible from stage 4 onward.
- Gran: visible from stage 5 onward.

The rules represent chapter-driven world availability, while assigning each Three.js object's `.visible` property is runtime composition/presentation.

## Chosen boundary

Create `src/game/story/chapter-world-availability.ts` and export it through `src/game/story/index.ts`.

Public contract:

```ts
export interface ChapterWorldAvailability {
  forestInvestigationUnlocked: boolean;
  ruinInvestigationUnlocked: boolean;
  rizeAvailable: boolean;
  royalAreaAvailable: boolean;
  granAvailable: boolean;
}

export function resolveChapterWorldAvailability(
  chapterStage: number
): ChapterWorldAvailability;
```

The resolver returns plain data only. It has no Three.js, DOM, browser or app dependencies.

`src/main.ts:updateHud()` applies the result:
- Forest and ruins flags to their story marker groups.
- Rize and Gran flags to their character models.
- Royal area flag to King, King Court, Royal Town and Smithy Anvil.

## Alternatives considered

1. **Chapter world availability in Game Story (chosen):** chapter stage controls which story locations and characters are available. This is authored scenario policy; scene mutation remains in main.
2. **Leave conditions in updateHud:** rejected because chapter progression rules remain embedded in the composition root.
3. **Generic feature-flag or world-entity registry:** rejected as unnecessary abstraction for five existing chapter flags.

## Behavior invariants

- Forest investigation is unlocked only at stage 1.
- Ruin investigation is unlocked only at stage 2.
- Rize is available at stages 3 and later.
- Royal area is available at stages 4 and later.
- Gran is available at stages 5 and later.
- Earlier/negative stages do not unlock future content.
- The forest and ruins marker flags are stage-specific visibility gates, not permanent unlocks: each marker is visible only on its exact authored stage and hidden in later stages, matching the pre-extraction `updateHud()` comparisons.
- Rize, the royal area and Gran are threshold-based availability gates and remain visible at their threshold and all later stages.
- Unknown stages above the first chapter retain the original mixed comparison semantics: stage-specific markers are hidden, while threshold-based characters and the royal area remain visible.
- No change to chapter objective text, dialogue, battle outcomes, proximity thresholds, world positions or saved state.

## Non-goals

- No new quest framework, generic progression abstraction, event bus or feature registry.
- No Three.js object ownership or rendering code in Game Story.
- No changes to resident lookup, collision or movement.

## Validation

Use TDD: write tests against the not-yet-exported Game Story API and observe the expected RED. Then implement the pure resolver, wire the existing `updateHud()` assignments, and run focused tests, the full unit suite, typecheck, production build, architecture boundaries, exact-head CI and Cloudflare Preview.
