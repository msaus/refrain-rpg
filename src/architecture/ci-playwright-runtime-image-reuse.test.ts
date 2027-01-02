import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const helperPath = path.join(root, 'scripts/ci/resolve-playwright-runtime-image.sh');
const workflowPath = path.join(root, '.github/workflows/ci.yml');
const actionPath = path.join(root, '.github/actions/run-playwright-in-runtime/action.yml');

async function runInspect(output: string, exitCode: number) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'playwright-image-inspect-'));
  try {
    const bin = path.join(directory, 'bin');
    await mkdir(bin);
    const argsPath = path.join(directory, 'docker-args.txt');
    const outputPath = path.join(directory, 'github-output.txt');
    await writeFile(path.join(bin, 'docker'), [
      '#!/usr/bin/env bash',
      'printf \"%s\\n\" \"$*\" > \"$FAKE_DOCKER_ARGS\"',
      'printf \"%s\\n\" \"$FAKE_DOCKER_OUTPUT\"',
      'exit \"$FAKE_DOCKER_EXIT\"'
    ].join('\n') + '\n', { mode: 0o755 });

    const result = spawnSync('bash', [helperPath, 'ghcr.io/msaus/refrain-rpg-playwright-runtime:chromium-testhash'], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: bin + path.delimiter + process.env.PATH,
        FAKE_DOCKER_ARGS: argsPath,
        FAKE_DOCKER_OUTPUT: output,
        FAKE_DOCKER_EXIT: String(exitCode),
        GITHUB_OUTPUT: outputPath
      }
    });
    const githubOutput = await readFile(outputPath, 'utf8').catch(() => '');
    const dockerArgs = await readFile(argsPath, 'utf8').catch(() => '');
    return { result, githubOutput, dockerArgs };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

describe('content-addressed Playwright runtime image reuse', () => {
  it('reuses an existing manifest only after validating its immutable digest', async () => {
    const digest = 'sha256:' + 'a'.repeat(64);
    const { result, githubOutput, dockerArgs } = await runInspect('Name: ghcr.io/msaus/refrain-rpg-playwright-runtime\nDigest: ' + digest, 0);

    expect(result.status).toBe(0);
    expect(dockerArgs).toContain('buildx imagetools inspect ghcr.io/msaus/refrain-rpg-playwright-runtime:chromium-testhash');
    expect(githubOutput).toBe('exists=true\ndigest=' + digest + '\n');
  });

  it('treats an explicitly missing manifest as a cache miss', async () => {
    const { result, githubOutput } = await runInspect('ERROR: ghcr.io/msaus/refrain-rpg-playwright-runtime:chromium-testhash: not found', 1);

    expect(result.status).toBe(0);
    expect(githubOutput).toBe('exists=false\n');
  });

  it('fails closed on registry authentication errors', async () => {
    const { result, githubOutput } = await runInspect('ERROR: denied: requested access to the resource is denied', 1);

    expect(result.status).not.toBe(0);
    expect(githubOutput).toBe('');
  });

  it('does not confuse a missing repository with a missing image manifest', async () => {
    const { result, githubOutput } = await runInspect('ERROR: ghcr.io/msaus/refrain-rpg-playwright-runtime: repository not found', 1);

    expect(result.status).not.toBe(0);
    expect(githubOutput).toBe('');
  });

  it('fails closed on registry network errors', async () => {
    const { result, githubOutput } = await runInspect('ERROR: dial tcp: lookup ghcr.io: no such host', 1);

    expect(result.status).not.toBe(0);
    expect(githubOutput).toBe('');
  });

  it('fails closed when an existing manifest does not contain a valid sha256 digest', async () => {
    const { result, githubOutput } = await runInspect('Name: ghcr.io/msaus/refrain-rpg-playwright-runtime\nMediaType: application/vnd.oci.image.index.v1+json', 0);

    expect(result.status).not.toBe(0);
    expect(githubOutput).toBe('');
  });

  it('derives browser-specific tags from the complete runtime input set and reuses before Buildx setup', async () => {
    const workflow = await readFile(workflowPath, 'utf8');
    for (const jobName of ['build-chromium-runtime', 'build-webkit-runtime']) {
      const start = workflow.indexOf('  ' + jobName + ':\n');
      const nextJobPattern = /\n  [a-z0-9_-]+:\n/g;
      nextJobPattern.lastIndex = start + 1;
      const next = nextJobPattern.exec(workflow)?.index ?? workflow.length;
      const block = workflow.slice(start, next < 0 ? workflow.length : next);
      expect(block).toContain('.github/ci/playwright-runtime.Dockerfile');
      expect(block).toContain('package.json');
      expect(block).toContain('package-lock.json');
      expect(block).toContain('sha256sum');
      const browser = jobName === 'build-chromium-runtime' ? 'chromium' : 'webkit';
      expect(block).toContain(browser + '-');
      expect(block).toContain('resolve-playwright-runtime-image.sh');
      expect(block.indexOf('resolve-playwright-runtime-image.sh')).toBeLessThan(block.indexOf('docker/setup-buildx-action@v3'));
      expect(block).toContain("if: steps.reuse.outputs.exists == 'false'");
      expect(block).toMatch(/- name: Set up Docker Buildx\n\s+if: steps\.reuse\.outputs\.exists == 'false'\n\s+uses: docker\/setup-buildx-action@v3/);
      const buildStep = block.indexOf('- name: Build and publish');
      const buildCondition = block.indexOf("if: steps.reuse.outputs.exists == 'false'", buildStep);
      const buildAction = block.indexOf('uses: docker/build-push-action@v6', buildStep);
      expect(buildStep).toBeGreaterThanOrEqual(0);
      expect(buildCondition).toBeGreaterThan(buildStep);
      expect(buildAction).toBeGreaterThan(buildCondition);
      expect(block).not.toContain('${{ github.sha }}');
    }
  });

  it('selects the reused digest on a cache hit and the build digest on a cache miss', async () => {
    const workflow = await readFile(workflowPath, 'utf8');
    expect(workflow).toContain('steps.reuse.outputs.digest || steps.chromium.outputs.digest');
    expect(workflow).toContain('steps.reuse.outputs.digest || steps.webkit.outputs.digest');
    expect(workflow).toContain('needs.build-chromium-runtime.outputs.image_chromium');
    expect(workflow).toContain('needs.build-webkit-runtime.outputs.image_webkit');
    expect(workflow).toContain('needs.build-chromium-runtime.result == \'success\' && needs.build-webkit-runtime.result == \'success\'');
    expect(workflow).toContain('needs.build-chromium-runtime.result == \'skipped\' && needs.build-webkit-runtime.result == \'skipped\'');
  });

  it('records actual Docker pull duration without changing the digest-pinned consumer', async () => {
    const action = await readFile(actionPath, 'utf8');
    expect(action).toContain('docker pull "$IMAGE"');
    expect(action).toContain('DOCKER_PULL_MILLISECONDS=');
    expect(action).toContain('GITHUB_STEP_SUMMARY');
  });
});
