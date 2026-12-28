# Turborepo and Vercel Remote Cache Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for completed work.

**Goal:** Add Turborepo and Vercel Remote Cache to `refrain-rpg` while preserving the current GitHub Actions checks and Cloudflare deployment.

**Architecture:** Keep the repository as a single-package npm project. Use Turborepo to orchestrate and cache typecheck, unit tests, Basis transcoder copy, and the Vite bundle; keep asset validation and E2E uncached and always executed. Use Vercel OIDC for short-lived remote-cache credentials.

**Tech Stack:** Node.js 24.22.1, npm 10.9.2, Turborepo 2.11.7, Vercel Remote Cache, GitHub Actions, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-turborepo-vercel-cache-design.md`

## Global Constraints

- Keep GitHub as source control and GitHub Actions as CI.
- Keep Cloudflare Workers as the deployment/static-asset platform; do not introduce Vercel deployment hosting or R2.
- Do not create npm workspaces or restructure application folders.
- Preserve `npm run build` and `npm run validate:precommit` behavior.
- Keep the existing Node.js and npm versions.
- Use OIDC; do not add a long-lived Vercel PAT.
- Do not cache asset inspection/validation or E2E tasks.
- Remote cache writes are allowed only on pushes to `main`; same-repository PRs are remote-read-only; fork PRs use local cache only.
- Do not claim remote-cache success until a separate CI run demonstrates a remote cache hit.

## Review Focus

- **Basis transcoder dependency:** `build:bundle` must restore or regenerate `public/basis/**` before Vite bundles the app.
- **Asset validation:** character and glTF validators must execute on every applicable CI run even when all Turborepo tasks hit cache.
- **Cache poisoning:** PR workflows must not upload remote artifacts; fork PRs must not receive Vercel credentials.
- **TypeScript incremental state:** cache task results without relying on ignored `node_modules` files being restored.
- **Environment/log leakage:** no secrets or environment-specific outputs may be included in remote cache artifacts or logs.

---

### Task 1: Add Turborepo dependency and task configuration

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `turbo.json`
- Modify: `.gitignore`

**Interfaces:**
- Root scripts: existing `typecheck`, `test`, `copy:basis`; add `build:bundle` as `vite build`.
- Turborepo tasks: `typecheck`, `test`, `copy:basis`, `build:bundle`.
- `build:bundle` depends on `copy:basis`; outputs are `dist/**` and `public/basis/**` for their respective tasks.

- [x] **Step 1: Pin Turborepo**
  - Add exact dev dependency `turbo@2.11.7`.
  - Regenerate `package-lock.json` with npm 10.9.2; do not hand-edit lockfile metadata.
- [x] **Step 2: Configure tasks**
  - Cache `typecheck` and `test` results/logs without declaring ignored `node_modules` files as outputs.
  - Cache `copy:basis` output `public/basis/**`.
  - Configure `build:bundle` to depend on `copy:basis` and cache `dist/**`.
  - Add `.turbo` to `.gitignore`.
- [ ] **Step 3: Verify configuration**
  - Run `npx turbo run typecheck test build:bundle --dry`.
  - Confirm the task graph includes the Basis copy before the bundle and does not include validation/E2E tasks.

### Task 2: Integrate Vercel Remote Cache into GitHub Actions

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Repository variable: `TURBO_TEAM` (Vercel team slug).
- GitHub Actions OIDC permission: `id-token: write` only on the verification job.
- Setup action: `vercel/setup-turborepo-remote-cache-action@v1.1.0`.

- [x] **Step 1: Configure OIDC**
  - Add Vercel Remote Cache OIDC setup to the verification job.
  - Require `TURBO_TEAM` for trusted same-repository PRs and main pushes.
  - Do not request OIDC credentials for fork PRs.
- [x] **Step 2: Set cache permissions**
  - On pushes to `main`, invoke Turborepo with `--cache=local:rw,remote:rw`.
  - On same-repository pull requests, invoke it with `--cache=local:rw,remote:r`.
  - On fork pull requests, invoke it with `--cache=local:rw` and do not run the Vercel OIDC setup action.
- [x] **Step 3: Split cached and always-run checks**
  - Always run `npm run inspect:character-assets`, `npm run validate:character-assets`, and `npm run validate:gltf`.
  - Run `turbo run typecheck test build:bundle` for cacheable work.
  - Keep WebKit mobile and Chromium desktop E2E uncached. Chromium runs as two Playwright shards, with one worker per runner to avoid concurrent WebGL initialization pressure; WebKit remains a single mobile job.
  - Retain npm and Playwright browser caches.
- [ ] **Step 4: Verify workflow**
  - Confirm CI's change detector runs the core verification when `package.json`, `package-lock.json`, `turbo.json`, or workflow files change.
  - Confirm both E2E projects remain triggered for application/dependency changes, and workflow-file changes trigger E2E so matrix edits are actually exercised.

### Task 3: Validate and review

**Files:**
- Review all files changed by Tasks 1–2.
- Update this plan with observed results.

- [ ] **Step 1: Run local verification where possible**
  - `npm ci`
  - `npm run typecheck`
  - `npm test`
  - `npm run inspect:character-assets`
  - `npm run validate:character-assets`
  - `npm run validate:gltf`
  - `npm run build`
  - `npx turbo run typecheck test build:bundle`
- [ ] **Step 2: Run CI**
  - Require typecheck, unit tests, asset inspection, character asset validation, glTF validation, production bundle, WebKit mobile E2E, and Chromium desktop E2E to succeed.
  - Verify all results belong to the exact PR head SHA.
- [ ] **Step 3: Verify remote cache**
  - Confirm the OIDC setup step succeeds and the Turborepo log reports remote caching enabled.
  - Confirm a subsequent, separate Actions run reports remote cache hits.
  - Record cache hit/miss counts and elapsed time; do not claim a speedup without a before/after comparison.
- [ ] **Step 4: Review**
  - Inspect the complete branch diff and dependency/lockfile changes.
  - Independently validate review findings; resolve all valid Critical/Important issues.
  - Run the final verification suite after any fixes.
  - Create a Draft PR; mark ready only after verification. Merge only when all required checks succeed and the head SHA is unchanged.

## Current Status (2026-12-28)

- Turborepo 2.11.7 is pinned in `package.json`; npm 10.9.2 generated the matching lockfile in GitHub Actions.
- `turbo.json`, the bundle-only script, Vercel OIDC setup, cache permissions, and uncached validation/E2E flow are implemented on the PR branch.
- GitHub Actions repository variable `TURBO_TEAM=ms-615b` is confirmed present in the workflow environment. The Vercel OIDC setup action succeeded and Turbo printed `Remote caching enabled` on PR #126 run [#52201491671](https://github.com/msaus/refrain-rpg/actions/runs/52201491671). Four tasks reported cache misses on this first remote-cache read; no remote cache hit has yet been observed.
- That run's Typecheck/unit/build job and WebKit mobile E2E passed. Chromium desktop was cancelled at the configured 20-minute job timeout after 20 of 24 tests had passed; the job log shows no test failure before cancellation.
- The workflow now splits Chromium into two Playwright shards while keeping one worker per runner, keeps WebKit as one job, gives shard artifacts unique names, and ensures workflow-file changes trigger E2E.
- The temporary lockfile-generation workflow was removed from the final branch tree.
- Exact-head CI for the sharded workflow, a separate remote-cache hit, final review, and full merge readiness are still pending.

## Execution Notes

- Configuration/dependency setup is an explicit exception to test-first behavior; correctness is established by the actual package manager lockfile generation, Turborepo task logs, workflow parsing/execution, and full CI checks.
- Ruling (2026-12-28): the plan's original instruction to leave E2E jobs unchanged is superseded at the job scheduling level only. The observed Chromium suite exceeded its 20-minute serial-job budget with 20/24 tests completed and no test failure. Two test-level shards preserve every assertion and one-worker WebGL isolation per runner while reducing wall time. Cost if wrong: extra concurrent runner usage and possible cross-test/shared-resource assumptions; each Playwright test uses an isolated page context and the suite already declares `fullyParallel: true`, but exact-head CI must verify this.
- The current execution environment has GitHub repository APIs but no network-enabled project shell. Do not claim local commands were run. Use GitHub Actions for executable verification and state this limitation.
- Vercel's OIDC policy and GitHub repository variable are account-level setup steps. If they are not already configured for `msaus/refrain-rpg`, pause before claiming remote cache is active and ask the user to complete only those settings.
