# Reuse the pinned Playwright runtime in standard CI

## Goal
Avoid installing browser binaries and Linux system dependencies independently in every Chromium, WebKit, and visual-review job while preserving the existing E2E matrix and artifact behavior.

## Current behavior
`.github/workflows/ci.yml` runs `npx playwright install --with-deps` separately in each E2E shard and each visual-review shard after restoring only the browser cache. This repeats system dependency installation on fresh hosted runners.

## Approved direction
Build browser-specific runtime images once per trusted same-repository CI run using the existing `.github/ci/playwright-runtime.Dockerfile`, publish them to GHCR, and run the existing E2E selections inside those pinned images. Consumers must pull by immutable digest. Reuse the existing image runtime approach already present in the manual benchmark workflow.

## Compatibility and security
- Keep checkout and artifact upload on the hosted runner.
- Execute npm install and Playwright tests inside the runtime image, bind-mounting the checked-out workspace.
- Run the container as the hosted runner UID/GID and use a container-local npm cache to avoid host permission errors.
- Give package-write permission only to the image-build job and package-read only to consumers.
- Do not publish images for fork pull requests. For fork PRs, retain the existing hosted-runner setup path with `playwright install --with-deps`.
- Preserve the current test matrix, grep selections, visual-review behavior, and artifact names/retention.
- Do not introduce R2 or any paid storage.
- Image build and consumers must be tied to the same workflow commit and digest.
