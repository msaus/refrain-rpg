# Character Leon Fallback Model Boundary Implementation Plan

> **For agentic workers:** Execute inline with Superpowers TDD. Use GitHub MCP for repository changes; this environment has no working checkout/runtime, so exact-head CI is the verification gate.

**Goal:** Move Leon's canonical fallback model implementation into the Character feature folder without changing its contents or runtime behavior.

**Architecture:** Keep the fallback constructor private to the Character feature. The party model implementation imports it locally, while consumers continue to use the existing Character public entry point.

**Tech Stack:** TypeScript, Three.js, Vitest, existing architecture dependency-boundary tests.

**Spec:** `docs/superpowers/specs/2026-12-29-character-leon-fallback-boundary-design.md`

## Global Constraints

- Preserve canonical Leon design, mesh names, pivots, materials, proportions, geometry, and runtime output byte-for-byte.
- Do not alter GLBs, animations, normalization, grounding, gameplay transforms, or asset ownership.
- Do not move unrelated legacy models or shared Three.js infrastructure.
- Keep the helper internal; do not add public exports.
- Keep the PR Draft until exact-head CI and review gates are clear.

## Review Focus

- Any source, test, script, or E2E consumer still importing the old root path.
- Any hidden dependency on the helper being a public or root-level module.
- Any accidental content change during the file move.
- Any new Character public API export that exposes an internal constructor.
- Any change to party-model geometry or Leon's signature parts.

---

### Task 1: Enforce the internal Character import boundary (RED)

**Files**
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces**
- Consumes: `collectModuleReferences`, `resolveModule`, `gameRoot`.
- Produces: an assertion that `character/party-models.ts` resolves `./leon-v2-protagonist` to `character/leon-v2-protagonist.ts`.

- [ ] Add a test that reads `src/game/character/party-models.ts`, resolves its static module references, and requires the Leon fallback import to resolve inside `src/game/character/`.
- [ ] Run the architecture test in exact-head CI before moving the file.
- [ ] Confirm the expected failure is the missing local import (not a parser or setup error).

### Task 2: Move the implementation without changing it (GREEN)

**Files**
- Move: `src/game/leon-v2-protagonist.ts` to `src/game/character/leon-v2-protagonist.ts`
- Modify: `src/game/character/party-models.ts`

**Interfaces**
- Consumes: the new architecture assertion from Task 1.
- Produces: unchanged `createLeonV2Protagonist(): THREE.Group` implementation resolved locally by `party-models.ts`.

- [ ] Copy the source file to the Character folder byte-for-byte.
- [ ] Update the import to `./leon-v2-protagonist`.
- [ ] Remove the old root-level source path after verifying the new file contents are identical.
- [ ] Run the Character party-model tests, architecture tests, full unit suite, typecheck, and production build through exact-head CI.

### Task 3: Review and PR gate

- [ ] Inspect the complete diff and search the current source/test/script/E2E tree for the old path and constructor name.
- [ ] Confirm the helper remains internal and `src/game/character/index.ts` public exports are unchanged.
- [ ] Perform Superpowers code review; independently validate each finding.
- [ ] Create a Draft PR with `Closes #156` and `Refs #125`.
- [ ] Wait for exact-head CI, review, and Cloudflare Preview; do not merge until required gates pass.
- [ ] Do not claim local execution or physical iPhone Safari verification.

## Expected verification

- RED: architecture test fails because `party-models.ts` still resolves the fallback outside the Character feature.
- GREEN: architecture test passes with the implementation at `src/game/character/leon-v2-protagonist.ts`.
- Existing tests prove the seven party models and Leon's signature geometry are unchanged.
