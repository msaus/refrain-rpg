# Chapter World Availability — Game Story Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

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

Files:
- Create `src/game/story/chapter-world-availability.test.ts`.
- Import `resolveChapterWorldAvailability` and `ChapterWorldAvailability` from `./index`.

Tests:
- Stage 0 has all flags disabled.
- Stage 1 enables only forest investigation.
- Stage 2 enables only ruins investigation.
- Stage 3 enables forest/ruins history plus Rize, but not royal area/Gran.
- Stage 4 enables the royal area, but not Gran.
- Stage 5 onward enables all content.
- Negative and fractional stages preserve the existing strict equality / greater-than semantics.

Run CI and confirm RED is the missing public API, not a test setup failure.

### Task 2 — GREEN: implement pure policy

Files:
- Create `src/game/story/chapter-world-availability.ts`.
- Export the resolver and type from `src/game/story/index.ts`.

Implement a minimal stage-to-flags mapping. No runtime dependencies.

### Task 3 — wire the composition root

File:
- Modify `src/main.ts`.

Replace only the chapter comparisons in `updateHud()` with the resolver output. Keep existing objects, order of assignments, HUD rendering and interaction prompt flow unchanged. Keep the established one-line Game Story import prefix intact for the arrival-dialogue source-contract test.

### Task 4 — verify and review

- Run focused Story tests and architecture dependency-boundary tests.
- Run all unit tests, typecheck and production build.
- Inspect exact diff for unchanged thresholds, stage comparisons and scene object mapping.
- Confirm exact-head GitHub Actions and same-head Cloudflare Preview.
- Review Critical / Important / Minor, validate comments, fix valid findings and resolve fixed threads.
- PR must include `Closes #411`, design/plan paths and RED/GREEN evidence.
