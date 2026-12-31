# Terrain Shadow A/B Benchmark Design

## Intent

Measure the isolated performance and visual effect of disabling terrain shadow casting. The benchmark must answer whether `ground.castShadow = false` reduces frame/render cost while retaining shadows received by the terrain.

## Findings and constraints

- Current main is `4db40bf8f31bda08c50f1575e52f17147c636149`.
- `window.__gameDebug()` exposes `frameDiagnostics`, `rendererInfo`, and `groundShadow`.
- `frameDiagnostics` includes `lastInterval`, `renderDuration`, `callbackDuration`, and `movementUpdateDuration`.
- The existing `groundShadow` diagnostic exposes both `castShadow` and `receiveShadow`.
- PR #226 changed several unrelated runtime paths as well as terrain shadow casting. Comparing its parent and merge commit would confound the shadow result.
- The benchmark must not change tracked production code or leave a debug switch in the game.

## Approaches

1. **Compare PR #226 parent against current main.** Rejected: PR #226 also changed character loading, animation binding, frame instrumentation, and CI behavior. A difference cannot be attributed to terrain shadows alone.
2. **Run a paired A/B on the exact same current-main commit, temporarily toggling only the terrain caster assignment in the ephemeral Actions checkout.** Recommended: both modes use identical source, browser, runner, viewport, scene, warm-up, and measurement code. The temporary source edit is restored before the job ends and is never committed.
3. **Add a permanent URL/debug flag to production runtime.** Rejected: it adds a permanent behavior switch solely for a one-off measurement.

## Approved design

Add a dedicated Playwright benchmark test gated by `TERRAIN_SHADOW_BENCHMARK=1`. It launches the same mobile WebKit scene at DPR 1, waits for the game and party assets to settle, warms up, then samples 30 distinct rendered frames. Each sample records frame interval, render and callback durations, renderer draw counters, and renderer memory counters. It asserts the observed `groundShadow.castShadow` matches the expected mode and `receiveShadow` remains true. Each run attaches a JSON measurement and a scene screenshot.

Add a manual GitHub Actions workflow that checks out one commit and runs three paired repetitions on a single `ubuntu-24.04` runner. The pair order alternates to reduce order bias. For caster-on runs only, the workflow temporarily changes the single `ground.castShadow = false;` source line to `true`, verifies the exact replacement, runs the test, then restores the tracked source before the caster-off run. The workflow uploads all JSON, screenshots, and runner-resource diagnostics and writes median/p95 summaries and percentage deltas to the Actions job summary.

The workflow uses `workflow_dispatch`; GitHub requires the workflow file to exist on the default branch before the manual Run workflow action becomes available. See [GitHub's manual workflow documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

## Goals

- Isolate the effect of terrain shadow casting from unrelated PR #226 changes.
- Use the same runner, browser, scene, viewport, and test logic for both modes.
- Record at least three repetitions per mode and 30 distinct frames per repetition.
- Preserve evidence: raw JSON, screenshots, runner resource snapshots, and a summary.
- Fail clearly if the source line cannot be toggled exactly, diagnostics are absent, or the expected shadow roles are not observed.

## Non-goals

- No production rendering or gameplay behavior changes.
- No changes to normal CI runtime or browser worker settings.
- No comparison between historical commits as the primary causal evidence.
- No automatic performance claim based only on a single run.

## Acceptance criteria

- Normal CI skips the benchmark-only test unless explicitly enabled.
- CI shard coverage metadata includes the test so repository coverage checks remain valid.
- The manual workflow runs caster-on and caster-off modes in three paired repetitions on one runner.
- Each repetition verifies the actual shadow flags and records 30 frame samples, renderer counters, and a screenshot.
- The workflow restores `src/main.ts` and verifies a clean tracked diff before upload.
- The final report compares medians and p95 values, notes resource pressure, and treats visual screenshots as evidence rather than assuming visual equivalence.
