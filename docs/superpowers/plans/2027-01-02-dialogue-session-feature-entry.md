# Dialogue Session Feature Entry — Implementation Plan

> Follow Superpowers test-driven-development, executing-plans, requesting-code-review, and verification-before-completion.

Goal: expose the existing DialogueSessionController through a narrow app/narrative feature entry point with no behavior changes.

Design: docs/superpowers/specs/2027-01-02-dialogue-session-feature-entry-design.md

## Task 1 — TDD RED

File: src/app/narrative/dialogue-session.test.ts

1. Change only the production import to ./index.
2. Keep src/app/narrative/dialogue-session.ts unchanged.
3. Run exact-head GitHub Actions and confirm the expected TS2307 for the missing app/narrative/dialogue-session/index.ts.

## Task 2 — GREEN

1. Move dialogue-session.ts to src/app/narrative/dialogue-session/dialogue-session.ts.
2. Move dialogue-session.test.ts to src/app/narrative/dialogue-session/dialogue-session.test.ts.
3. Update the moved implementation import from ../../game/dialogue to ../../../game/dialogue.
4. Update the moved test to import DialogueSessionController from ./index.
5. Add src/app/narrative/dialogue-session/index.ts exporting only DialogueSessionController from ./dialogue-session.
6. Keep the main.ts import specifier ./app/narrative/dialogue-session unchanged; verify it resolves to the new index.
7. Preserve all implementation logic and test assertions.

## Task 3 — Architecture regression guard

1. PR #320 (Persistence) and PR #330 (World Trees/Props) are merged into main at `ad355f0a1cac9ebebc42a28d69638cf4a6ac6854`.
2. Add a RED test requiring the Dialogue Session feature registration and asserting main.ts resolves the public import to index.ts.
3. Verify RED in exact-head GitHub Actions before adding the registration.
4. Add app/narrative/dialogue-session/index.ts to featureEntrypoints without modifying the test, then verify GREEN and the global deep-import scan.

## Task 4 — Verification and review

1. Run exact-head TypeScript/unit/production build.
2. Verify relevant E2E and visual-review checks; describe path-filtered skips accurately.
3. Verify exact-head Cloudflare Preview.
4. Self-review Critical/Important/Minor; resolve valid review threads only after corrections are present on verified HEAD.
5. Merge only when CI, Preview, mergeability, and review gates are satisfied.

## Constraints

- Preserve current, isActive, start, advance, and clear behavior.
- Preserve beginDialogue/advanceDialogue semantics and empty/final-line behavior.
- Keep domain rules in src/game/dialogue and DOM rendering in src/ui/narrative.
- No new dependencies or speculative DDD abstractions.
- No local tests or physical iPhone Safari verification are claimed.

## Main synchronization update (2027-01-02)
- Current base: `ad355f0a1cac9ebebc42a28d69638cf4a6ac6854` (includes #320 Persistence and #330 World nested-entry guards).
- Dialogue Session can now take ownership of `src/architecture/dependency-boundaries.test.ts` for its own final feature-entry guard; the prior shared-file blockers are clear.


## TDD evidence (2027-01-02)
- RED run #53185085964: the test confirmed `main.ts` resolves the public feature import to `index.ts`; exactly one assertion failed because the feature was not in `featureEntrypoints`. 445/446 tests passed.
- GREEN adds only the Dialogue Session feature entry next to the other application feature entries. The RED test is unchanged; the existing controller implementation and four focused tests are otherwise untouched.
