import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Cloudflare PR Preview workflow', () => {
  it('uses the cloudflare environment for environment-scoped deployment credentials', () => {
    const workflowPath = resolve(process.cwd(), '.github/workflows/cloudflare-preview.yml');
    const workflow = readFileSync(workflowPath, 'utf8');
    const previewJobStart = workflow.indexOf('  preview:\n');
    expect(previewJobStart).toBeGreaterThanOrEqual(0);

    const nextJobStart = workflow.indexOf('\n  ', previewJobStart + '  preview:\n'.length);
    const previewJob = workflow.slice(previewJobStart, nextJobStart < 0 ? undefined : nextJobStart);

    expect(previewJob).toMatch(/^    environment: cloudflare\s*$/m);
  });
});
