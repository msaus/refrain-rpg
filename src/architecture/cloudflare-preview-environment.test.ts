import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Cloudflare PR Preview workflow', () => {
  const workflowPath = resolve(process.cwd(), '.github/workflows/cloudflare-preview.yml');

  it('uses the cloudflare environment for environment-scoped deployment credentials', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    const previewJobStart = workflow.indexOf('  preview:\\n');
    expect(previewJobStart).toBeGreaterThanOrEqual(0);

    const nextTopLevelJob = /^  [A-Za-z0-9_-]+:/gm;
    nextTopLevelJob.lastIndex = previewJobStart + '  preview:'.length;
    const nextJobMatch = nextTopLevelJob.exec(workflow);
    const previewJob = workflow.slice(previewJobStart, nextJobMatch?.index ?? workflow.length);

    expect(previewJob).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(previewJob).toMatch(/^    environment: cloudflare\\s*$/m);
    expect(previewJob).toContain('CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}');
    expect(previewJob).toContain('CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}');
  });

  it('dispatches owner-approved same-repository PR previews to a trusted workflow_dispatch run', () => {
    const workflow = readFileSync(workflowPath, 'utf8');
    expect(workflow).toContain('  workflow_dispatch:');
    expect(workflow).toContain('      pr_number:');
    expect(workflow).toContain('  dispatch:');
    expect(workflow).toContain("github.event.comment.author_association == 'OWNER'");
    expect(workflow).toContain("github.event.comment.body == '/preview'");
    expect(workflow).toContain('gh workflow run cloudflare-preview.yml');
    expect(workflow).toContain("if: github.event_name == 'issue_comment'");
    expect(workflow).toContain("if: github.event_name == 'workflow_dispatch'");
    expect(workflow).toContain('head_repo');
    expect(workflow).toContain('actions: write');

    const dispatchStart = workflow.indexOf('  dispatch:');
    const previewStart = workflow.indexOf('  preview:');
    const dispatchJob = workflow.slice(dispatchStart, previewStart);
    expect(dispatchJob).not.toContain('CLOUDFLARE_API_TOKEN');
    expect(dispatchJob).not.toContain('CLOUDFLARE_ACCOUNT_ID');
  });
});
