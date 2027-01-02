# Chapter Progression — Game Story Domain Design

Date: 2027-01-02
Issue: #404

## Intent

Move pure chapter-story progression rules and authored story outcomes from the application layer into a dedicated Game Story domain feature. Keep UI-facing interaction prompt selection in the application layer.

## Current responsibilities

`src/app/world/chapter-interaction/chapter-interaction.ts` currently owns:
- `resolveChapterInteraction`: stage-specific story decisions, dialogue, resident fallback, battle-start intents and state patches.
- `resolveChapterBattleVictory`: story consequences after forest and party-trial battles.
- `getChapterObjective`: authored chapter objective text.
- `resolveInteractionPrompt`: nearby target prompt label for the HUD.

The first three are pure game/story rules and authored content. They depend only on plain data and `DialogueLine`. The last is presentation policy for the app's interaction prompt.

## Chosen boundary

Create `src/game/story/chapter-progression.ts` and expose its public API from `src/game/story/index.ts`.

Move into Game Story:
- `resolveChapterInteraction` and its input, nearby-target, resident and decision types.
- `resolveChapterBattleVictory` and its outcome/purpose types.
- `getChapterObjective` and chapter guidance/objective content.

Keep in the app:
- `resolveInteractionPrompt` and `InteractionPromptInput` in `src/app/world/chapter-interaction/interaction-prompt.ts`.
- The application feature index exports only the prompt policy.
- `src/main.ts` adapts the domain decision into runtime actions (dialogue display, battle startup, HUD updates and state application).

The Game Story feature may import `DialogueLine` from `src/game/dialogue`; it must not import from `src/app`, Three.js, DOM or browser APIs.

## Public API

```ts
export function resolveChapterInteraction(
  input: ChapterInteractionInput
): ChapterInteractionDecision;

export function resolveChapterBattleVictory(
  purpose: BattleVictoryPurpose
): ChapterBattleVictoryOutcome;

export function getChapterObjective(chapterStage: number): string | undefined;
```

Keep the existing input/output shapes and exact authored text. Reuse existing exported type names where practical:
- `ChapterInteractionNearby`
- `NearbyResidentDialogue`
- `ChapterInteractionInput`
- `ChapterInteractionStatePatch`
- `BattleVictoryPurpose`
- `ChapterBattleVictoryOutcome`
- `ChapterInteractionDecision`

## Behavior invariants

- Preserve all current stage-specific decisions for stages 0 through 7 and stage-8 fallback behavior.
- Preserve chapter-specific decisions taking precedence over nearby resident fallback.
- Preserve exact dialogue text, speaker names, guidance and objective text.
- Preserve exact chapter-stage, memory, HP and MP patches.
- Preserve battle-start intent kinds and messages/lines.
- Preserve interaction prompt priority: elder, Rize, king, Gran, nearby resident, then generic "調べる".
- Keep prompt label resolution in the application layer.

## Alternatives considered

1. **Dedicated Game Story feature (chosen):** makes authored story rules part of the game domain and keeps UI presentation policy in the app.
2. **Move the entire current file into Game Story:** rejected because `resolveInteractionPrompt` is a HUD-facing presentation policy.
3. **Leave the file in app:** rejected because pure story progression rules remain incorrectly owned by the application layer.
4. **Introduce a general quest/event framework:** rejected as unnecessary abstraction for the existing chapter rules.

## Non-goals

- No changes to battle orchestration, UI/DOM behavior, save state, state shape or world geometry.
- No changes to resident proximity selection.
- No generic quest framework, event bus or new runtime abstraction.

## Validation

Use TDD: write tests importing chapter progression functions from `src/game/story` before adding the public API; confirm RED is specifically the missing Game Story export. Move the existing story tests and keep prompt tests under the app feature. Run focused tests, full unit tests, typecheck, production build, architecture checks and exact-head CI.
