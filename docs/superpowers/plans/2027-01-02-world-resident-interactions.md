# World Resident Interactions Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task.

**Goal:** Isolate the authored village resident name/dialogue records and nearest-resident selection policy into a pure nested World/Residents feature.

**Architecture:** `residents/interactions.ts` owns readonly resident interaction records and a pure function selecting the nearest resident index from structural 3D positions. The nested entry and World barrel expose it. `main.ts` keeps actor construction, UI and quest orchestration.

**Tech Stack:** TypeScript, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-world-resident-interactions-design.md`

## Global Constraints

- Roster order/names: 商人, 鍛冶職人, 配達人, 薬師, 大工, パン職人, 学者, 衛兵.
- Preserve every existing Japanese resident dialogue line verbatim.
- Nearest rule: full 3D Euclidean distance, default radius 2.8, strict `<`, first entry wins ties, returns `-1` when no resident is in range.
- Keep special NPC prompt priority and chapter eligibility unchanged.
- Keep `interact()` chapter branch order, labels and fallback messages unchanged.
- No Three.js/browser/UI imports in Residents; structural `x/y/z` input only.
- Keep resident actors, world positions, lifecycle, movement and visuals in `main.ts`.

## Review Focus

- Full 3D vs X/Z-only: vertical terrain offsets affect nearest-resident distance; preserve `Vector3.distanceTo` semantics.
- Boundary: a resident exactly 2.8 units away must not be selected.
- Tie handling: stable first-in-roster selection when distances are equal.
- Mapping: preserve each dialogue and name at the same index as the actor roster.
- Priority: special NPC prompts remain ahead of generic residents and `interact()` progression order remains unchanged.

---

### Task 1: Establish RED tests

**Files:**
- Create: `src/game/world/residents/interactions.test.ts`

**Interfaces:**
- Import `VILLAGE_RESIDENT_INTERACTIONS` and `findNearestVillageResidentIndex` from `./index`.
- Use plain position records `{x, y, z}` in tests; no Three.js fixtures or mocks.

- [ ] Step 1: Add a test pinning the exact eight ordered resident names and dialogue strings.
- [ ] Step 2: Add a test selecting the nearest of multiple residents inside the radius and checking the returned index.
- [ ] Step 3: Add a test proving the Y-axis contributes to 3D distance (an X/Z-near but vertically-far resident is not selected).
- [ ] Step 4: Add tests for strict 2.8 boundary, empty list, and first-entry tie stability.
- [ ] Step 5: Run exact-head GitHub Actions before implementation exists; expected RED is only TS2307 for the missing `./index` module. Explicitly type callbacks if unresolved import inference would produce TS7006.

### Task 2: Implement pure Residents policy and public entry

**Files:**
- Create: `src/game/world/residents/interactions.ts`
- Create: `src/game/world/residents/index.ts`

**Interfaces:**
- `export interface ResidentWorldPosition { readonly x: number; readonly y: number; readonly z: number }`.
- `export interface VillageResidentInteraction { readonly name: string; readonly dialogue: string }`.
- `export const VILLAGE_RESIDENT_INTERACTIONS: readonly VillageResidentInteraction[]`.
- `export function findNearestVillageResidentIndex(origin: ResidentWorldPosition, residents: readonly ResidentWorldPosition[], radius?: number): number`.

- [ ] Step 1: Move the exact eight names and dialogue strings into one readonly record array.
- [ ] Step 2: Implement full 3D Euclidean distance selection with `< radius`, default radius `2.8`, strict first-in-order ties and `-1` fallback.
- [ ] Step 3: Export the data and helper through `residents/index.ts`; run focused tests.

### Task 3: Integrate World public entry and application usage

**Files:**
- Modify: `src/game/world/index.ts`
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

- [ ] Step 1: Re-export Residents data, helper and type through `src/game/world/index.ts`.
- [ ] Step 2: Register `world/residents/index.ts` and add an architecture guard verifying `world/index.ts` exposes `./residents` via the nested entry and consumers do not deep import implementation files.
- [ ] Step 3: Replace the local `villagerNames` and `villagerDialogue` arrays with `VILLAGE_RESIDENT_INTERACTIONS`.
- [ ] Step 4: Replace `nearestVillager()` with the pure helper, passing `hero.position` and the ordered `villagers.map(({group}) => group.position)` coordinates.
- [ ] Step 5: In `updateInteractLabel()`, compute the nearest index once and use its `name` record for the generic resident label; leave all special NPC checks and their order unchanged.
- [ ] Step 6: In `interact()`, compute/use the nearest resident index only in the final generic-villager branch, preserving all preceding chapter-stage branches and fallback text.
- [ ] Step 7: Compare the old/new special-NPC priority, text and chapter progression blocks to confirm they are unchanged.

### Task 4: Exact-head verification and review

- [ ] Step 1: Run typecheck, all unit tests and production build.
- [ ] Step 2: Run pinned Playwright runtime, all required Chromium/WebKit shards and Character Gallery Visual Review.
- [ ] Step 3: Verify exact-head Cloudflare Preview.
- [ ] Step 4: Self-review Critical / Important / Minor and validate every factual review comment; resolve fixed threads.
- [ ] Step 5: Merge only if all exact-head checks pass, Preview is deployed for the same SHA, review threads are clear and the PR is mergeable; then verify post-merge main CI/production deployment.