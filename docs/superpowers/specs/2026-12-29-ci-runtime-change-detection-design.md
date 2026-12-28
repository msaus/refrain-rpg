# CI Runtime Change Detection Design

## Goal
Run browser E2E only when a changed file can affect the shipped browser application, its static assets, or the browser test environment, while continuing core validation for every non-empty change set.

## Current problem
The CI detector currently uses broad shell globs:
- `src/**` triggers browser E2E, including architecture-only tests.
- `.github/workflows/**` triggers browser E2E, including the Cloudflare Preview workflow and production deployment workflow.
This creates unnecessary Chromium/WebKit load for changes that cannot affect runtime behavior.

## Behavior contract
The detector consumes newline-separated changed paths and returns:
- `run_core=true` for any non-empty normalized path set; this keeps typecheck, unit/architecture tests, and production build running for docs-only, architecture-only, and workflow-only changes.
- `run_e2e=true` only if at least one path matches a browser-runtime input below.
- Both outputs are false for an empty or whitespace-only path set.

## Browser-runtime inputs
- `src/main.ts`
- `src/game/**`
- `src/ui/**`
- `src/style.css`
- `index.html`
- Any package manifest/lockfile (`package.json`, `package-lock.json`, including nested packages)
- `playwright.config.*`
- `e2e/**`
- `public/**`
- `vite.config.*`
- `wrangler.jsonc`
- `.github/workflows/ci.yml` itself
- Runtime asset/build scripts: `compress-character.mjs`, `combine-character-animations.mjs`, `copy-basis-transcoder.mjs`, `generate-character-assets-manifest.mjs`, `validate-character-assets.mjs`, `validate-gltf-assets.mjs`, and `import_meshy_glb.py`.

## Explicit non-runtime inputs
These continue to run core checks but do not trigger browser E2E:
- `src/architecture/**`
- `docs/**` and Markdown documentation
- `.github/workflows/cloudflare-preview.yml` and other non-CI workflows
- `scripts/ci/**`, `scripts/architecture-boundaries.ts`, `scripts/report-npm-audit.mjs`, and read-only inspection scripts
- `tsconfig*.json`, `vitest.config.ts`, `turbo.json`
- Unknown paths not listed in the runtime contract

## Design
- One pure exported function in `scripts/ci/classify-changes.mjs` owns all path classification.
- The same module exposes a CLI that reads newline-separated paths from stdin and prints GitHub Actions output lines `run_core=true|false` and `run_e2e=true|false`.
- `.github/workflows/ci.yml` only obtains the changed path list and pipes it into the classifier; no duplicated path globs remain in YAML.
- Vitest includes `scripts/ci/**/*.test.mjs` so the production classifier is tested by the existing `npm test` command.

## Constraints
- Do not skip typecheck, unit/architecture tests, or build for architecture-only and workflow-only changes.
- Do not drop or weaken browser tests for runtime changes.
- Do not increase Playwright workers per runner.
- Keep Vercel Remote Cache and existing asset validation behavior unchanged.
- Use Node built-ins only; no new runtime dependencies.
