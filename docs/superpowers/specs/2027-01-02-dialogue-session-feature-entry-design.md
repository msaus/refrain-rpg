# Dialogue Session Feature Entry Design

Date: 2027-01-02
Issue: #331
Parent: #125
Related lifecycle extraction: Issue #242

## Intent

Place the existing application-level DialogueSessionController and its focused tests behind one narrow narrative feature directory. The controller is already extracted from main.ts; this follow-up makes its application responsibility explicit through a directory index without changing behavior.

## Current state

- src/app/narrative/dialogue-session.ts owns the active application session and delegates domain rules to src/game/dialogue.
- src/app/narrative/dialogue-session.test.ts covers copied lines, empty dialogues, final-line progression, and clear-after-load.
- src/main.ts imports from ./app/narrative/dialogue-session and calls current, isActive, start, advance, and clear.
- Rendering remains owned by src/ui/narrative; game dialogue progression primitives remain owned by src/game/dialogue.

## Selected design

- Move the controller to src/app/narrative/dialogue-session/dialogue-session.ts.
- Move the focused test to src/app/narrative/dialogue-session/dialogue-session.test.ts.
- Add index.ts exporting only DialogueSessionController.
- Keep main.ts import specifier unchanged; after moving the root file, the specifier resolves to the directory index.ts.
- Update the moved implementation's relative game/dialogue import to account for one extra folder level and the test import to ./index.
- PR #320 (Persistence) and PR #330 (nested World Trees/Props) have merged. Add this directory to featureEntrypoints and assert the public entry resolution in the shared architecture test in this PR.

## Ownership and behavior constraints

Preserve the existing controller API and semantics: current, isActive, start, advance, clear; beginDialogue/advanceDialogue delegation; empty dialogue behavior; copied line data; final-line transition to null; and clearing during load. Do not move domain rules from src/game/dialogue or rendering from src/ui/narrative. No new service, repository, event abstraction, dependency, or runtime behavior.

## Approaches considered

1. Move source and tests together beneath a feature-named directory and add one minimal index export — selected because the controller is already a cohesive application feature and main.ts can keep its current import path.
2. Keep the module flat — rejected because it leaves the feature without a stable public entry and makes consumers depend on an implementation filename.
3. Move dialogue rules or DOM rendering into this folder — rejected because those responsibilities already have clear owners in game/dialogue and ui/narrative.

## Sequencing

Use a test-only RED checkpoint first. Keep production source unchanged while the focused test imports ./index and verify TS2307. Then move the source/test and add the minimal public index. Defer the shared architecture test registration until PR #320 and #330 integrate; do not concurrently edit src/architecture/dependency-boundaries.test.ts.

## Verification

Run exact-head GitHub Actions for expected RED and GREEN checkpoints. On GREEN, verify focused controller tests, full TypeScript/unit/build jobs, applicable E2E/visual checks, and Cloudflare Preview. Self-review Critical/Important/Minor and resolve valid review threads. No local execution or physical iPhone Safari verification is claimed.

## Main synchronization update (2027-01-02)
- Synced current main at `ad355f0a1cac9ebebc42a28d69638cf4a6ac6854`, which includes the Persistence entry and nested World Trees/Props architecture guards.
- The Dialogue Session feature entry now has no shared-test blocker; add the architecture regression guard in this PR after test-first verification.


## Architecture TDD GREEN record (2027-01-02)
- Exact RED run #53185085964 on HEAD `040e80a0147d7da9c4951e5a387338acdf7e3a4e` failed only at the missing `app/narrative/dialogue-session` feature registration. The public import resolved to `index.ts`; 445 tests passed and one architecture assertion failed.
- GREEN registers `src/app/narrative/dialogue-session/index.ts` in `featureEntrypoints`; the test remains unchanged. No controller/game/UI behavior changed.
