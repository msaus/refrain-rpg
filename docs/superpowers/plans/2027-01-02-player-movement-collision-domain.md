# Player Movement Collision Domain Policy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract axis-separated X/Z player collision resolution into World Collision without changing movement behavior.

**Architecture:** Add a pure resolver beside the existing circle-overlap query. The application composition root continues to own input, movement calculation, GameState, Three.js transforms, animation and diagnostics.

**Tech Stack:** TypeScript, Vitest, existing World Collision feature.

**Spec:** `docs/superpowers/specs/2027-01-02-player-movement-collision-domain-design.md`

## Global Constraints

- Preserve X-first then Z-second collision evaluation.
- Evaluate Z using the accepted X coordinate.
- Preserve strict tangency behavior from `isPlayerBlockedByCircles`.
- Keep Three.js/browser/runtime concerns in `src/main.ts`.
- Use only public World/Collision entry points outside the feature.
- TDD is mandatory: observe RED before production implementation.

## Review Focus

- X blocked and Z free must allow Z movement.
- X free and Z blocked must allow X movement.
- Both axes blocked must retain the current position.
- Z collision must use accepted X after the first check.
- Empty obstacles must accept the proposed position unchanged.

---

### Task 1: Define the collision resolution contract (RED)

**Files:**
- Create: `src/game/world/collision/movement-resolution.test.ts`
- Modify: `src/game/world/collision/index.ts` only after RED
- Modify: `src/game/world/index.ts` only after RED

**Interfaces:**
- Desired function: `resolvePlayerMovementCollision(currentPosition, proposedPosition, obstacles)`.
- Result: `{ position: { x: number; z: number }; blockedX: boolean; blockedZ: boolean }`.

- [ ] Write tests importing the resolver from `./index` for: no obstacles; X blocked/Z free; X free/Z blocked; both blocked; and Z evaluated using accepted X.
- [ ] Run `npm test -- src/game/world/collision/movement-resolution.test.ts`.
- [ ] Confirm RED is specifically the missing resolver export, not a test setup or type error.

### Task 2: Implement the pure resolver (GREEN)

**Files:**
- Create: `src/game/world/collision/movement-resolution.ts`
- Modify: `src/game/world/collision/index.ts`
- Modify: `src/game/world/index.ts`
- Test: `src/game/world/collision/movement-resolution.test.ts`

**Interfaces:**
- `CollisionPosition`: readonly numeric `x` and `z`.
- `PlayerMovementCollisionResolution`: resolved `position`, `blockedX`, `blockedZ`.
- `resolvePlayerMovementCollision(currentPosition: CollisionPosition, proposedPosition: CollisionPosition, obstacles: readonly CollisionCircle[]): PlayerMovementCollisionResolution`.
- Use `CollisionPosition` rather than `WorldPosition` because Buildings already exports a distinct `WorldPosition` type.

- [ ] Implement X check at `(proposed.x, current.z)`.
- [ ] Accept proposed X only when unblocked.
- [ ] Implement Z check at `(acceptedX, proposed.z)`.
- [ ] Accept proposed Z only when unblocked.
- [ ] Export the resolver and public types from Collision and World.
- [ ] Run the focused test and confirm GREEN.

### Task 3: Integrate at the composition root

**Files:**
- Modify: `src/main.ts`
- Test: existing collision resolver tests and architecture tests.

- [ ] Import `resolvePlayerMovementCollision` through `./game/world`.
- [ ] Replace only the inline blockedX/nextX/blockedZ/nextZ decision with the resolver result.
- [ ] Preserve the existing debug fields, movement status, state update and hero transform behavior.
- [ ] Run focused collision and architecture tests.

### Task 4: Verify and review

- [ ] Run the full unit suite, typecheck and production build.
- [ ] Run architecture checks and exact-head GitHub Actions.
- [ ] Verify same-head Cloudflare Preview.
- [ ] Inspect the full diff and review Critical / Important / Minor.
- [ ] Validate all PR comments; fix genuine findings and resolve their threads.
- [ ] Keep the PR draft until all required checks pass and review gates are clear.
- [ ] Create PR with `Closes #402` and include the design/plan paths and RED evidence.
