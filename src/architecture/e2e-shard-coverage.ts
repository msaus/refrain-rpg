export type E2EWorkflowProject = 'chromium-desktop' | 'webkit-mobile' | 'visual-review';

export interface E2EShardManifest {
  tests: Array<{
    title: string;
    chromiumShard: string;
    webkitShard: string;
  }>;
  visualGroups: Array<{
    shard: string;
    characterIds: string[];
  }>;
  workflowGroups: Array<{
    project: E2EWorkflowProject;
    shard: string;
  }>;
}

const REQUIRED_VISUAL_CHARACTERS = [
  'leon',
  'seria',
  'rize',
  'gran',
  'gear',
  'asha',
  'zelevan'
] as const;

export function validateE2EShardCoverage(manifest: E2EShardManifest): string[] {
  const errors: string[] = [];
  const testTitles = new Set<string>();
  const assignedChromiumShards = new Set<string>();
  const assignedWebkitShards = new Set<string>();
  const workflowGroups = new Set<string>();

  for (const group of manifest.workflowGroups) {
    const key = `${group.project}:${group.shard}`;
    if (workflowGroups.has(key)) errors.push(`duplicate workflow group ${key}`);
    workflowGroups.add(key);
  }

  for (const test of manifest.tests) {
    if (testTitles.has(test.title)) errors.push(`duplicate test title: ${test.title}`);
    testTitles.add(test.title);

    if (!test.chromiumShard) {
      errors.push(`test "${test.title}" missing chromium shard`);
    } else {
      const key = `chromium-desktop:${test.chromiumShard}`;
      if (!workflowGroups.has(key)) errors.push(`unknown chromium-desktop shard ${test.chromiumShard}`);
      assignedChromiumShards.add(test.chromiumShard);
    }

    if (!test.webkitShard) {
      errors.push(`test "${test.title}" missing webkit shard`);
    } else {
      const key = `webkit-mobile:${test.webkitShard}`;
      if (!workflowGroups.has(key)) errors.push(`unknown webkit-mobile shard ${test.webkitShard}`);
      assignedWebkitShards.add(test.webkitShard);
    }
  }

  for (const group of manifest.workflowGroups) {
    if (group.project === 'chromium-desktop' && !assignedChromiumShards.has(group.shard)) {
      errors.push(`chromium-desktop shard ${group.shard} has no tests`);
    }
    if (group.project === 'webkit-mobile' && !assignedWebkitShards.has(group.shard)) {
      errors.push(`webkit-mobile shard ${group.shard} has no tests`);
    }
  }

  const visualGroupIds = new Set<string>();
  const visualCharacterIds = new Set<string>();
  for (const group of manifest.visualGroups) {
    if (visualGroupIds.has(group.shard)) errors.push(`duplicate visual group ${group.shard}`);
    visualGroupIds.add(group.shard);
    if (group.characterIds.length === 0) errors.push(`empty visual group ${group.shard}`);
    if (!workflowGroups.has(`visual-review:${group.shard}`)) {
      errors.push(`unknown visual-review shard ${group.shard}`);
    }
    for (const characterId of group.characterIds) {
      if (visualCharacterIds.has(characterId)) errors.push(`duplicate visual character ${characterId}`);
      visualCharacterIds.add(characterId);
    }
  }

  for (const characterId of REQUIRED_VISUAL_CHARACTERS) {
    if (!visualCharacterIds.has(characterId)) errors.push(`missing visual character ${characterId}`);
  }
  for (const characterId of visualCharacterIds) {
    if (!(REQUIRED_VISUAL_CHARACTERS as readonly string[]).includes(characterId)) {
      errors.push(`unknown visual character ${characterId}`);
    }
  }

  for (const group of manifest.workflowGroups) {
    if (group.project === 'visual-review' && !visualGroupIds.has(group.shard)) {
      errors.push(`visual-review shard ${group.shard} has no visual group`);
    }
  }

  return errors;
}
