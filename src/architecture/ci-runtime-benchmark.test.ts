import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const workflowPath = resolve(root, '.github/workflows/ci-runtime-benchmark.yml');
const dockerfilePath = resolve(root, '.github/ci/playwright-runtime.Dockerfile');
const planPath = resolve(root, 'docs/superpowers/plans/2026-12-30-ci-runtime-reuse-benchmark.md');

describe('CI runtime reuse benchmark', () => {
  it('keeps the benchmark manual and isolated from production CI', () => {
    expect(existsSync(workflowPath)).toBe(true);
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('workflow_dispatch:');
    expect(workflow).not.toContain('npm install --global npm');
    const triggers = workflow.split(/^permissions:/m)[0] ?? workflow;
    const pushTrigger = triggers.split(/^  push:\\s*$/m)[1] ?? '';
    const [branchTrigger, pathTrigger = ''] = pushTrigger.split(/\\n    paths:\\n/);

    expect(triggers).toContain('workflow_dispatch:');
    expect(triggers).not.toContain('pull_request:');
    expect(branchTrigger.match(/^\\s{6}- .+$/gm) ?? []).toEqual([
      '      - perf/issue-420-playwright-runtime-zstd-benchmark'
    ]);
    expect(pathTrigger.match(/^\\s{6}- .+$/gm) ?? []).toEqual([
      '      - .github/workflows/ci-runtime-benchmark.yml'
    ]);
    expect(workflow).toContain('name: CI runtime reuse benchmark');
  });

  it('compares baseline, artifact reuse, and GHCR image reuse', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    for (const job of [
      'baseline:',
      'prepare-artifact:',
      'artifact-consumers:',
      'build-ghcr-image:',
      'ghcr-consumers:',
      'build-ghcr-zstd-image:',
      'ghcr-zstd-consumers:',
      'ghcr-zstd-webkit-consumers:'
    ]) {
      expect(workflow).toContain(job);
    }

    expect(workflow).toContain('cp -a node_modules');
    expect(workflow).toContain('cp -a public/basis');
    expect(workflow).toContain('prepared-runtime.tar.gz');
    expect(workflow).toContain('actions/upload-artifact@v7');
    expect(workflow).toContain('actions/download-artifact@v7');
    expect(workflow).toContain('docker/build-push-action@v6');
    expect(workflow).toContain('ghcr.io/');
  });

  it('runs the same visual, Chromium, and WebKit representative groups in every approach', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    for (const selection of ['@visual-02', '@chromium-01', '@webkit-02']) {
      expect(workflow.match(new RegExp(selection, 'g'))).toHaveLength(12);
    }
    expect(workflow).toContain('npm run test:e2e');
    expect(workflow).toContain('npm run copy:basis');
    expect(workflow.match(/path: test-results\//g)).toHaveLength(2);
  });

  it('runs GHCR WebKit repetitions serially without reducing non-WebKit concurrency', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const webkitJob = workflow.split('  ghcr-webkit-consumers:\n')[1]?.split('  build-ghcr-zstd-image:')[0] ?? '';

    expect(workflow).toContain('  ghcr-consumers:');
    expect(workflow).toContain('  ghcr-webkit-consumers:');
    expect(webkitJob).toMatch(/max-parallel: 1/);
    expect(webkitJob.match(/browser: webkit/g)).toHaveLength(3);
    expect(webkitJob).toContain("grep: '@webkit-02'");
    expect(workflow).toContain('name: GHCR image reuse non-WebKit');
    expect(workflow).toContain('name: GHCR image reuse WebKit serial');
    const zstdWebkitJob = workflow.split('  ghcr-zstd-webkit-consumers:\n')[1] ?? '';
    expect(zstdWebkitJob).toMatch(/max-parallel: 1/);
    expect(zstdWebkitJob.match(/browser: webkit/g)).toHaveLength(3);
    expect(workflow).toContain('name: GHCR zstd image reuse WebKit serial');
  });

  it('records artifact transfer and GHCR image pull durations explicitly', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('ARTIFACT_DOWNLOAD_MILLISECONDS=');
    const action = readFileSync(resolve(root, '.github/actions/ghcr-e2e-consumer/action.yml'), 'utf8');
    expect(action).toContain('PULL_MILLISECONDS=');
    expect(action).toContain('docker pull ');
    expect(action).toContain('docker_args=(--rm --init --name "$container_name")');
    expect(action).toContain('docker run "${docker_args[@]}"');
  });

  it('uses only supported GitHub contexts in job-level environment values', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).not.toContain('PLAYWRIGHT_BROWSERS_PATH: ${{ runner.temp }}');
    expect(workflow).toContain('PLAYWRIGHT_BROWSERS_PATH: ${{ github.workspace }}/ms-playwright');
  });

  it('runs GHCR consumers as the hosted runner user to avoid root-owned workspace files', () => {
    const action = readFileSync(resolve(root, '.github/actions/ghcr-e2e-consumer/action.yml'), 'utf8');
    expect(action).toContain('--user "$(id -u):$(id -g)"');
    expect(action).toContain('-e HOME="$HOME"');
    expect(action).toContain('-e npm_config_cache=/tmp/npm-cache');
    expect(action).not.toContain('-v "$HOME/.npm:$HOME/.npm"');
  });

  it('uses distinct artifact names for each benchmark approach', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('name: baseline-results-');
    expect(workflow).toContain('name: artifact-results-');
    expect(workflow).toContain('name: ghcr-results-');
    expect(workflow).toContain('artifact-name: ghcr-zstd-results-');
  });

  it('serializes benchmark approaches to avoid cross-approach runner contention', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toMatch(/prepare-artifact:\n[\s\S]*?needs: baseline/);
    expect(workflow).toContain('needs: [baseline, artifact-consumers]');
    expect(workflow).toContain("if: always() && needs.baseline.result == 'success'");
  });

  it('retains system dependency installation for artifact consumers', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    expect(workflow).toContain('playwright install-deps');
  });

  it('pins the reusable image to the project Node, npm, and Playwright versions', () => {
    expect(existsSync(dockerfilePath)).toBe(true);
    const dockerfile = readFileSync(dockerfilePath, 'utf8');

    expect(dockerfile).toContain('FROM ubuntu:24.04 AS browser-build');
    expect(dockerfile).toContain('FROM ubuntu:24.04 AS runtime');
    expect(dockerfile).toContain('ARG NODE_VERSION=24.22.1');
    expect(dockerfile).toContain('ARG PLAYWRIGHT_BROWSER=chromium');
    expect(dockerfile).toContain('node-v${NODE_VERSION}-linux-x64.tar.xz');
    expect(dockerfile).toContain('grep " node-v${NODE_VERSION}-linux-x64.tar.xz$" SHASUMS256.txt > NODE_SHA256.txt');
    expect(dockerfile).toContain('test -s NODE_SHA256.txt');
    expect(dockerfile).toContain('sha256sum -c NODE_SHA256.txt');
    expect(dockerfile).toContain('test "$(npm --version)" = "11.19.1"');
    expect(dockerfile).toContain('@playwright/test@1.66.1');
    expect(dockerfile).toContain('playwright install ${PLAYWRIGHT_BROWSER}');
    expect(dockerfile).toContain('playwright install-deps ${PLAYWRIGHT_BROWSER}');
    expect(dockerfile).toContain('COPY --from=browser-build /ms-playwright /ms-playwright');
    expect(dockerfile).not.toContain('playwright install --with-deps chromium webkit');
  });

  it('matches the current E2E runner Node and bundled npm versions', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const dockerfile = readFileSync(dockerfilePath, 'utf8');

    expect(workflow.match(/node-version: 24\.22\.1/g)).toHaveLength(3);
    expect(workflow.match(/runs-on: ubuntu-24\.04/g)).toHaveLength(9);
    const action = readFileSync(resolve(root, '.github/actions/ghcr-e2e-consumer/action.yml'), 'utf8');
    expect(action).toContain('node --version');
    expect(action).toContain('npm --version');
    expect(workflow.match(/cache: npm/g)).toHaveLength(2);
    expect(workflow.match(/uses: actions\/cache@v4/g)).toHaveLength(1);
    expect(dockerfile).toContain('ARG NODE_VERSION=24.22.1');
    expect(dockerfile).toContain('test "$(npm --version)" = "11.19.1"');
  });

  it('pins GHCR consumers to the published image digest', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    const action = readFileSync(resolve(root, '.github/actions/ghcr-e2e-consumer/action.yml'), 'utf8');
    expect(action).toContain('image_ref="$IMAGE@$DIGEST"');
    expect(workflow).toContain('digest: ${{ needs.build-ghcr-image.outputs.digest_chromium }}');
    expect(workflow).toContain('digest: ${{ needs.build-ghcr-image.outputs.digest_webkit }}');
    expect(workflow).toContain('digest: ${{ needs.build-ghcr-zstd-image.outputs.digest_chromium }}');
    expect(workflow).toContain('digest: ${{ needs.build-ghcr-zstd-image.outputs.digest_webkit }}');
    expect(action).toContain('docker pull "$image_ref"');
  });

  it('resolves the linux/amd64 child manifest before measuring compressed GHCR layers', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('manifest.manifests.filter');
    expect(workflow).toContain('platform?.os === "linux"');
    expect(workflow).toContain('platform?.architecture === "amd64"');
    expect(workflow).toContain('platformManifest.digest');
    expect(workflow).toContain('docker buildx imagetools inspect --raw "$image@$platform_manifest_digest"');
    expect(workflow).toContain('Array.isArray(platformManifest.layers)');
    expect(workflow).toContain('platformManifest.layers.reduce');
    expect(workflow).toContain('for browser in chromium webkit; do');
    expect(workflow).toContain('process.argv[2].toUpperCase() + "_LAYER_BYTES="');
  });

  it('keeps the implementation plan aligned with the verified npm version', () => {
    expect(existsSync(planPath)).toBe(true);
    const plan = readFileSync(planPath, 'utf8');

    expect(plan).toContain('Pin Node.js to 24.22.1, npm to 11.19.1');
    expect(plan).not.toContain('npm to 10.9.2');
  });

  it('keeps build-only tools out of the final runtime image', () => {
    const dockerfile = readFileSync(dockerfilePath, 'utf8');
    const runtimeStage = dockerfile.split('FROM ubuntu:24.04 AS runtime')[1] ?? '';

    expect(runtimeStage).toContain('COPY --from=browser-build /usr/local /usr/local');
    expect(runtimeStage).toContain('--mount=type=bind,from=browser-build,source=/opt/playwright-runtime,target=/tmp/playwright');
    expect(runtimeStage).not.toContain('COPY --from=browser-build /opt/playwright-runtime');
    expect(runtimeStage).toContain('apt-get install -y --no-install-recommends ca-certificates');
    expect(runtimeStage).not.toContain('curl');
    expect(runtimeStage).not.toContain('git');
    expect(runtimeStage).not.toContain('xz-utils');
  });

  it('builds browser-specific images and runs GHCR independently from artifact consumers', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('PLAYWRIGHT_BROWSER=chromium');
    expect(workflow).toContain('PLAYWRIGHT_BROWSER=webkit');
    expect(workflow).toContain('refrain-rpg-playwright-runtime:${GITHUB_SHA}-chromium');
    expect(workflow).toContain('refrain-rpg-playwright-runtime:${GITHUB_SHA}-webkit');
    expect(workflow).toContain('needs: [baseline, artifact-consumers]');
    expect(workflow).toContain("if: always() && needs.baseline.result == 'success'");
    expect(workflow).toContain('docker/build-push-action@v6');
  });

  it('shares GHCR consumer execution through one composite action', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const actionPath = resolve(root, '.github/actions/ghcr-e2e-consumer/action.yml');

    expect(existsSync(actionPath)).toBe(true);
    const action = readFileSync(actionPath, 'utf8');
    const nonWebkitJob = workflow.split('  ghcr-consumers:')[1]?.split('  ghcr-webkit-consumers:')[0] ?? '';
    const webkitJob = workflow.split('  ghcr-webkit-consumers:\n')[1]?.split('  build-ghcr-zstd-image:')[0] ?? '';

    expect(nonWebkitJob).toContain('uses: ./.github/actions/ghcr-e2e-consumer');
    expect(webkitJob).toContain('uses: ./.github/actions/ghcr-e2e-consumer');
    const zstdNonWebkitJob = workflow.split('  ghcr-zstd-consumers:')[1]?.split('  ghcr-zstd-webkit-consumers:')[0] ?? '';
    const zstdWebkitJob = workflow.split('  ghcr-zstd-webkit-consumers:')[1] ?? '';
    expect(zstdNonWebkitJob).toContain('uses: ./.github/actions/ghcr-e2e-consumer');
    expect(zstdWebkitJob).toContain('uses: ./.github/actions/ghcr-e2e-consumer');
    expect(nonWebkitJob).toMatch(/max-parallel: 3/);
    expect(webkitJob).toMatch(/max-parallel: 1/);
    expect(action).toContain('docker pull');
    expect(action).toContain('docker_args=(--rm --init --name "$container_name")');
    expect(action).toContain('docker run "${docker_args[@]}"');
    expect(action).toContain('actions/upload-artifact@v7');
  });
  it('benchmarks zstd only in the manual workflow and leaves production gzip unchanged', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const productionWorkflow = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8');
    const dockerfile = readFileSync(dockerfilePath, 'utf8');

    expect(workflow).toContain('  build-ghcr-zstd-image:');
    expect(workflow).toContain('  ghcr-zstd-consumers:');
    expect(workflow).toContain('  ghcr-zstd-webkit-consumers:');
    expect(productionWorkflow).not.toContain('compression=zstd');
    expect(dockerfile).not.toContain('compression=zstd');
  });

  it('uses force-compressed zstd registry output and distinct browser cache scopes', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const zstdJob = workflow.split('  build-ghcr-zstd-image:\n')[1]?.split('  ghcr-zstd-consumers:')[0] ?? '';

    expect(zstdJob).toContain('outputs: type=registry,compression=zstd,compression-level=3,force-compression=true,oci-mediatypes=true');
    expect(zstdJob).toContain('type=gha,scope=playwright-chromium');
    expect(zstdJob).toContain('cache-to: type=gha,mode=max,scope=playwright-chromium-zstd');
    expect(zstdJob).toContain('type=gha,scope=playwright-webkit');
    expect(zstdJob).toContain('cache-to: type=gha,mode=max,scope=playwright-webkit-zstd');
    expect(zstdJob).toContain('refrain-rpg-playwright-runtime:${GITHUB_SHA}-chromium-zstd');
    expect(zstdJob).toContain('refrain-rpg-playwright-runtime:${GITHUB_SHA}-webkit-zstd');
  });

  it('verifies every linux/amd64 zstd image layer media type before consumers run', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const zstdJob = workflow.split('  build-ghcr-zstd-image:\n')[1]?.split('  ghcr-zstd-consumers:')[0] ?? '';

    expect(zstdJob).toContain('platform?.os === "linux"');
    expect(zstdJob).toContain('platform?.architecture === "amd64"');
    expect(zstdJob).toContain('application/vnd.oci.image.layer.v1.tar+zstd');
    expect(zstdJob).toContain('platformManifest.layers.every');
    expect(zstdJob).toContain('GHCR_ZSTD_');
    expect(zstdJob).toContain('platformManifest.layers.reduce');
  });

  it('serializes zstd after gzip consumers and keeps the same three-repetition test matrix', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const zstdJob = workflow.split('  build-ghcr-zstd-image:\n')[1]?.split('  ghcr-zstd-consumers:')[0] ?? '';
    const zstdConsumers = workflow.split('  ghcr-zstd-consumers:\n')[1]?.split('  ghcr-zstd-webkit-consumers:')[0] ?? '';
    const zstdWebkit = workflow.split('  ghcr-zstd-webkit-consumers:\n')[1] ?? '';

    expect(zstdJob).toContain('needs: [baseline, artifact-consumers, build-ghcr-image, ghcr-consumers, ghcr-webkit-consumers]');
    expect(zstdJob).toContain("if: always() && needs.baseline.result == 'success' && needs.artifact-consumers.result == 'success' && needs.build-ghcr-image.result == 'success'");
    expect(zstdConsumers).toMatch(/max-parallel: 3/);
    expect(zstdConsumers.match(/repetition: [123]/g)).toHaveLength(6);
    expect(zstdWebkit).toMatch(/max-parallel: 1/);
    expect(zstdWebkit.match(/repetition: [123]/g)).toHaveLength(3);
    expect(zstdConsumers).toContain("'@visual-02'");
    expect(zstdConsumers).toContain("'@chromium-01'");
    expect(zstdWebkit).toContain("'@webkit-02'");
  });

});
