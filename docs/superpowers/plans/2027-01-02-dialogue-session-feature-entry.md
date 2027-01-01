# Dialogue Session Feature Entry — Implementation Plan

> Follow Superpowers test-driven-development, executing-plans, requesting-code-review, and verification-before-completion.

Goal: expose the existing DialogueSessionController through a narrow app/narrative feature entry point with no behavior changes.

Design: docs/superpowers/specs/2027-01-02-dialogue-session-feature-entry-design.md

## Task 1 — TDD RED

File: src/app/narrative/dialogue-session.test.ts

1. Change only the production import to ./index.
2. Keep src/app/narrative/dialogue-session.ts unchanged.
3. Run exact-head GitHub Actions and confirm TypeScript reports the expected TS2307 for the missing app/narrative/dialogue-session/index.ts.

## Task 2 — GREEN

1. Move dialogue-session.ts to src/app/narrative/dialogue-session/dialogue-session.ts.
2. Move dialogue-session.test.ts to src/app/narrative/dialogue-session/dialogue-session.test.ts.
3. Update the moved implementation's import from ../../game/dialogue to ../../../game/dialogue.
4. Update the moved test to import DialogueSessionController from ./index.
5. Add src/app/narrative/dialogue-session/index.ts exporting only DialogueSessionController from ./dialogue-session.
6. Keep the main.ts import specifier ./app/narrative/dialogue-session unchanged; verify it resolves to the new index.
7. Preserve all implementation logic and test assertions.

## Task 3 — Architecture regression guard

1. Wait until PR #320 (Persistence) and PR #330 (World Trees/Props) integrate.
2. Refresh main and register app/narrative/dialogue-session/index.ts in featureEntrypoints.
3. Assert main.ts resolves ./app/narrative/dialogue-session to index.ts and that findFeatureDeepImports() remains empty.
4. Do not edit the shared architecture test while #320 or #330 owns it.

## Task 4 — Verification and review

1. Run exact-head TypeScript/unit/production build.
2. Verify relevant E2E and visual-review checks; describe path-filtered skips accurately.
3. Verify exact-head Cloudflare Preview.
4. Self-review Critical/Important/Minor; resolve valid review threads only after corrections are present on the verified HEAD.
5. Merge only when CI, Preview, mergeability, and review gates are satisfied.

## Constraints

- Preserve current, isActive, start, advance, and clear behavior.
- Preserve beginDialogue/advanceDialogue semantics and empty/final-line behavior.
- Keep domain rules in src/game/dialogue and DOM rendering in src/ui/narrative.
- No new dependencies or speculative DDD abstractions.
- No local tests or physical iPhone Safari verification are claimed.