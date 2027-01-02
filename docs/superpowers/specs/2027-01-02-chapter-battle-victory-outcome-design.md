# Chapter Battle Victory Outcome Design

Date: 2027-01-02
Issue: #379

## Intent

Move the authored chapter-story consequences of battle victory out of the application composition root and into the existing Chapter Interaction feature. This makes chapter progression and story outcomes have one feature owner while keeping battle lifecycle and rendering orchestration at the application boundary.

## Current behavior

`finishBattle()` in `src/main.ts` first checks that the enemy HP is depleted, ends the encounter, handles the forest-beast death animation/visibility, restores the battle action panel, and clears the battle status panel.

It then owns two authored story outcomes:

- Forest encounter: set `chapterStage` to 2 and `memory` to 1; show the forest victory message.
- Party trial: set `chapterStage` to 7 and `memory` to 4; show three dialogue lines in order (Gran, Seria, Leon).

The Chapter Interaction feature already owns the other authored chapter-stage transitions, guidance, dialogue, and battle-start decisions. The victory consequences are the remaining chapter-story rules split into `main.ts`.

## Approaches

1. **Add a focused pure victory-outcome resolver to Chapter Interaction — selected.** It accepts the battle purpose and returns a discriminated outcome containing a state patch and either a message or dialogue lines. This aligns with existing Chapter Interaction decisions and tests the story result without importing the battle runtime or UI.
2. **Put victory outcomes in the Battle feature.** Rejected because the state transitions and authored story dialogue are chapter progression, not combat mechanics; this would make Battle own narrative policy.
3. **Move all of `finishBattle()` into Chapter Interaction.** Rejected because enemy death animation, encounter lifecycle, Three.js visibility, battle panel state, and message presentation are runtime orchestration.

## Proposed API

Add a pure resolver in `src/app/world/chapter-interaction/chapter-interaction.ts`:

```ts
export type BattleVictoryPurpose = 'forest' | 'party-trial';

export type ChapterBattleVictoryOutcome =
  | {
      kind: 'message';
      statePatch: ChapterInteractionStatePatch;
      message: string;
    }
  | {
      kind: 'dialogue';
      statePatch: ChapterInteractionStatePatch;
      lines: DialogueLine[];
    };

export function resolveChapterBattleVictory(
  purpose: BattleVictoryPurpose
): ChapterBattleVictoryOutcome;
```

Re-export the function and types from the public Chapter Interaction entry.

## Preserved behavior

- Forest outcome: `{ chapterStage: 2, memory: 1 }` and exact message `時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。`
- Party-trial outcome: `{ chapterStage: 7, memory: 4 }` and exact ordered lines:
  1. Gran: `今の連携、見事だった。これなら時環の向こうでも戦える。`
  2. Seria: `三人の力が重なった時、時環が応えてくれたみたい。`
  3. Leon: `ああ。ここからが本当の旅の始まりだ。行こう！`

The resolver returns fresh state-patch and dialogue data per call. It has no side effects and does not import battle runtime, Three.js, DOM, or UI modules.

## Composition-root responsibilities

Keep `finishBattle()` in `src/main.ts`. It remains responsible for:
- Checking the defeated-enemy precondition and ending the encounter.
- Playing the forest-beast death animation and hiding the enemy.
- Restoring the battle action-panel visibility and clearing the battle status panel.
- Applying the returned state patch to `state`.
- Calling `showMessage` or `showDialogue` based on the outcome.
- Calling `updateHud()` and returning the existing boolean result.

## Non-goals and constraints

- No changes to battle damage, turns, victory detection, encounter purpose, or battle state transitions.
- No changes to authored Japanese wording, speakers, order, chapter-stage or memory values.
- No new event bus, generic outcome framework, dependency, or UI abstraction.
- Do not move battle lifecycle or presentation into Chapter Interaction.

## Verification

- Add public-entry behavior tests first; verify RED for the missing export.
- Test both purpose variants, exact state patches, exact Japanese message/dialogue and line ordering.
- Test returned values are independent across calls if the resolver returns mutable arrays/objects.
- Wire only the chapter-outcome branch in `finishBattle()`.
- Require focused tests, full unit suite, typecheck, production build, exact-HEAD E2E, Visual Review, same-HEAD Cloudflare Preview, and zero unresolved review threads before merge.
