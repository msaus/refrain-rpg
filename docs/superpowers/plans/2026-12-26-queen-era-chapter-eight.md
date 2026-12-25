# Chapter 8 — Queen Era Implementation Plan

**Goal:** Deliver a playable royal-era chapter that reveals the Queen's motive and the origin of Celia's pendant.
**Architecture:** Add the Queen-era map and three-bit oath-seal mask to GameState. Reuse current interaction, combat, and follower systems.
**Spec:** docs/superpowers/specs/2026-12-26-queen-era-chapter-eight.md

## Task 1 — Save model and oath-seal rules
- Add MapId `queen-era`, bounds, `queenSeals`, and stage support through 60.
- Add tests for legacy defaults, bounds, round-trip, invalid IDs, clamping, and unique seal activation.
- Run unit tests and typecheck.

## Task 2 — Royal-era environment
- Build a distinct palace garden, marble terrace, rose courtyard, observatory, reflecting pool, and ceremonial portal.
- Add royal archivist, Queen echo, three oath seals, final memory crystal, portal, and Oath Guardian.
- Add map theme, actor visibility, and save restoration.

## Task 3 — Story and guardian encounter
- Add village stage 52 → Queen-era entry.
- Add archivist and Queen echo dialogue.
- Persist unique seal activation and unlock the Oath Guardian.
- Defeat guardian, restore the Queen's memory, reveal Celia's pendant's origin, and return at stage 60.

## Task 4 — Automated acceptance
- Add Playwright coverage for the complete Chapter 8 path.
- Run typecheck, unit tests, build, Chromium/WebKit E2E; fix failures.
- Review mobile layout, save compatibility, and chapter continuity; open PR and merge after CI passes.

## Execution status

- [x] Queen-era palace garden, Queen memory echo, oath seals, and guardian implemented.
- [x] Queen's motive and Celia's pendant origin dialogue added.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification on the exact PR head.
