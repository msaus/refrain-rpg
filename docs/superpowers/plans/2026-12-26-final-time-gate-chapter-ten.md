# Chapter 10 — Final Time Gate Implementation Plan

**Goal:** Deliver the final time-gate chapter, Conductor boss, and two persisted endings.
**Architecture:** Add the origin-gate map, final lock mask, and ending choice to GameState. Reuse current battle, scene, interaction, and follower systems. Add a small ending-choice panel to the HUD.
**Spec:** docs/superpowers/specs/2026-12-26-final-time-gate-chapter-ten.md

## Task 1 — Save model and final lock rules
- Add MapId `origin-gate`, bounds, `finalLocks`, `endingChoice`, and stage support through 76.
- Add tests for legacy defaults, map bounds, round-trip, invalid IDs/choices, clamping, and unique lock activation.
- Run unit tests and typecheck.

## Task 2 — Original time gate
- Build the final floating arena with fractured clock rings, suspended platforms, memory streams, and remnants of earlier eras.
- Add Conductor, three origin locks, final time core, portal, and final boss form.
- Add map theme, actor visibility, and save restoration.

## Task 3 — Final story, battle, and endings
- Add village stage 68 → origin-gate entry.
- Add Conductor dialogue and the three-lock puzzle.
- Unlock the final boss, defeat it, and restore the original time core.
- Present Flow and Stillness choices; persist the selected ending and display the correct epilogue after return.

## Task 4 — Acceptance and delivery
- Add Playwright coverage for the full final chapter and both ending paths.
- Run typecheck, unit tests, production build, Chromium/WebKit E2E; fix failures.
- Review the entire game flow, mobile layout, save compatibility, and ending copy; open final PR and merge after CI passes.
- Perform final Cloudflare production deployment and verify the deployed application and bundled assets.