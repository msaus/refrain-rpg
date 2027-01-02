# Chapter Battle Victory Outcome Implementation Plan

> **For agentic workers:** use the Superpowers TDD cycle and preserve the feature boundary described in the design.

**Goal:** Move authored battle-victory chapter outcomes into Chapter Interaction while keeping battle lifecycle and presentation in main.ts.

**Architecture:** A pure resolver accepts the battle purpose and returns a discriminated outcome with a state patch plus a message or dialogue lines. The composition root applies the patch and renders the returned content.

**Spec:** docs/superpowers/specs/2027-01-02-chapter-battle-victory-outcome-design.md

## Task 1 — Public contract RED

**Files:**
- Add: src/app/world/chapter-interaction/battle-victory.test.ts

- [ ] Import the new resolver and outcome types from the public Chapter Interaction entry.
- [ ] Test forest outcome patch and exact authored victory message.
- [ ] Test party-trial outcome patch, exact speakers, exact Japanese dialogue and ordering.
- [ ] Test repeated calls return independent mutable objects/arrays if the implementation returns mutable values.
- [ ] Verify RED is limited to the missing public export before implementation.

## Task 2 — GREEN resolver

**Files:**
- Modify: src/app/world/chapter-interaction/chapter-interaction.ts
- Modify: src/app/world/chapter-interaction/index.ts

- [ ] Add BattleVictoryPurpose and ChapterBattleVictoryOutcome types.
- [ ] Implement resolveChapterBattleVictory as a pure purpose-to-story-outcome mapping.
- [ ] Export the resolver and types from the public entry.
- [ ] Preserve every authored state value, Japanese string, speaker and line order.
- [ ] Run focused resolver tests.

## Task 3 — Wire the composition root

**Files:**
- Modify: src/main.ts

- [ ] Keep finishBattle's victory precondition, encounter end, death animation, enemy visibility, action-panel visibility and status-panel cleanup unchanged.
- [ ] Replace only the inline chapter story branch with resolver output.
- [ ] Apply the returned state patch and call showMessage or showDialogue according to outcome kind.
- [ ] Keep updateHud and return behavior unchanged.

## Task 4 — Verification and review

- [ ] Run focused tests and full unit suite.
- [ ] Run typecheck and production build.
- [ ] Run all E2E shards, Visual Review and same-HEAD Workers Preview.
- [ ] Perform Superpowers code review and resolve valid review threads.
- [ ] Merge only after exact-head CI/Preview success, zero unresolved threads and mergeable state.
