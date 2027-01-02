# Chapter Battle Victory Outcome Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move authored chapter-story consequences of battle victory into the Chapter Interaction feature without moving battle lifecycle or presentation out of `main.ts`.

**Architecture:** Add a pure `resolveChapterBattleVictory(purpose)` resolver to Chapter Interaction. It returns the exact state patch and either the forest victory message or party-trial dialogue. The composition root keeps encounter teardown, enemy animation/visibility, panel state, message/dialogue rendering and HUD refresh.

**Tech Stack:** TypeScript, Vitest, Three.js application composition root.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-battle-victory-outcome-design.md`

## Global Constraints

- Purpose is exactly `'forest' | 'party-trial'`; do not import the application BattleEncounter type into Chapter Interaction.
- Preserve forest patch `{ chapterStage: 2, memory: 1 }` and exact message.
- Preserve party-trial patch `{ chapterStage: 7, memory: 4 }` and all three dialogue lines, speakers and ordering byte-for-byte.
- Keep `finishBattle()` and all battle lifecycle / Three.js / UI work in `src/main.ts`.
- No changes to combat mechanics, enemy HP, victory detection, battle encounter state or new dependencies.
- Resolver is pure and returns fresh result data; it must not import runtime, UI, DOM, Three.js or battle modules.

## Review Focus

- Forest and party-trial outcomes remain distinct; no purpose is accidentally treated as the other.
- `endBattleEncounter` still runs before the forest death animation/visibility handling.
- Forest death animation still plays only when the model is loaded; the existing timeout still hides the enemy only after the encounter is inactive.
- Battle action visibility and status-panel clearing still happen for both victory purposes.
- State patch is applied before `updateHud()`; message/dialogue presentation is unchanged.
- The function's purpose union matches the current BattleEncounterPurpose values without creating an app-layer dependency.

---

### Task 1: RED — pin the victory story outcomes through the public entry

**Files:**
- Create: `src/app/world/chapter-interaction/chapter-battle-victory.test.ts`
- Verify: `src/app/world/chapter-interaction/index.ts`

**Interfaces:**
- Expected public API: `resolveChapterBattleVictory(purpose: BattleVictoryPurpose): ChapterBattleVictoryOutcome`.
- Expected purpose union: `'forest' | 'party-trial'`.

- [x] Add `it('returns the forest victory story outcome')` importing from `./index` and asserting the exact value:
  ```ts
  expect(resolveChapterBattleVictory('forest')).toEqual({
    kind: 'message',
    statePatch: { chapterStage: 2, memory: 1 },
    message: '時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。'
  });
  ```
- [x] Add `it('returns the party-trial victory dialogue in authored order')` asserting:
  ```ts
  expect(resolveChapterBattleVictory('party-trial')).toEqual({
    kind: 'dialogue',
    statePatch: { chapterStage: 7, memory: 4 },
    lines: [
      { speaker: 'グラン', text: '今の連携、見事だった。これなら時環の向こうでも戦える。' },
      { speaker: 'セリア', text: '三人の力が重なった時、時環が応えてくれたみたい。' },
      { speaker: 'レオン', text: 'ああ。ここからが本当の旅の始まりだ。行こう！' }
    ]
  });
  ```
- [x] Add a repeated-call test asserting each result and its `statePatch` are distinct objects, and the party-trial `lines` array is also distinct.
- [ ] Run `npm test -- src/app/world/chapter-interaction/chapter-battle-victory.test.ts`.
- [x] Confirm RED is only the expected missing public export / resolver. Inspect and correct any unrelated failure before proceeding.

### Task 2: GREEN — implement the pure Chapter Interaction resolver

**Files:**
- Modify: `src/app/world/chapter-interaction/chapter-interaction.ts`
- Modify: `src/app/world/chapter-interaction/index.ts`
- Test: `src/app/world/chapter-interaction/chapter-battle-victory.test.ts`

**Interfaces:**
- Produces: `export type BattleVictoryPurpose = 'forest' | 'party-trial'`.
- Produces: `export type ChapterBattleVictoryOutcome = { kind: 'message'; statePatch: ChapterInteractionStatePatch; message: string } | { kind: 'dialogue'; statePatch: ChapterInteractionStatePatch; lines: DialogueLine[] }`.
- Produces: `export function resolveChapterBattleVictory(purpose: BattleVictoryPurpose): ChapterBattleVictoryOutcome`.

- [x] Add the exact discriminated types and resolver to the Chapter Interaction implementation.
- [x] Re-export the resolver and both types from the public directory entry.
- [x] Return a fresh statePatch and, for party-trial, a fresh ordered dialogue array per call.
- [ ] Run the focused test and confirm GREEN.

### Task 3: Integrate the resolver in finishBattle

**Files:**
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `resolveChapterBattleVictory(battleEncounter.purpose)` from `./app/world/chapter-interaction`.
- Retains: existing battle teardown, forest death animation/visibility, action-panel visibility, status-panel clearing, `showMessage`, `showDialogue` and `updateHud`.

- [x] Import `resolveChapterBattleVictory` from the existing Chapter Interaction public entry.
- [x] Replace only the inline purpose-specific state/story branch with resolver call, state-patch application, and a `kind` switch to `showMessage` / `showDialogue`.
- [x] Keep the existing precondition, `endBattleEncounter`, forest death handling, panel restoration, status-panel clearing, `updateHud()` and return value unchanged.
- [x] Verify the diff contains no other `main.ts` changes.
- [ ] Run focused Chapter Interaction tests, full unit tests, typecheck and production build through exact-head CI.

### Task 4: Review and integration gates

- [ ] Self-review Critical / Important / Minor against the Review Focus above.
- [ ] Verify exact-head E2E, Visual Review and same-head Cloudflare Preview.
- [ ] Confirm zero unresolved review threads and mergeable clean before merge.
- [ ] Update Issue #379 with implementation, ownership and verification evidence.
