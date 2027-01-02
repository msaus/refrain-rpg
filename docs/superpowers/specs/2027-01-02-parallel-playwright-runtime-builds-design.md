# CI Runtime and Character Visual Review Scheduling Design

## Goal

Reduce CI critical-path latency and unnecessary runner use without reducing functional or visual coverage.

## Findings

The current workflow has two avoidable costs:

1. A single `build-playwright-runtime` job publishes Chromium and then WebKit sequentially. The visual-review matrix consumes only the Chromium image, but waits for the entire combined build.
2. The visual-review matrix runs whenever `run_e2e` is true. That flag intentionally includes all `src/game/**` and `src/ui/**` changes, so unrelated chapter, battle, world-props, HUD and narrative changes also start all three character-gallery visual-review jobs.

The shard manifest and the integration test show that the browser E2E assignments and visual-review captures are separate, non-overlapping coverage sets. Deleting those tests would reduce coverage. The right optimization is selective scheduling, not test deletion.

A recent main CI run (#384, run `53271090919`) measured the combined image job at 48 seconds: Buildx setup 18s, checkout 8s, Chromium publish 10s and WebKit publish 4s (plus setup/cleanup). The three character-gallery visual-review jobs took 128s, 214s and 125s. This indicates that path-based visual-review gating offers a larger potential savings on unrelated gameplay PRs than image-build parallelization alone. These are observed job durations, not a promise that every CI run has the same queue time.

## Proposed structure

### Browser runtime builds

- `build-chromium-runtime` publishes the Chromium image and exposes its immutable image digest.
- `build-webkit-runtime` publishes the WebKit image and exposes its immutable image digest.
- Both run independently with the existing trusted-event conditions, least-privilege permissions, runner, timeout, pinned Dockerfile and browser-specific BuildKit cache scopes.
- The E2E matrix waits for both successful build jobs and chooses the digest matching `matrix.browser`.
- Visual review waits only for Chromium, its sole runtime dependency.
- Fork pull requests skip both trusted image jobs. The E2E fallback is allowed only when both image jobs are skipped; a failed build must not silently fall back.

### Visual-review change classification

Add a third classifier output, `run_visual_review`, separate from the broader `run_e2e` flag.

- Character model/animation/runtime files, character gallery and camera zoom UI, renderer/bootstrap/composition, shared model bounds, scene lifecycle, character assets, asset preparation/validation scripts, the visual E2E spec, Playwright config, shared package/build configuration, CI workflow and browser runtime action trigger visual review.
- Gameplay-only paths such as Chapter Interaction, battle logic, world props, HUD and narrative UI continue to run the full browser E2E matrix but skip the party-character gallery visual review.
- Any visual-review-triggering path also enables core checks and browser E2E, so visual tests never run without their normal prerequisites.
- Changes to the central `src/main.ts` remain conservatively visual-sensitive because a path-based classifier cannot reliably know which integration code region changed.
- Documentation-only and architecture-only changes keep their existing behavior.

The exact allowlist is tested and maintained alongside the classifier. When uncertain whether a path can affect character rendering, include it in the visual-sensitive set.

## Coverage and behavior constraints

- Do not delete or reduce any browser test, visual-review test, assertion, shard, tag, screenshot or artifact.
- Keep all 10 Chromium and 3 WebKit E2E shard assignments unchanged.
- Keep all three visual-review groups unchanged whenever a visual-sensitive path changes.
- Preserve immutable digest pinning, trusted-repository-only GHCR publication, least-privilege package permissions and the current Playwright image definition.
- Do not modify gameplay code, test timeouts, browser worker count, or test semantics.

## Expected effect and measurement

The browser image builds can proceed concurrently. Chromium-only visual review no longer waits for WebKit image publication. More importantly, gameplay-only PRs can avoid launching three visual-review jobs, while continuing to run the normal Chromium/WebKit E2E suite.

Measure per-job start/end timestamps, queued time, and end-to-end workflow duration. The three-minute target is not considered achieved until a representative exact-head CI run demonstrates it.

## Rejected alternatives

- Removing visual-review tests: rejected because they capture distinct character groups not covered by the browser E2E shard manifest.
- Merging visual-review tests into arbitrary E2E shards: rejected because it changes shard balancing and artifact organization and can lengthen the critical shard.
- Reducing browser shards, worker count or assertions: rejected because it risks longer rendering stalls or reduced coverage.
- Skipping E2E on gameplay-only paths: rejected; all browser E2E groups remain enabled for any game/UI runtime changes.
- Replacing the pinned GHCR runtime with ad hoc browser installation: rejected because the existing pinned runtime path is already stable and avoids repeated host dependency installation.

## Acceptance criteria

1. Architecture tests prove Chromium and WebKit builds are independent and retain browser-specific immutable digest/cache behavior.
2. E2E waits for both browser images, while visual review waits only for Chromium.
3. E2E fallback runs only when both image jobs are skipped; build failures fail closed.
4. The classifier emits `run_visual_review` and tests prove that character/renderer paths enable it while unrelated gameplay paths skip it but still run E2E.
5. The workflow uses the new flag for visual-review scheduling.
6. Browser E2E and visual-review tests, filters, artifacts and assertions are unchanged.
7. Full exact-head CI passes and workflow timing is compared against the current baseline.
