# House Interior Session Feature Boundary Implementation Plan

> **For agentic workers:** Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion workflows.

**Goal:** Group the existing house-interior transition policy and tests behind a public application-world feature entry point without changing behavior.

**Architecture:** `app/world/house-interior-session` owns only the application session transition decision. `main.ts` retains world-coordinate conversion, house selection, Three.js groups, visibility, collisions, user messaging, and disposal.

**Tech Stack:** TypeScript, Vitest, existing architecture dependency-boundary helpers, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-house-interior-session-feature-design.md`

## Global constraints

- Preserve strict entry and exit comparisons and transition result shapes.
- Do not move geometry, Three.js objects, collision/resource lifecycle, messages, or scene visibility.
- No new dependencies, repositories, entities, managers, or extra layers.
- Link all work to Issue #313 and its implementation PR.
- PR #315 has merged. This PR now owns the House Interior Session public-entry assertion in `src/architecture/dependency-boundaries.test.ts`; keep that assertion scoped to this feature and avoid unrelated changes to the shared file.

## Task 1 — Public boundary contract (TDD RED)

Files:
- `src/app/world/house-interior-session.test.ts`

Steps:
1. Change the focused test import from `./house-interior-session` to `./index`.
2. Keep the root-level production implementation unchanged and do not create the folder barrel.
3. Push the test-only checkpoint and confirm the expected TS2307 missing `./index`.
4. Record the RED evidence before moving production source.

## Task 2 — Move the existing module/test (GREEN)

Files:
- Move `src/app/world/house-interior-session.ts` → `src/app/world/house-interior-session/house-interior-session.ts`
- Move `src/app/world/house-interior-session.test.ts` → `src/app/world/house-interior-session/house-interior-session.test.ts`
- Add `src/app/world/house-interior-session/index.ts`
- Keep the `main.ts` import specifier `./app/world/house-interior-session` unchanged; after deleting the root-level `.ts` file, TypeScript resolves that path to `src/app/world/house-interior-session/index.ts`.

Steps:
1. Move the existing implementation and tests unchanged and preserve their original blob SHAs.
2. Add a narrow barrel exporting the resolver and three existing types.
3. Delete both old root-level files and verify Git recognizes them as 100% similarity renames.
4. Do not change main's import specifier; keep all call-site values and transition handling unchanged.
5. Verify the public entrypoint contract is GREEN.

## Task 3 — Integration and review

1. Search all old module paths and all consumers.
2. Verify the original transition suite unchanged (5 cases) and validate the post-#315 architecture boundary assertion already added to the shared test.
3. Verify typecheck, complete unit tests, production build, Chromium Desktop, WebKit Mobile, and visual review.
4. Confirm Cloudflare Preview is deployed for exact final HEAD.
5. Self-review Critical / Important / Minor; validate comments and resolve all valid threads.
6. Merge only with exact-head CI green, deployed preview, mergeable PR, and zero unresolved review threads.
7. Update Issue #313 and parent Issue #125 with the exact verification evidence.

## Completion criteria

- A single public House Interior Session entry point exists.
- Main imports through that public entry point.
- Transition semantics and scene/lifecycle ownership are unchanged.
- Original implementation and tests are pure renames where Git can verify content identity.
- Required CI and review gates pass.


## TDD and implementation progress (2027-01-01)

- Test-only RED checkpoint HEAD: `25348c3e10e58aebe23b7c02b46a574cc3d11445`, run #53151619482.
- Exact failure: `TS2307: Cannot find module './index'` at `src/app/world/house-interior-session/house-interior-session.test.ts:2`. The new test intentionally targeted the not-yet-created public entry point; this was the expected RED.
- Production implementation and test have now moved under `src/app/world/house-interior-session/`; a public `index.ts` exports the existing resolver and three public types.
- Original and moved implementation Git blob SHA: `1452f191a3194f0f7d2a2207dcc17d82c1e9c3cc` (unchanged).
- Original focused test blob: `3299cf72c308184530b6bcf9a4f1c32f9572ecdb`; moved test blob: `574820325279eb1a3f97e68ac89c357e9e5fc24b`. Only the import changed from `./house-interior-session` to `./index`.
- GitHub compare identifies both implementation and test as renames. The old root-level implementation/test paths are deleted; the new directory contains implementation, test, and barrel.
- `main.ts` import specifier remains unchanged: `./app/world/house-interior-session`. With the old root module removed, module resolution selects the same-named directory's `index.ts`.
- Historical note: the initial parallel plan deferred the shared architecture test while PR #315 owned that file. PR #315 later merged, after which this branch added the House Interior Session entry to `featureEntrypoints` and a regression test for the unchanged main import.
- Full exact-head CI after the move is pending; no GREEN claim is made yet.


## Post-#315 architecture guard (2027-01-01)

- PR #315 merged to main at `f4c24ba016dd0b935740498d4fb86176b91a1d49`; the House Interior branch was updated with that main commit.
- Added `src/app/world/house-interior-session` to the architecture `featureEntrypoints` and added a regression test ensuring the unchanged `main.ts` import resolves to `src/app/world/house-interior-session/index.ts`, not the implementation module.
- This is a post-move regression contract. The original TDD RED (TS2307 missing `./index`) remains the only RED checkpoint.
- The exact-head Actions run must validate this architecture assertion before merge; do not use an earlier pre-assertion run as evidence.
