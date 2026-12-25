# Chapter 6 — Time Rift Implementation Plan

**Goal:** Deliver a playable time-rift chapter with Zelevan's recruitment, three anchor puzzle, and a unique time-warp boss.
**Architecture:** Add a time-rift map ID and three-bit anchor mask to the save model. Reuse the Three.js map scene, existing battle intent system, and party follower framework.
**Spec:** docs/superpowers/specs/2026-12-26-time-rift-chapter-six.md

## Task 1 — Save model and anchor rules
- Add MapId `time-rift`, bounds, `riftAnchors`, and stage support through 44.
- Add failing tests for legacy defaults, bounds, round-trip, invalid IDs, clamping, and unique anchor activation.
- Run unit tests and typecheck.

## Task 2 — Rift environment
- Build an isolated fractured-platform world with clockwork rings, translucent bridges, suspended hourglass pillars, and colored energy streams.
- Add observer, Zelevan, three temporal anchors, central time core, portal, and crystalline warden.
- Add map theme, collision, actor visibility, and save restoration.

## Task 3 — Story and Zelevan combat
- Add village stage 36 → time-rift entry.
- Add observer and Zelevan dialogue; recruit Zelevan at stage 39.
- Persist unique anchor activation and unlock the warden at stage 41.
- Add Zelevan as a persistent follower and Time Bind skill (10 MP, 70 damage, interrupts the current enemy action).
- Defeat warden, activate core, return at stage 44.

## Task 4 — Automated acceptance
- Add Playwright coverage for the complete Chapter 6 path and Time Bind combat effect.
- Run typecheck, unit tests, production build, Chromium/WebKit E2E; fix failures.
- Review map isolation, mobile layout, save compatibility, and chapter continuity; open PR and merge only after CI succeeds.

## Execution status

- [x] Time-rift map, Zelevan reunion, temporal anchor puzzle, and crystalline warden implemented.
- [x] Zelevan follower and Time Bind interruption skill added.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification on the exact PR head.
