# Enemy Telegraph Battle Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Replace fixed enemy counter damage with a readable, deterministic three-move telegraphed battle loop.

**Architecture:** Keep enemy turn selection and damage resolution in a pure module. Integrate it into the existing battle flow in src/main.ts, and expose the next intent in the existing enemy status panel.

**Tech Stack:** TypeScript, Vitest, Three.js, Vite, Playwright.

**Spec:** docs/superpowers/specs/2026-12-26-enemy-telegraph-battle-design.md

## Global Constraints
- No new runtime dependencies.
- Preserve existing player skill costs, damage values, encounter progression, and save format.
- Do not change the current minimum HP floor.
- Keep battle rules deterministic and unit-testable without WebGL.

## Review Focus
- If the enemy is defeated by the player's action, do not apply a final retaliation.
- Guard damage is rounded down and cannot exceed base damage.
- Combo interruption returns zero damage but advances the cycle if the enemy survives.
- Repeated encounters reset to the first intent.
- Intent label is visible only during battle and announced accessibly.

---

### Task 1: Pure enemy intent rules

**Files:**
- Create: src/game/battle-ai.ts
- Create: src/game/battle-ai.test.ts

**Interfaces:**
- EnemyIntent = 'claw' | 'time-pulse' | 'rift-rush'
- getEnemyIntent(turn: number): EnemyIntent
- resolveEnemyIntent(intent: EnemyIntent, options?: { guarded?: boolean; interrupted?: boolean }): { damage: number; message: string }

- [ ] **Step 1: Write failing tests** for the repeating intent order, base damages 8/12/16, guard reducing each to 25% rounded down, interruption returning zero damage, and negative turns normalizing to the first intent.
- [ ] **Step 2: Run npm test -- src/game/battle-ai.test.ts** and confirm the tests fail because the module does not exist.
- [ ] **Step 3: Implement the minimal pure functions** in src/game/battle-ai.ts.
- [ ] **Step 4: Run the focused test and full npm test**; both must pass.
- [ ] **Step 5: Commit** the module and tests.

### Task 2: Battle HUD and encounter integration

**Files:**
- Modify: index.html
- Modify: src/main.ts
- Modify: src/style.css
- Modify: e2e/smoke.spec.ts

**Interfaces:**
- HUD uses #enemy-intent as the visible telegraph label.
- main.ts uses getEnemyIntent and resolveEnemyIntent from Task 1.

- [ ] **Step 1: Add an E2E assertion** that the intent label exists and is hidden outside combat; add a battle-visible assertion using existing test setup without weakening current smoke tests.
- [ ] **Step 2: Run the focused Playwright test** and confirm it fails because the intent label is absent.
- [ ] **Step 3: Add the intent label** inside #enemy-status with accessible live-region semantics and compact styling.
- [ ] **Step 4: Integrate the intent cycle**: initialize at turn zero when either encounter starts, show the current move, resolve it after the player's action, skip retaliation if the enemy is defeated or combo-interrupted, and refresh the telegraph only while the enemy survives.
- [ ] **Step 5: Run npm run typecheck, npm test, npm run build, and npm run test:e2e**.
- [ ] **Step 6: Commit** the HUD, integration, and E2E coverage.

### Task 3: Review and delivery

- [ ] Inspect the complete diff for scope, accidental changes, and mobile HUD overflow.
- [ ] Verify the full CI run on the exact branch head.
- [ ] Open a PR to main and merge only after all CI checks succeed.
- [ ] Confirm the Cloudflare preview deployment and smoke-check the game shell and assets.
