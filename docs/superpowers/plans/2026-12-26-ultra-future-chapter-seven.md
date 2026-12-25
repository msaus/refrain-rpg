# Chapter 7 — Ultra-Future Era Implementation Plan

**Goal:** Deliver a playable orbital-city chapter that reconstructs ORA's memory, defeats its sentinel, and reveals the Conductor.
**Architecture:** Add an ultra-future map and three-bit data-shard mask to GameState. Reuse existing scene, interaction, combat, and follower systems.
**Spec:** docs/superpowers/specs/2026-12-26-ultra-future-chapter-seven.md

## Task 1 — Save model and data-shard rules
- Add MapId `ultra-future`, bounds, `futureData`, and stage support through 52.
- Add failing tests for legacy defaults, map bounds, round-trip, invalid IDs, clamping, and unique shard activation.
- Run unit tests and typecheck.

## Task 2 — Orbital city environment
- Build a distinct high-tech city with towers, maglev tracks, skybridges, holo signs, energy gardens, and a starfield backdrop.
- Add ORA hologram, three data shards, central memory core, portal, and a unique orbital sentinel.
- Add map theme, visibility, and save restoration.

## Task 3 — Story and combat
- Add village stage 44 → ultra-future entry.
- Add ORA dialogue and data shard puzzle.
- Unlock and defeat the orbital sentinel after all shards are collected.
- Restore the memory core, reveal The Conductor, and return at stage 52.

## Task 4 — Automated validation
- Add Playwright coverage for the complete Chapter 7 flow.
- Run typecheck, unit tests, build, Chromium/WebKit E2E; fix failures.
- Review mobile HUD, map isolation, save compatibility, and chapter continuity; open PR and merge after CI passes.

## Execution status

- [x] Ultra-future orbital city, ORA hologram, data shard puzzle, and orbital sentinel implemented.
- [x] ORA memory restoration and Conductor revelation story flow added.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification on the exact PR head.
