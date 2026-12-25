# Chapter 4 — Civilization Era Implementation Plan

**Goal:** Deliver a playable canal-city chapter with Rize's return, archive relay puzzle, a mechanical boss, and a recoverable research fragment.
**Architecture:** Extend the map/save model with a civilization map and three-bit archive relay mask. Reuse the Three.js scene, current enemy telegraph rules, and party animation controllers.
**Spec:** docs/superpowers/specs/2026-12-26-civilization-era-chapter-four.md

## Task 1 — Save model and pure relay rules
- Add MapId `civilization`, world-space movement bounds, and `archiveData` to GameState.
- Add failing tests for map bounds, legacy defaults, round-trip, invalid IDs, and clamping.
- Add a pure three-relay bitmask helper with tests for unique activation, duplicates, invalid bits, and completion.
- Run unit tests and typecheck.

## Task 2 — Canal city and archive scene
- Add an isolated civilization world group with canal water, bridges, limestone buildings, gears, waterwheels, and observatory architecture.
- Add city archivist, Rize's workshop position, three archive relay actors, archive core, time ring, and a unique mechanical sentinel.
- Extend map theme, collisions, visibility, and save restoration.

## Task 3 — Story, Rize party integration, and battle
- Add village stage 20 → civilization map entry.
- Add archivist and Rize dialogue, with Rize joining at stage 23.
- Persist three unique archive relay activations and unlock the sentinel only when all are active.
- Add Rize as a follower and electric burst battle action; preserve previous companions and actions.
- Defeat the sentinel, activate the archive core, and return to the village at stage 28.

## Task 4 — Automated validation and delivery
- Add Playwright coverage for the entire Chapter 4 path, including Rize's battle skill.
- Run typecheck, unit tests, build, and Playwright Chromium/WebKit.
- Fix all failures, review mobile HUD, map isolation, save migration, and chapter continuity.
- Open PR against main, merge only when all CI checks pass and Chapter 3 is integrated.

## Execution status

- [x] Chapter 4 map, Rize reunion, archive relay puzzle, and sentinel battle implementation committed.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification and review of the exact PR head.
- [x] Corrected initial typecheck findings: relay helper import, unreachable duplicated map branch, and unused wheel ring reference.
- [ ] Re-run CI on the corrected source.
