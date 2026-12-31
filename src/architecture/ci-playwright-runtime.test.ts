import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const workflow = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8');
const actionPath = resolve(root, '.github/actions/run-playwright-in-runtime/action.yml');
const action = existsSync(actionPath) ? readFileSync(actionPath, 'utf8') : '';

describe('standard CI Playwright runtime reuse', () => {
  it('builds browser runtimes only for trusted repository events', () => {
    expect(workflow).toContain('  build-playwright-runtime:');
    expect(workflow).toMatch(/build-playwright-runtime:[\\s\\S]*?if:.*github\\.event_name != 'pull_request'.*github\\.event\\.pull_request\\.head\\.repo\\.full_name == github\\.repository/);
    expect(workflow).toMatch(/build-playwright-runtime:[\\s\\S]*?packages: write/);
    expect(workflow).toContain('docker/build-push-action@v6');
    expect(workflow).toContain('steps.chromium.outputs.digest');
    expect(workflow).toContain('steps.webkit.outputs.digest');
  });

  it('makes E2E and visual-review consumers wait for the runtime and use digest-pinned images', () => {
    expect(workflow).toMatch(/e2e:[\\s\\S]*?needs: \\[detect-changes, build-playwright-runtime\\]/);
    expect(workflow).toMatch(/visual-review:[\\s\\S]*?needs: \\[detect-changes, build-playwright-runtime\\]/);
    expect(workflow).toContain('uses: ./.github/actions/run-playwright-in-runtime');
    expect(workflow).toContain('image: ${{ matrix.browser ==');
    expect(workflow).toContain('image: ${{ needs.build-playwright-runtime.outputs.image_chromium }}');
    expect(workflow).toContain('if: needs.build-playwright-runtime.result == \'skipped\'');
  });

  it('preserves the safe fork fallback and existing artifact uploads', () => {
    expect(workflow).toContain('npx playwright install --with-deps ${{ matrix.browser }}');
    expect(workflow).toContain('npx playwright install --with-deps chromium');
    expect(workflow).toContain('playwright-results-${{ matrix.project }}-group-${{ matrix.shard }}');
    expect(workflow).toContain('character-gallery-review-chromium-desktop-shard-${{ matrix.shard }}');
    expect(workflow).toContain('retention-days: 7');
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
