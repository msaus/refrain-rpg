# DDD / Feature-Boundary Migration Plan

Date: 2026-12-27
Status: Proposed; implementation not started
Design: `docs/superpowers/specs/2026-12-27-ddd-feature-boundaries-design.md`

## Guardrails
- Use a dedicated architecture branch, separate from the active character-gallery PR.
- Read repository instructions and current import graph before each migration slice.
- Use TDD for behavioral/boundary changes: write a test, observe intended failure, implement minimally, verify.
- Pure moves retain tests but still require typecheck, unit tests, and build.
- Do not change gameplay, assets, asset URLs, rendering, or Cloudflare configuration.
- Do not move all files in one big-bang change.
- Review each slice; batch commits after its review is clean.

## Phase 0 — Baseline and map
1. Inventory `src/game` modules, imports/exports, tests, and responsibilities.
2. Inspect `main.ts`; classify composition, presentation, application orchestration, domain, and infrastructure.
3. Produce a current dependency graph and ownership map for every file.
4. Record baseline `npm run typecheck`, `npm test`, `npm run build`, and relevant E2E results.
5. Record pre-existing failures separately.
Review focus: dynamic imports, cycles, generated asset manifests, public debug hooks, and tests tied to internal paths.

## Phase 1 — Establish boundaries
1. Add architecture documentation and dependency policy.
2. Identify pure domain modules and add import-boundary tests/checks using existing tooling where practical.
3. Introduce ports/types only where an actual dependency crosses a context boundary.
4. Avoid new dependencies unless necessary.
Tests: boundary tests reject Three.js/DOM/infrastructure imports from domain; existing unit tests remain intact.

## Phase 2 — Pure contexts
1. Move dialogue rules/tests to `contexts/dialogue/domain`.
2. Move pure battle calculations/data (ATB, battle system, AI, monster data) to `contexts/battle/domain`.
3. Add application layers only where actual use cases exist.
4. Update imports; use temporary compatibility exports only when required.
Tests: dialogue, battle, monster, state tests; typecheck; full unit suite.

## Phase 3 — Character and party
1. Separate character identity/design data and pure motion/placement rules from Three.js runtime.
2. Put GLTF loading, cloning, normalization adapters, animation mixer ownership, and resource disposal in character infrastructure.
3. Put party membership/following rules in party domain/application; rendering adapters remain separate.
4. Preserve canonical Leon, all seven existing assets, animation names, normalization, and fallback behavior.
Tests: character component/runtime, motion, bounds, party model, companion-follow, asset lifecycle; character asset inspection; glTF validation; gallery E2E.

## Phase 4 — World and scene
1. Separate world/terrain/prop definitions and pure placement rules from Three.js scene construction.
2. Move scene lifecycle, environment rendering, tree/model runtime, and disposal into infrastructure.
3. Keep generated asset manifests at one documented source of truth.
4. Preserve static paths and same-origin Cloudflare Workers delivery.
Tests: world/village/town props, tree runtime, scene lifecycle; asset inspection; build; relevant E2E.

## Phase 5 — Thin composition root
1. Extract app bootstrap and dependency composition from `main.ts`.
2. Move DOM event binding and UI panel ownership to presentation.
3. Move cross-context workflows into application coordinators using explicit interfaces.
4. Leave `main.ts` as a small entry point invoking bootstrap.
Tests: boot smoke, interaction E2E, full typecheck/unit/build, Chromium and WebKit E2E.

## Phase 6 — Review and cleanup
1. Search forbidden imports and cross-context deep imports.
2. Search cycles and dead compatibility exports.
3. Verify all design acceptance criteria.
4. Request independent code review; independently validate findings and fix valid issues.
5. Re-run required checks on final commit.
6. Commit/push reviewed batches; merge only with green required CI and mergeable PR.

## Review focus
- Domain purity: no Three.js, DOM, GLTF loader, or browser runtime imports.
- Context isolation: no reaching into another context's internal folders.
- Character lifecycle: no duplicate loaders/disposers or grounding/normalization regressions.
- Generated files: generation/validation still target authoritative assets.
- Browser compatibility: iPhone Safari/WebKit behavior and performance unchanged.
- Runtime contracts: debug hooks and E2E selectors remain stable or are migrated with tests.

## Execution order
Dialogue and pure battle are expected to be lowest risk, subject to the Phase 0 import graph. Character and world runtime follow. `main.ts` extraction is last because it coordinates many systems.

## Definition of done
All design acceptance criteria met, no valid review findings remain, fresh local verification and required CI pass. This structural migration should not alter visuals; any unavoidable visual difference requires separate user preview acceptance.
