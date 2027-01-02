import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const workflow = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8');
const actionPath = resolve(root, '.github/actions/run-playwright-in-runtime/action.yml');
const action = existsSync(actionPath) ? readFileSync(actionPath, 'utf8') : '';
const classifier = readFileSync(resolve(root, 'scripts/classify-e2e-changes.mjs'), 'utf8');

const getJobBlock = (jobName: string): string => {
  const start = workflow.indexOf(`  ${jobName}:\n`);
  if (start < 0) return '';
  const nextJob = /^  [A-Za-z0-9_-]+:/gm;
  nextJob.lastIndex = start + 1;
  const next = nextJob.exec(workflow);
  return workflow.slice(start, next?.index ?? workflow.length);
};

describe('standard CI Playwright runtime reuse', () => {
  it('builds Chromium and WebKit runtimes in independent trusted jobs with isolated caches', () => {
    const chromiumJob = getJobBlock('build-chromium-runtime');
    const webkitJob = getJobBlock('build-webkit-runtime');

    expect(chromiumJob).not.toBe('');
    expect(webkitJob).not.toBe('');
    for (const job of [chromiumJob, webkitJob]) {
      expect(job).toMatch(/if:.*github\.event_name != 'pull_request'.*github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
      expect(job).toContain('packages: write');
      expect(job).toContain('docker/build-push-action@v6');
      expect(job).toContain('platforms: linux/amd64');
      expect(job).toContain('push: true');
    }

    expect(chromiumJob).toContain('image_chromium: ${{ steps.meta.outputs.image_chromium }}@${{ steps.reuse.outputs.digest || steps.chromium.outputs.digest }}');
    expect(chromiumJob).toContain('steps.chromium.outputs.digest');
    expect(chromiumJob).toContain('playwright-chromium');
    expect(chromiumJob).toContain('chromium-');
    expect(webkitJob).toContain('image_webkit: ${{ steps.meta.outputs.image_webkit }}@${{ steps.reuse.outputs.digest || steps.webkit.outputs.digest }}');
    expect(webkitJob).toContain('steps.webkit.outputs.digest');
    expect(webkitJob).toContain('playwright-webkit');
    expect(webkitJob).toContain('webkit-');
  });

  it('lets visual review wait only for Chromium while E2E waits for both browser images', () => {
    const e2eJob = getJobBlock('e2e');
    const visualReviewJob = getJobBlock('visual-review');

    expect(e2eJob).toContain('needs: [detect-changes, build-chromium-runtime, build-webkit-runtime]');
    expect(e2eJob).toContain('needs.build-chromium-runtime.outputs.image_chromium');
    expect(e2eJob).toContain('needs.build-webkit-runtime.outputs.image_webkit');

    expect(visualReviewJob).toContain('needs: [detect-changes, build-chromium-runtime]');
    expect(visualReviewJob).toContain('needs.build-chromium-runtime.outputs.image_chromium');
    expect(visualReviewJob).not.toContain('build-webkit-runtime');
  });

  it('fails closed on image build failures and uses fork fallback only when both builds are skipped', () => {
    const e2eJob = getJobBlock('e2e');
    const visualReviewJob = getJobBlock('visual-review');

    expect(e2eJob).toContain("needs.build-chromium-runtime.result == 'success' && needs.build-webkit-runtime.result == 'success'");
    expect(e2eJob).toContain("needs.build-chromium-runtime.result == 'skipped' && needs.build-webkit-runtime.result == 'skipped'");
    expect(e2eJob.match(/if: needs\.build-chromium-runtime\.result == 'skipped' && needs\.build-webkit-runtime\.result == 'skipped'/g)).toHaveLength(3);
    expect(visualReviewJob).toContain("needs.build-chromium-runtime.result == 'success' || needs.build-chromium-runtime.result == 'skipped'");
    expect(visualReviewJob).toContain("if: needs.build-chromium-runtime.result == 'skipped'");
  });


  it('runs character visual review only when visual-sensitive paths are changed', () => {
    const visualReviewJob = getJobBlock('visual-review');

    expect(workflow).toContain('run_visual_review: ${{ steps.filter.outputs.run_visual_review }}');
    expect(classifier).toContain("'run_visual_review=' + result.runVisualReview");
    expect(visualReviewJob).toContain("needs.detect-changes.outputs.run_visual_review == 'true'");
  });

  it('preserves the safe fork fallback and existing artifact uploads', () => {
    const workflowText = workflow;
    expect(workflowText).toContain('npx playwright install --with-deps ${{ matrix.browser }}');
    expect(workflowText).toContain('npx playwright install --with-deps chromium');
    expect(workflowText).toContain('playwright-results-${{ matrix.project }}-group-${{ matrix.shard }}');
    expect(workflowText).toContain('character-gallery-review-chromium-desktop-shard-${{ matrix.shard }}');
    expect(workflowText).toContain('retention-days: 7');
  });

  it('runs the selected test inside the image without host-owned cache or artifacts', () => {
    expect(action).toContain('docker pull "$IMAGE"');
    expect(action).toContain('--user "$(id -u):$(id -g)"');
    expect(action).toContain('-e CI=true');
    expect(action).toContain('-e npm_config_cache=/tmp/npm-cache');
    expect(action).toContain('-v "$GITHUB_WORKSPACE:/workspace"');
    expect(action).toContain('npm ci');
    expect(action).toContain('npm run copy:basis');
    expect(action).toContain('npm run test:e2e -- --project="$PROJECT" --grep "$GREP"');
  });
});
