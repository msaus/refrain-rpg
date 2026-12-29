# Reusable Battle Status Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract enemy status rendering into a reusable, presentation-only TypeScript component shared by all enemy encounters.

**Architecture:** `renderBattleStatusPanel(presentation, elements)` receives enemy name, HP values, and a preselected intent label plus element references. It formats the HP label, clamps the visual bar width, and handles visibility without looking up DOM nodes or reading game state.

**Tech Stack:** TypeScript, Vitest, Vite, existing vanilla DOM render-function pattern.

**Spec:** `docs/superpowers/specs/2026-12-29-reusable-battle-status-panel-design.md`

## Global Constraints
- No React or other UI framework/dependency.
- No game/domain/Three.js imports, DOM lookup, or game-state ownership in the renderer.
- Keep battle buttons, action dispatch, turn resolution, enemy AI, timers, and world state in `main.ts`.
- Preserve existing HTML structure, CSS appearance, DOM IDs, forest encounter label, and battle timing; label the party-trial guardian `時環の守護獣`.
- TDD: tests must fail for the missing module before production code is added.

## Review Focus
- Non-positive max HP must render a safe 0% bar rather than NaN or Infinity.
- Negative current HP must not create a negative CSS width.
- Current HP above maximum must not create a width greater than 100%.
- Hiding a panel must preserve its previous child text and width.
- Repeated renders with different enemy data must replace every displayed field, with no stale enemy name or intent.

---

### Task 1: Add reusable battle status panel renderer

**Files:**
- Create: `src/ui/battle-status-panel.test.ts`
- Create: `src/ui/battle-status-panel.ts`
- Modify: `index.html` (add an ID to the existing enemy-name span only)
- Modify: `src/main.ts` (cache element references and adapt the existing update/hide calls)

**Interfaces:**
- Produces `BattleStatusPanelPresentation`: readonly `enemyName: string`, `hp: number`, `maxHp: number`, `intentLabel: string`.
- Produces `BattleStatusPanelElements`: optional `panel: { hidden: boolean }`, `enemyName: { textContent: string | null }`, `hpLabel: { textContent: string | null }`, `hpFill: { style: { width: string } }`, `intentLabel: { textContent: string | null }`.
- Produces `renderBattleStatusPanel(presentation: BattleStatusPanelPresentation | null, elements: BattleStatusPanelElements): void`.

- [ ] **Step 1: Write failing renderer tests**
  - `renders a forest enemy presentation`: assert name `時蝕の獣`, HP `80 / 80`, fill width `100%`, intent `爪撃`, and visible panel.
  - `renders a different boss presentation using the same renderer`: render `時環の守護獣`, HP `75 / 150`, fill width `50%`, intent `時蝕波`; assert every field changes.
  - `clamps HP fill width to the 0–100 percent range`: cover negative HP and HP above maximum.
  - `uses zero percent when max HP is not positive`: cover max HP of zero and a negative value.
  - `hides a nullable panel without clearing the previous presentation`: assert hidden is true and child text/width remains unchanged.
  - Use simple in-memory element objects, matching existing UI renderer tests.

- [ ] **Step 2: Verify RED in CI**
  - Run the new Vitest file through the repository's PR CI before creating `battle-status-panel.ts`.
  - Expected: TypeScript/Vitest reports that `./battle-status-panel` cannot be resolved; no unrelated test setup error.
  - Record the exact commit SHA and CI run showing RED.

- [ ] **Step 3: Implement the minimal renderer**
  - Add the interfaces and `renderBattleStatusPanel` in `src/ui/battle-status-panel.ts`.
  - For non-null presentation, write enemy name, `${hp} / ${maxHp}`, and intent; compute width as `maxHp > 0 ? (hp / maxHp) * 100 : 0`, clamp to 0–100, write percentage, and show the panel.
  - For null presentation, hide the optional panel and leave child content unchanged.

- [ ] **Step 4: Verify GREEN**
  - Run `npm test -- src/ui/battle-status-panel.test.ts` in CI and confirm the new tests pass.
  - Run the complete `npm test`, `npm run typecheck`, and `npm run build` CI jobs.

- [ ] **Step 5: Integrate the renderer into the current encounter**
  - Add `id="enemy-name"` to the existing enemy name span in `index.html`; do not alter the displayed Japanese name or layout.
  - Cache typed references to the existing enemy status elements in `main.ts` using the same project DOM helper/pattern.
  - Keep the `EnemyIntent` to Japanese label mapping in `main.ts`; pass `時蝕の獣` for the forest encounter or `時環の守護獣` for the party trial, plus the selected label, `enemyHp`, and `enemyMaxHp` to the renderer.
  - Replace direct enemy status DOM writes in `updateEnemyHud()` with the renderer call.
  - Remove the direct `enemy-status.hidden = false` writes from both encounter starts; the existing `updateEnemyHud()` call reveals the panel after encounter state initialization. Replace the direct `enemy-status.hidden = true` write in battle finish with `renderBattleStatusPanel(null, battleStatusPanelElements)`.
  - Do not change battle calculations, turn sequencing, action button visibility, or objective text.

- [ ] **Step 6: Verify integration**
  - Run full unit tests, typecheck, and build in CI.
  - Run Chromium desktop and WebKit mobile E2E jobs; inspect any failure and rerun only transient failed jobs.
  - Confirm exact-head CI is green and all changed files are limited to the renderer, its tests, `main.ts`, and `index.html`.

- [ ] **Step 7: Review and commit**
  - Self-review the complete diff against the design and repository verification rules.
  - Search for remaining direct writes to `enemy-hp`, `enemy-hp-fill`, `enemy-intent`, and `enemy-status.hidden`; ensure ownership is centralized.
  - Record self-review findings and TDD RED/GREEN CI evidence in the PR.
  - Commit changes on the linked feature branch and open/update a Draft PR with `Closes #187`.

## Completion criteria
- One reusable renderer handles different enemy identities and HP/intent values.
- Tests prove renderer behavior and boundary handling.
- Game logic remains outside the renderer.
- Exact-head required CI passes; review findings are resolved before merge.
- Verify production deployment separately after merge. Physical iPhone Safari behavior is not claimed unless tested on device.
