# Chapter 9 — Convergence Implementation Plan

**Goal:** Deliver a playable convergence realm, reveal Celia's memory origin, and defeat the Conductor's Herald.
**Architecture:** Add the convergence map and three-bit fragment mask to GameState. Reuse current scene, interaction, combat, and follower systems.
**Spec:** docs/superpowers/specs/2026-12-26-convergence-chapter-nine.md

## Task 1 — Save model and fragment rules
- Add MapId `convergence`, bounds, `convergenceFragments`, and stage support through 68.
- Add tests for legacy defaults, bounds, round-trip, invalid IDs, clamping, and unique fragment activation.
- Run unit tests and typecheck.

## Task 2 — Convergence realm
- Build a fractured landscape blending recognizable structures from previous eras.
- Add Celia memory echo, three convergence nodes, central core, portal, and phase-shifting Herald.
- Add map theme, visibility, and save restoration.

## Task 3 — Story and Herald battle
- Add village stage 60 → convergence entry.
- Add Celia echo dialogue and the three fragment puzzle.
- Unlock the Herald after all fragments; phase-shift it during battle.
- Activate the core, reveal the original gate collapse plan, and return at stage 68.

## Task 4 — Automated acceptance
- Add Playwright coverage for the complete Chapter 9 path.
- Run typecheck, unit tests, build, Chromium/WebKit E2E; fix failures.
- Review mobile HUD, map isolation, save compatibility, and chapter continuity; open PR and merge after CI passes.

## Execution status

- [x] Convergence realm blending previous era motifs and phase-shifting Herald implemented.
- [x] Celia memory echo, three-fragment puzzle, and Conductor's Herald story added.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification on the exact PR head.
