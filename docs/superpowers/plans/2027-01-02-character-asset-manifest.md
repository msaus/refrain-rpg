# Character Asset Manifest Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move generated Character asset metadata behind the Character public entry point without changing asset classification or loading behavior.

**Architecture:** Keep the manifest generated from the existing asset inventory, but write it into `src/game/character/`. Export the generated arrays and predicates from the Character barrel and update the single application consumer to import through that boundary.

**Tech Stack:** TypeScript, Node.js ESM generator, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-character-asset-manifest-design.md`

## Global Constraints

- Preserve `leon`, `seria`, `rize`, `gran`, `asha`, `zelevan` as rigged IDs in the current order.
- Preserve `gear` as the static ID.
- Preserve `isStaticCharacterAsset` / `isBundledCharacterAsset` behavior.
- Keep source GLB paths under `public/assets/characters/`.
- Do not alter asset loading, GLB content, animation names, or fallback behavior.
- No compatibility export at the old root-level path; no new dependency.

## Review Focus

- If the generator runs, it writes only the Character-owned output path and its relative import resolves.
- The public Character API exposes both lists and both predicates without introducing a circular type import.
- Existing main runtime decisions for static vs rigged assets remain unchanged.
- No stale import or source reference uses the old root-level generated module.
- Asset IDs and list order remain stable.

---

### Task 1: Add the public Character manifest contract (RED)

**Files:**
- Modify: `src/game/character/index.test.ts`

**Interfaces:**
- Consumes: current Character public entry point and `PLAYABLE_CHARACTER_ORDER`.
- Produces: expected exports `RIGGED_CHARACTER_ASSETS`, `STATIC_CHARACTER_ASSETS`, `isStaticCharacterAsset`, and `isBundledCharacterAsset`.

- [ ] **Step 1: Add named imports from `./index` for the two arrays and two predicates.**
- [ ] **Step 2: Add a behavior test that keeps Leon in the rigged bundle, Gear in the static bundle, and verifies the static predicate distinguishes Gear from Leon.**
- [ ] **Step 3: Run exact-head CI on the test-only commit.**

Run: GitHub Actions CI for this PR HEAD.
Expected: unit test fails because the Character entry point does not yet export the four requested manifest symbols. No production source changes are present.

### Task 2: Move the generated manifest into Character (GREEN)

**Files:**
- Create: `src/game/character/assets.generated.ts`
- Modify: `scripts/generate-character-assets-manifest.mjs`
- Modify: `src/game/character/index.ts`
- Modify: `src/main.ts`
- Delete: `src/game/character-assets.generated.ts`

**Interfaces:**
- Consumes: `CharacterDesignId` from `./designs`; current generator inventory and asset paths.
- Produces: four public exports from `./character`; generated file at `src/game/character/assets.generated.ts`.

- [ ] **Step 1: Move the current generated module without changing its arrays or predicate bodies; change its type import to `./designs`.**
- [ ] **Step 2: Change the generator output path to `src/game/character/assets.generated.ts` and update the generated type import template to `./designs`.**
- [ ] **Step 3: Re-export `RIGGED_CHARACTER_ASSETS`, `STATIC_CHARACTER_ASSETS`, `isStaticCharacterAsset`, and `isBundledCharacterAsset` from `src/game/character/index.ts`.**
- [ ] **Step 4: Add the two predicates to the existing `./game/character` import in `src/main.ts` and remove the separate root-level manifest import.**
- [ ] **Step 5: Remove the old root-level generated source file.**
- [ ] **Step 6: Verify the new generated file and generator source agree; check all references to the old path are gone.**

Run: `npm run generate:character-manifest` in a complete repository checkout, then inspect the resulting diff.
Expected: generator writes `src/game/character/assets.generated.ts`; no `src/game/character-assets.generated.ts` is recreated. The generated IDs/order and predicates match the current values when the same asset files are present.

### Task 3: Full verification and review

**Files:**
- Verify: all files changed by Tasks 1–2.

- [ ] **Step 1: Run typecheck and the full Vitest suite.**
- [ ] **Step 2: Run character asset validation, GLTF validation, and production build.**
- [ ] **Step 3: Run exact-head Chromium/WebKit E2E, Character Gallery Visual Review, and Cloudflare Preview checks from CI.**
- [ ] **Step 4: Self-review Critical / Important / Minor findings and resolve valid review threads.**
- [ ] **Step 5: Keep Draft until exact-head CI is green, Preview is deployed for the same SHA, and no unresolved review threads remain.**
- [ ] **Step 6: Update Issue #125 with the new issue/PR and final verification evidence.**
