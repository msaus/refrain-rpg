import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Cloudflare PR Preview workflow', () => {
  it('uses the cloudflare environment for environment-scoped deployment credentials', () => {
    const workflowPath = resolve(process.cwd(), '.github/workflows/cloudflare-preview.yml');
    const workflow = readFileSync(workflowPath, 'utf8');
    const previewJobStart = workflow.indexOf('  preview:\n');
    expect(previewJobStart).toBeGreaterThanOrEqual(0);

    const nextTopLevelJob = /^  [A-Za-z0-9_-]+:/gm;
    nextTopLevelJob.lastIndex = previewJobStart + '  preview:'.length;
    const nextJobMatch = nextTopLevelJob.exec(workflow);
    const previewJob = workflow.slice(previewJobStart, nextJobMatch?.index ?? workflow.length);

    expect(previewJob).toMatch(/^    environment: cloudflare\s*$/m);
  });
  it('dispatches preview deployment to a workflow_dispatch run with deployment secrets', () => {
    const workflowPath = resolve(process.cwd(), '.github/workflows/cloudflare-preview.yml');
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toMatch(/workflow_dispatch:/);
    expect(workflow).toMatch(/dispatch:[\\s\\S]*?github\\.event_name == 'issue_comment'[\\s\\S]*?gh workflow run cloudflare-preview\\.yml/);

    const previewJobStart = workflow.indexOf('  preview:\\n');
    expect(previewJobStart).toBeGreaterThanOrEqual(0);
    const nextTopLevelJob = /^  [A-Za-z0-9_-]+:/gm;
    nextTopLevelJob.lastIndex = previewJobStart + '  preview:'.length;
    const nextJobMatch = nextTopLevelJob.exec(workflow);
    const previewJob = workflow.slice(previewJobStart, nextJobMatch?.index ?? workflow.length);

    expect(previewJob).toMatch(/if: github\\.event_name == 'workflow_dispatch'/);
    expect(previewJob).toMatch(/^    environment: cloudflare\\s*$/m);
  });

});
