# Chapter 5 — Collapsed Future Implementation Plan

**Goal:** Deliver a playable ruined-future chapter with survivor settlement, Gear recruitment, three power cells, and a runaway-machine boss.
**Architecture:** Extend map/save types with the collapsed map and a three-bit power-cell mask. Reuse the existing Three.js scene, battle intent system, and party follower framework.
**Spec:** docs/superpowers/specs/2026-12-26-collapsed-future-chapter-five.md

## Task 1 — Save model and power-cell rules
- Add MapId `collapsed`, bounds, `powerCells`, and stage support through 36.
- Add failing tests for legacy defaults, map bounds, save round-trip, invalid IDs, clamping, and a pure power-cell activation helper.
- Run unit tests and typecheck.

## Task 2 — Ruined future map
- Build a separate collapsed-city group with damaged buildings, fractured roadways, exposed machinery, toxic pools, survivor shelter, and generator tower.
- Add survivor leader, Gear NPC, three power-cell actors, generator core, time ring, and a distinct industrial guardian.
- Add collapsed fog/light theme, collisions, actor visibility, and save restoration.

## Task 3 — Chapter flow and Gear party action
- Add village stage 28 → collapsed map entry.
- Add survivor leader and Gear recruitment dialogue.
- Persist unique power-cell activation and unlock the guardian only when all three cells are active.
- Add Gear follower and repair pulse skill (6 MP, heal 20, deal 32 damage).
- Defeat the machine, restart generator, and return at stage 36.

## Task 4 — Acceptance and delivery
- Add Playwright coverage for every Chapter 5 transition, power-cell progress, Gear skill, generator, and return.
- Run typecheck, unit tests, build, and Chromium/WebKit E2E; fix all failures.
- Review mobile layout and map isolation, then open PR against main and merge after CI passes.

## Execution status

- [x] Collapsed-future map, Gear recruitment, unique power-cell puzzle, generator, and machine boss implemented.
- [x] Gear repair pulse and follower behavior added.
- [x] Unit and Playwright acceptance coverage authored.
- [ ] CI verification on the exact PR head.
