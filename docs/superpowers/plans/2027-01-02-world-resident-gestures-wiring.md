# World Residents Idle Gesture Wiring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Route profession-specific resident arm offsets through the existing World Residents helper instead of duplicating the formulas in `main.ts`.

**Architecture:** Reuse `calculateVillageResidentArmGesture` from the World public entry. Keep the animation loop and every Three.js arm/leg mutation in `main.ts`; change only the calculation owner and call site.

**Tech Stack:** TypeScript, Vitest, Three.js, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-world-resident-gestures-design.md`

## Global Constraints

- Preserve the seven profession branches, both arm-side formulas, neutral fallback, phase offsets and `time * 2.2` coefficient exactly.
- Use the existing `villagers.forEach((person, index) => ...)` index; this is the same array position as the prior `villagers.indexOf(person)`.
- Keep base idle offsets, patrol positions, arm and leg rotations, animation timing, mixers and lifecycle in `main.ts`.
- Add no new dependency, class, service or generic animation framework.
- Do not combine unrelated composition-root changes.

## Review Focus

- The protagonist/resident index 0 remains neutral.
- Each profession index 1–7 maps to the same authored offset and arm side.
- `phase` and frame `time` are passed without scaling or substitution.
- Existing base arm X offset and arm Z base rotation remain outside the helper.
- The main animation loop still updates arms and legs exactly once per frame.

---

### Task 1: Reconfirm the existing RED/GREEN contract

**Files:**
- Verify: `src/game/world/residents/gestures.test.ts`
- Verify: `src/game/world/residents/index.ts`
- Verify: `src/game/world/index.ts`

- [ ] Confirm tests pin seven profession branches, both arm sides, time/phase behavior and neutral fallback.
- [ ] Confirm the helper is available through the public World entry.
- [ ] Reuse the existing RED/GREEN test history from PR #358; do not add a redundant source-text test.

### Task 2: Wire the animation-loop call site

**Files:**
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `calculateVillageResidentArmGesture({ index, armIndex, phase, time })` from `./game/world`.
- Retains: `villagers.forEach((person, index) => ...)`, the existing base gesture, and Three.js mutation.

- [ ] Import `calculateVillageResidentArmGesture` from the World public entry.
- [ ] Remove the local `personIndexGesture` function and its duplicate formulae.
- [ ] Replace only the old calculation call with the helper, passing `index`, `armIndex`, `person.phase` and `time`.
- [ ] Run the focused gesture tests, full unit suite, typecheck and production build through exact-HEAD CI.
- [ ] Verify same-HEAD Cloudflare Preview, review threads and mergeability before merge.
- [ ] Update Issue #375 with implementation and verification evidence.
