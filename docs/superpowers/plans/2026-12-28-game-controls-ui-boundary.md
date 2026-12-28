# Game Controls UI Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Extract keyboard and directional-button input binding/state from `src/main.ts` into `src/ui/game-controls.ts` without changing game behavior.

**Architecture:** A focused UI adapter owns browser event listeners and a small input-state object. Main injects gameplay callbacks and consumes resolved movement input; existing game rules and scene composition remain unchanged.

**Tech Stack:** TypeScript, Vitest, browser DOM events, existing Vite/Playwright toolchain.

**Spec:** `docs/superpowers/specs/2026-12-28-game-controls-ui-boundary-design.md`

## Global Constraints
- Preserve WASD/arrow aliases, up/down/left/right priority, Space/E/Enter actions, Escape gallery close, pointer capture, pressed styling, Shift/run toggle, blur/visibility release, and debug selectors.
- Do not change movement speed, collision, gameplay, camera zoom/pinch, gallery camera, story/dialogue rules, save/load, assets, or CSS.
- No new dependencies, global event bus, or generalized input framework.
- No local-test claims without a local checkout; exact-head GitHub CI is the verification source.

## Review Focus
- Opening mode consumes only its advance keys and does not leak movement keys into gameplay input.
- Gallery mode consumes all keyboard input and Escape closes the gallery.
- Dialogue mode advances dialogue rather than triggering world interaction.
- Pointer cancel/lost capture and blur/visibility cleanup cannot leave a direction stuck.
- Shift and run-toggle state remain independent and combine as before.

---

### Task 1: Extract game controls

**Files:**
- Create: `src/ui/game-controls.ts`
- Create: `src/ui/game-controls.test.ts`
- Modify: `src/main.ts`

**Interfaces:**
- `GameControlsState` owns pressed key/direction/run state and resolves direction in the existing priority order.
- `handleGameKeyDown(event, state, actions)` handles mode-aware keyboard routing with injected callbacks.
- `bindGameControls(actions)` binds existing DOM/window controls and returns `{ state, releaseAll, dispose }`. Call the binding-level `releaseAll` when a mode transition (such as opening the character gallery) must clear both state and DOM presentation; do not call the state's `releaseAll` for that UI operation.
- Main supplies `isOpening`, `advanceOpening`, `isCharacterGalleryOpen`, `closeCharacterGallery`, `isDialogueOpen`, `advanceDialogue`, and `interact`.

- [ ] **Step 1: Add failing tests first.** Cover key normalization, direction priority, Shift/run toggle, release-all, opening key routing, gallery key routing, and dialogue-vs-world interaction routing.
- [ ] **Step 2: Verify RED in exact-head CI.** The test-only commit must fail because the new state/controller exports are missing, not because of test setup or import errors.
- [ ] **Step 3: Implement the smallest state/controller API.** Keep movement and collision calculations in main; preserve pointer capture and all existing DOM selectors.
- [ ] **Step 4: Update main.ts.** Replace local key/direction/run state and corresponding listeners with the UI controller. Keep debug output fields and animation-loop behavior unchanged. Route gallery-open cleanup through the binding-level `releaseAll` so run-toggle and pressed classes stay synchronized.
- [ ] **Step 5: Search and review.** Confirm no duplicate keyboard/directional/run listeners or stale `keys`/`held`/`runEnabled` state remains in main. Inspect all usages and test selectors.
- [ ] **Step 6: Verify.** Run typecheck, full unit suite, production build, asset validators, both Chromium Desktop shards, WebKit Mobile, and seven-character visual review in exact-head CI.
- [ ] **Step 7: Self-review.** Review the complete diff against this design, validate all findings, and record self-review only if no independent reviewer tool exists.
- [ ] **Step 8: Commit and open a draft PR.** Include `Closes #144`; do not push intermediate implementation commits before the cohesive slice has passed self-review.

## Delivery
After exact-head PR CI and Workers preview pass, mark ready, verify mergeability/head SHA, squash merge, then verify main push CI and deployment. Physical iPhone Safari is not claimed.
