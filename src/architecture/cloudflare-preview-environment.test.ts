import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workflowPath = resolve(process.cwd(), '.github/workflows/cloudflare-preview.yml');

function getJob(workflow: string, name: string): string {
  const start = workflow.indexOf(`  ${name}:\n`);
  expect(start, `missing workflow job: ${name}`).toBeGreaterThanOrEqual(0);
  const nextTopLevelJob = /^  [A-Za-z0-9_-]+:/gm;
  nextTopLevelJob.lastIndex = start + name.length + 4;
  const nextJobMatch = nextTopLevelJob.exec(workflow);
  return workflow.slice(start, nextJobMatch?.index ?? workflow.length);
}

describe('Cloudflare PR Preview workflow', () => {
  it('uses trusted main configuration and environment-scoped credentials only in the deploy job', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const deployJob = getJob(workflow, 'deploy-preview');

    expect(workflow).toContain('  workflow_dispatch:');
    expect(deployJob).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(deployJob).toMatch(/^    environment: cloudflare\s*$/m);
    expect(deployJob).toContain('ref: main');
    expect(deployJob).toContain('actions/download-artifact@v7');
    expect(deployJob).toContain('npx wrangler deploy --name "$worker_name"');
    expect(deployJob).toMatch(/^      pull-requests: write\\s*$/m);
    expect(deployJob).toContain('CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}');
    expect(deployJob).toContain('CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}');
    expect(deployJob).not.toContain('npm run build');
  });

  it('dispatches owner-approved same-repository previews and builds PR code without secrets', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const dispatchJob = getJob(workflow, 'dispatch');
    const buildJob = getJob(workflow, 'build-preview');

    expect(workflow).toContain('  workflow_dispatch:');
    expect(workflow).toContain('      pr_number:');
    expect(dispatchJob).toContain("github.event.comment.author_association == 'OWNER'");
    expect(dispatchJob).toContain("github.event.comment.body == '/preview'");
    expect(dispatchJob).toContain('gh workflow run cloudflare-preview.yml');
    expect(dispatchJob).toContain('actions: write');
    expect(dispatchJob).toMatch(/^      pull-requests: write\\s*$/m);
    expect(buildJob).toMatch(/^      pull-requests: read\\s*$/m);
    expect(buildJob).not.toMatch(/^      pull-requests: write\\s*$/m);
    expect(dispatchJob).not.toContain('CLOUDFLARE_API_TOKEN');
    expect(dispatchJob).not.toContain('CLOUDFLARE_ACCOUNT_ID');

    expect(buildJob).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(buildJob).toContain('head_repo');
    expect(buildJob).toContain('npm run build');
    expect(buildJob).toContain('actions/upload-artifact@v7');
    expect(buildJob).not.toContain('environment: cloudflare');
    expect(buildJob).not.toContain('CLOUDFLARE_API_TOKEN');
    expect(buildJob).not.toContain('CLOUDFLARE_ACCOUNT_ID');
  });
});
