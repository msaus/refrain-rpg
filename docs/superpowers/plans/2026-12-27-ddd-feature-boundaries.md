# Feature-Oriented Architecture Migration Plan

Date: 2026-12-27
Status: In progress; PR #114 gate satisfied. Phase 0 source/import/resource-ownership inventory is complete; the exact-main Chromium baseline and minimum Safari version remain open. Dialogue was moved in PR #127 before Phase 1 boundary checks; no further production modules may move until Phase 1 is verified and merged.
Tracking issue: #125 — https://github.com/msaus/refrain-rpg/issues/125
Design: `docs/superpowers/specs/2026-12-27-ddd-feature-boundaries-design.md`
Phase 0 inventory: `docs/superpowers/reports/2026-12-28-ddd-phase0-inventory.md`

## Global guardrails

- Do not start application-code migration until PR #114 is confirmed merged into `main`.
- Keep this work on a dedicated architecture branch, separate from PR #114 and any character/asset feature work.
- Follow Issue #124: do not equate technical folders with DDD Bounded Contexts; do not invent Entities, Repositories, Aggregates, Events, or layers without demonstrated need.
- Read repository instructions and current source before each migration slice.
- TDD for new boundary behavior and automated dependency rules. For pure file moves, preserve tests and verify import graph plus full typecheck/unit/build.
- Preserve gameplay, character appearance/assets/animations, model normalization/grounding, world placements, asset paths, save behavior, Cloudflare Workers static delivery, debug hooks, and E2E selectors.
- No R2 migration, asset regeneration, framework/ECS rewrite, or dependencies solely for folder symmetry.
- Keep CSS/Tailwind adoption separate from game runtime moves. Tailwind v4 is conditional on confirming Safari 16.4+ as the supported minimum; otherwise evaluate v3.4.
- Do not push intermediate changes before a cohesive slice has passed review. Batch reviewed commits.

## Phase 0 — Start gate and baseline

1. [x] Confirm PR #114 is merged into `main`; merge commit: `5a0878744e07e8f449d8b4be9d4495f5ed5b5486`.
2. [x] Integrate updated `main` into the dedicated architecture branch `docs/ddd-feature-boundaries` while preserving its four existing documentation commits.
3. [x] Check root `AGENTS.md` / `CLAUDE.md` (both absent) and read `docs/AI_OUTPUT_VERIFICATION.md`, package scripts, TypeScript/Vitest/Playwright configuration.
4. [x] Inventory all 26 production `src/game` TypeScript modules and 22 colocated tests; inspect direct static imports and scan all 62 TypeScript/JavaScript files under `src/`, `scripts/`, and `e2e/` for dynamic imports and `require()` calls. No executable dynamic import or `require()` call was found; matches in the boundary test are string fixtures.
5. [x] Produce a preliminary responsibility classification. Revisit only where the remaining call-graph / ownership audit changes a decision.
6. [x] Complete the static dependency map and resource-ownership audit, including test-only edges, generated-manifest consumer, GLTF template/instance leases, Skeletons, animation mixers, cloned character resources, scene-scoped cleanup order, ImageBitmap closure, and late async completion.
7. [ ] Complete a fresh baseline with required CI checks. The exact-main run had Chromium E2E cancelled. PR #127 head `5f303c14fd16c30e116c7415c493d082f00a7dd7` has typecheck, 222 unit tests, asset inspection, glTF validation, and production build successful; Chromium and WebKit E2E remain in progress. No local repository commands were run in this session.
8. [ ] Confirm the supported minimum iOS/Safari version from product requirements before choosing any Tailwind major version.

Deliverable: source responsibility map, static dependency graph, dynamic-import scan, and resource-ownership audit. Phase 0 remains open only for the full exact-main CI baseline and Safari support decision (the latter gates Tailwind, not feature moves). The Dialogue source and test have already moved on PR #127; this is a sequencing deviation because Phase 1 dependency checks were not in place first. Record it transparently and do not move another production module until Phase 1 is verified and merged.

## Phase 1 — Architecture boundaries and checks

The initial boundary guard implementation and regression tests are included in PR #127. The static dependency and ownership audit is now complete. The guard checks pure-module imports, browser/runtime globals, Node built-ins and subpaths, statically analyzable imports, Dialogue public-entrypoint usage, and production-source cycles. Treat Phase 1 as pending until the latest-head Chromium/WebKit E2E and review gate are green; do not migrate another production module in this PR.

1. Finish the outstanding Phase 0 graph and agree concrete folder destinations from observed ownership; treat the design tree as illustrative.
2. Define small public module entry points only where cross-feature consumers need them.
3. Add automated dependency checks using existing tooling where practical:
   - pure domain modules cannot import Three.js, DOM, GLTF loaders, or infrastructure;
   - no forbidden deep imports across feature boundaries;
   - no new circular dependencies.
4. Add no placeholder layers or abstractions.
5. Document ownership rules for shared assets and scene resources.

Tests: add the boundary guard test-first; prove it rejects a deliberately forbidden dependency (RED), then passes against the correctly scoped current source (GREEN). Also verify relative-import resolution and absence of new cycles. Existing suite must remain green.

## Phase 2 — Lowest-risk pure rules

