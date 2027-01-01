# Character Gallery Control Binding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract character-gallery click listener registration from `src/main.ts` into a typed, disposable UI binding without changing behavior.

**Architecture:** The existing composition root remains the only owner of gallery DOM queries and supplies resolved control elements. A small UI module registers click listeners and delegates all decisions through injected callbacks; `main.ts` continues to own game state, camera, visibility, and focus behavior.

**Tech Stack:** TypeScript, Vitest, existing GitHub Actions CI, Three.js runtime (unchanged).

**Spec:** `docs/superpowers/specs/2027-01-01-character-gallery-control-binding-design.md`

## Global Constraints

- Preserve current gallery interaction behavior and callback order.
- The binding module must not import Three.js or game state.
- Do not add selectors or re-query the DOM in the binding module.
- Return an idempotent disposer that removes every registered listener.
- Use test-first RED/GREEN cycles; do not write production code before the relevant test has failed.
- Do not claim local commands or physical iPhone Safari checks were run; use exact-head GitHub Actions evidence.

## Review Focus

- Empty button groups: binding registers no listeners and disposal remains safe.
- Multiple buttons in one group: each click delegates its own configured value.
- Disposal called repeatedly: no exception and no listener remains active.
- Callback exceptions: the binding does not swallow or transform callback errors.
- Composition lookup failures: open/close controls are required and missing elements fail descriptively.

---

### Task 1: Typed control binding and listener lifecycle

**Files:**
- Create: `src/ui/character-gallery/controls.ts`
- Modify: `src/ui/character-gallery/controls.test.ts`

**Interfaces:**
- Export `CharacterGalleryControlButton` as the minimal click-listener target type.
- Export `CharacterGalleryControlElements` with readonly `characterButtons`, `viewButtons`, and `motionButtons` arrays plus `openButton` and `closeButton`.
- Export `CharacterGalleryControlActions` with `selectCharacter(characterId: string)`, `selectView(view: string)`, `selectMotion(motion: string)`, `openGallery()`, and `closeGallery()`.
- Export `bindCharacterGalleryControls(elements, actions): { dispose(): void }`.

- [x] **Step 1: Write the failing tests** — already committed in `controls.test.ts`. The two tests assert exact values for all five callbacks and that repeated disposal prevents every callback from firing.
- [x] **Step 2: Verify RED** — GitHub Actions run `53100590853`, job `164432554585`, failed typecheck with the expected `TS2307 Cannot find module './controls'` at `controls.test.ts:2`. This proves the missing production module is the cause.
- [x] **Step 3: Implement the minimal binding** — attach one click listener per supplied element, delegate its configured value, and retain each target/listener pair for disposal. Make disposal idempotent.
- [x] **Step 4: Verify GREEN** — exact-head CI run `53102886930` at `65be96d89899dc4b64b6fb905a54cf6ca029c88e` passed typecheck, unit tests, and production build.

### Task 2: Extend the composition boundary and wire the runtime

**Files:**
- Modify: `src/app/composition/create-character-gallery-ui.ts`
- Modify: `src/app/composition/create-character-gallery-ui.test.ts`
- Modify: `src/main.ts`
- Modify: `src/ui/character-gallery/index.ts` (only if public exports are needed)

**Interfaces:**
- Extend the composition result with required `openButton` and `closeButton` elements resolved using `#character-gallery-toggle` and `#character-gallery-close`.
- Keep the existing panel presentation element contract unchanged.
- In `main.ts`, pass the already-resolved character/view/motion buttons and open/close buttons to `bindCharacterGalleryControls`.
- Keep existing handler bodies as injected actions; preserve the current view handler sequence (`galleryView` assignment, `updateGalleryStatus()`, `updateGalleryCamera()`).
- Register `dispose` with `worldLifecycle` using the existing lifecycle API.

- [x] **Step 1: Add composition tests** — assert the open and close selectors are queried exactly once and returned elements are the exact supplied references; assert missing required open/close elements throw descriptive errors.
- [x] **Step 2: Verify RED** — run `53100947270` failed the expected missing `openButton` / `closeButton` composition contract assertions before the composition implementation was extended.
- [x] **Step 3: Extend composition** — resolve the two required buttons at the existing composition boundary without introducing selectors elsewhere.
- [x] **Step 4: Verify composition tests** — exact-head CI run `53102886930` passed the composition tests as part of the complete Vitest suite.
- [x] **Step 5: Replace inline listeners in `main.ts`** — remove the five inline listener-registration blocks and wire the binding callbacks to the existing game-owned functions.
- [x] **Step 6: Register disposal** — add the binding disposer to the established `worldLifecycle` cleanup path.
- [x] **Step 7: Verify integration** — static inspection confirmed no migrated inline gallery listener registrations remain in `main.ts`; gallery state, camera, and focus behavior remain in the runtime. Exact-head CI passed.

### Task 3: Full verification and review

**Files:**
- Review all changed files in the PR; do not expand scope beyond Issue #260.

- [x] **Step 1: Run project verification through CI** — exact-head run `53102886930` passed TypeScript typecheck, all Vitest tests, and production build.
- [x] **Step 2: Run browser regressions** — all Chromium desktop groups and all WebKit mobile groups passed in run `53102886930`.
- [x] **Step 3: Self-review** — inspected the complete PR diff; validated lifecycle disposal, public barrel imports, single DOM lookup/focus reference, type safety, and scope. No Critical issues found.
- [x] **Step 4: Review comments** — validated and fixed all three findings; exact-head CI passed. Corresponding GitHub threads resolved.
- [ ] **Step 5: Merge gate** — merge only when all required CI checks are green, the PR is mergeable, all review threads are resolved, and the head SHA is unchanged. Physical iPhone Safari remains a separately reported manual check.
