# Turborepo and Vercel Remote Cache Design

**Date:** 2026-12-28  
**Status:** Approved direction; implementation pending

## Intent

Speed up repeated verification in `refrain-rpg` by adding Turborepo task orchestration and Vercel Remote Cache while retaining GitHub as the source-control and pull-request platform.

The user has already validated Vercel caching in another system. This change is an implementation task, not a renewed evaluation of whether Vercel Cache should be used.

## Current state

- The repository is a single-package npm project, not a multi-package workspace.
- `package.json` uses npm 10.9.2 and contains scripts for typechecking, unit tests, asset inspection, glTF validation, and production builds.
- GitHub Actions already caches npm dependencies and Playwright browser binaries.
- The current CI runs typecheck, unit tests, asset checks, and the full build in one verification job; Playwright E2E runs separately for WebKit mobile and Chromium desktop. Chromium's 24-test suite exceeded the 20-minute job limit when run serially, so the CI implementation shards it across two runners while retaining one worker per runner; WebKit remains a single mobile job.
- The production build includes asset validation, TypeScript compilation, copying the Basis transcoder, and Vite bundling.

## Approaches

1. **Keep GitHub Actions and add Turborepo with Vercel Remote Cache — selected.** Minimal migration risk; retains existing runners, E2E coverage, deploy flow, and GitHub PR checks while sharing cacheable task outputs.
2. Move all verification to Vercel CI. Rejected for this change because it is a separate Beta migration and would replace working CI behavior unnecessarily.
3. Replace GitHub as source control/CI. Rejected because the bottleneck is repeated task execution, not Git hosting.

## Design

- Add a pinned local `turbo` dev dependency and root `turbo.json`; do not create npm workspaces or split the application into packages.
- Separate the Vite-only bundle command from the existing full `build` script. Keep the existing `npm run build` behavior intact for local use and pre-commit validation.
- Use Turborepo for cacheable `typecheck`, `test`, Basis transcoder copy, and Vite bundle tasks. Cache `dist/**` and `public/basis/**` as task outputs; cache task logs/results for typecheck and tests.
- Run character asset inspection, character asset validation, Khronos glTF validation, and both E2E browser projects on every applicable CI run. These checks must not be skipped by a task-cache hit. Chromium E2E is split into two Playwright shards; each shard remains uncached and uses one worker to avoid concurrent software-WebGL scene initialization within a runner.
- Keep the existing npm dependency cache and Playwright browser cache.
- Authenticate GitHub Actions to Vercel Remote Cache using Vercel's recommended OIDC integration and a repository variable `TURBO_TEAM`. Do not introduce a long-lived Vercel PAT.
- Same-repository pull requests may read remote artifacts but must not upload them. Only pushes to `main` may read and write remote artifacts. Fork pull requests use local cache only and receive no Vercel OIDC credentials.
- Keep Cloudflare Workers deployment and static-asset hosting unchanged. Do not introduce Vercel deployment hosting or Cloudflare R2.

## Goals

- Reuse correct outputs across GitHub Actions runs through Vercel Remote Cache.
- Parallelize independent typecheck, unit-test, and bundle tasks.
- Preserve the existing correctness checks and mobile/desktop E2E coverage while distributing Chromium tests across two Actions jobs.
- Keep dependency installation reproducible with the npm lockfile.

## Non-goals

- Migrating Git hosting or deployment away from GitHub/Cloudflare.
- Creating a multi-package workspace or restructuring application folders.
- Replacing Playwright E2E with cached results.
- Caching validation tasks that must run on every applicable CI execution.

## Security and correctness

- Use short-lived OIDC-issued Turborepo credentials, scoped to the Vercel team and this GitHub repository/workflow.
- Restrict remote cache writes to `main`; use read-only remote access for trusted same-repository PRs; disable remote access for fork PRs.
- Do not include secrets or environment-specific values in cache artifacts or task logs.
- Ensure generated Basis files are declared as task outputs and task dependencies so cache restoration is deterministic.
- Confirm a real remote cache hit from a separate GitHub Actions run before claiming the integration is fully verified.
- Ensure workflow-file changes themselves trigger the E2E jobs, so changes to the browser matrix cannot bypass their own verification.

## Official references

- https://turborepo.dev/docs/getting-started/add-to-existing-repository
- https://turborepo.dev/docs/crafting-your-repository/configuring-tasks
- https://vercel.com/docs/monorepos/remote-caching
- https://vercel.com/docs/monorepos/remote-caching/external-ci-cd
