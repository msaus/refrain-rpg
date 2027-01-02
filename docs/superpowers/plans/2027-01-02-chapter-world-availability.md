# Chapter World Availability — Game Story Domain Implementation Plan

**Goal:** Extract the chapter-stage rules that unlock story locations and characters from `src/main.ts` into Game Story without behavior changes.

**Architecture:** `src/game/story/chapter-world-availability.ts` returns plain chapter world availability flags. `src/main.ts` remains the runtime composition root and applies these flags to Three.js scene objects.

**Tech Stack:** TypeScript, Vitest and the existing Game Story public entry point.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-world-availability-design.md`

## Constraints

- Forest marker: stage === 1.
- Ruin marker: stage === 2.
- Rize: stage >= 3.
- King, King Court, Royal Town and Smithy Anvil: stage >= 4.
- Gran: stage >= 5.
- Preserve existing comparison semantics for negative, fractional and later stages.
- Keep Three.js object writes and all UI/rendering concerns in `src/main.ts`.
- Game Story remains free of application, browser and Three.js imports.
- No unrelated behavior or abstractions.

## Tasks

### Task 1 — RED: establish the Story public contract

- [x] Add tests importing the resolver and type from `src/game/story/index.ts`.
- [x] Cover stages 0–8, negative stage and fractional boundary semantics.
- [x] Verify RED: test-only head `3a6ed362bf61c62719457b702af417c95993abc7`, CI run #53300378586. Typecheck reported the expected TS2305 missing exports for `resolveChapterWorldAvailability` and `ChapterWorldAvailability`.

### Task 2 — GREEN: implement pure policy

- [x] Add `src/game/story/chapter-world-availability.ts` with a pure plain-data resolver.
- [x] Export resolver and type from the Story public entry point.
- [x] Register `chapter-world-availability.ts` alongside `chapter-proximity.ts` in the architecture pure-module registry.

### Task 3 — wire the composition root

- [x] Replace only the chapter comparisons in `updateHud()` with resolver output.
- [x] Preserve the established single-line Game Story import prefix and retain Three.js assignments in main.

### Task 4 — verify and review

- [x] Exact-head CI run #53301350659: 20/20 jobs successful.
- [x] Unit tests: 80 files / 581 tests passed.
- [x] Visual review: 3/3; E2E: 13/13 (10 Chromium desktop, 3 WebKit mobile).
- [x] Cloudflare Preview for head `713ac824`: https://2515baa2-refrain-rpg.mspipi.workers.dev.

- [x] Run focused Story tests and architecture dependency-boundary tests on the updated main base.
- [x] Run all unit tests, typecheck and production build.
- [x] Inspect exact diff for unchanged stage rules and scene-object mapping.
- [x] Confirm exact-head GitHub Actions and same-head Cloudflare Preview.
- [x] Review Critical / Important / Minor, validate comments, fix valid findings and resolve fixed threads.
- [x] PR body includes `Closes #411`, design/plan paths and RED/GREEN evidence.