Subject to Phase 0 graph, migrate cohesive pure logic and its tests:
1. Dialogue progression/session rules — moved to `src/game/dialogue/` in PR #127; do not repeat this move. Merge only after full CI and review.
2. Battle calculations, ATB, enemy intent/AI, and monster data — next candidate only after Phase 1 boundary checks are merged.
3. Game state/serialization only after determining whether it belongs to a distinct game-state feature or app-level state.
4. Keep a feature-local structure if a separate layer provides no value.

Tests: dialogue, battle, ATB, monster, state/serialization; typecheck; full unit suite.

## Phase 3 — Character and party boundaries

1. Separate character identity/design metadata and genuinely pure rules from Three.js runtime.
2. Keep character rendering adapters close to character when they are feature-specific; move only truly shared Three.js/GLTF infrastructure to shared technical folders.
3. Preserve the existing character asset loader, clone, normalization, animation mixer, fallback, and disposal ownership contracts; do not create a second asset manager or duplicate runtime.
4. Separate party membership/follow behavior only where it is actual game logic; keep visual actor composition out of Domain.
5. Preserve canonical Leon and all seven current character assets, animation names, proportions, grounding, and gallery/debug behavior.

Tests: character component/runtime, motion, bounds, party models, companion follow, asset lifecycle, character asset inspection, glTF validation, gallery E2E.

## Phase 4 — World and scene boundaries

1. Classify world/terrain/prop modules as data/definitions, pure placement rules, scene presentation, or technical asset runtime.
2. Keep decorative meshes and prefabs as presentation assets, not Domain Entities.
3. Keep Three.js scene lifecycle and GPU resource ownership with their actual technical owner.
4. Preserve world placements, collisions, lighting, materials, asset manifests, and same-origin Workers static delivery.

Tests: world/village/town props, tree runtime, scene lifecycle, asset validators, build, relevant E2E.

## Phase 5 — UI and composition extraction

1. Separate DOM panel ownership, UI state presentation, and input binding from game rules.
2. Extract bootstrap and concrete dependency wiring into `app/bootstrap` and `app/composition` only as needed.
3. Move cross-feature workflows into application coordinators only when a real use case spans features.
4. Reduce `main.ts` to an entry point invoking bootstrap; do not force an arbitrary line-count target.
5. Keep public debug hooks and test selectors stable or migrate them with explicit tests.

Tests: boot smoke, interaction E2E, typecheck, unit suite, build, Chromium and WebKit E2E.

## Phase 6 — CSS and Tailwind (separate slice)

1. Confirm Safari/iOS support baseline and select Tailwind v4 + official Vite plugin for Safari 16.4+, or evaluate v3.4 if older Safari is required.
2. Add Tailwind without changing current UI appearance; define only existing design tokens.
3. Convert one low-risk UI surface (e.g. status/HUD layout) and compare before/after screenshots.
4. Keep complex gradients, pseudo-elements, keyframes, canvas layering, touch-specific rules, and game effects in regular CSS where clearer.
5. Measure production CSS output and verify iPhone viewport/safe-area behavior.
6. Expand only after visual and E2E verification.

This phase may be deferred if Tailwind does not materially improve maintainability relative to its added toolchain.

## Phase 7 — Review, verification, and delivery

1. Search all forbidden imports, deep imports, cycles, dead exports, and unused abstractions.
2. Verify all design acceptance criteria and compare visual/runtime contracts against baseline.
3. Perform a separate whole-branch Superpowers code review. Independently validate each finding against source, tests, and design.
4. Fix valid Critical/Important findings test-first; re-run the affected and full required suites.
5. Record Minor findings without silently expanding scope.
6. Run fresh typecheck, unit, asset validators, production build, relevant Chromium/WebKit E2E, and required CI.
7. Commit and push only after a cohesive reviewed batch is clean. Merge only when required CI is green and PR is mergeable.

## Review focus

- Is each folder a real ownership boundary, or just a cosmetic grouping?
- Are Bounded Contexts supported by distinct domain language and rules?
- Were unnecessary Entities/Repositories/Aggregates/Events/ports avoided?
- Are domain rules independent of Three.js, DOM, loaders, and browser APIs?
- Are GLB template, instance, Skeleton, animation, Geometry, Material, Texture, and scene lifetimes still correct?
- Can async loads completing after scene teardown leak or reattach resources?
- Are character appearance, canonical Leon, animations, grounding, fallback, and iPhone Safari behavior unchanged?
- Are world assets still served from the repository/Workers static assets without R2?
- Are debug hooks, save behavior, and E2E selectors preserved?
- Does Tailwind match the supported Safari baseline and improve UI maintainability without a visual regression?

## Definition of done

- Source responsibility map and dependency rules are documented.
- No artificial DDD structures or new dependency cycles are introduced.
- Automated boundary checks enforce the intended dependency direction.
- `main.ts` delegates startup/composition and no longer owns unrelated feature implementation.
- Existing game behavior, visual presentation, character and asset lifecycle contracts, save/debug/E2E/Cloudflare behavior remain intact.
- Any Tailwind adoption is incremental and proven safe on the supported browser baseline; otherwise it remains deferred with rationale.
- Required local verification and CI pass; no valid unresolved Critical/Important review findings remain.
- The final report distinguishes local tests, CI, preview deployment, and real-device iPhone verification accurately.
