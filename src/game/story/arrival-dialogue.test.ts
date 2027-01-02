import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARRIVAL_DIALOGUE_LINES } from './arrival-dialogue';

describe('arrival dialogue', () => {
  it('preserves the authored arrival dialogue in order', () => {
    expect(ARRIVAL_DIALOGUE_LINES).toEqual([
      { speaker: 'レオン', text: 'セリア！ 無事か？ ここは……研究施設じゃない。' },
      { speaker: 'セリア', text: 'うん、私は大丈夫。空気も景色も、私たちの時代とはまるで違うね。' },
      { speaker: 'レオン', text: '遠くに街が見える。まずは人を探して、ここがどこなのか確かめよう。' }
    ]);
  });

  it('is exposed by Game Story and consumed by the arrival transition', () => {
    const storyIndex = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    const mainSource = readFileSync(new URL('../../main.ts', import.meta.url), 'utf8');

    expect(storyIndex).toContain("export { ARRIVAL_DIALOGUE_LINES } from './arrival-dialogue';");
    expect(mainSource).toContain("ARRIVAL_DIALOGUE_LINES, getChapterObjective");
    expect(mainSource).toContain("from './game/story';");
    expect(mainSource).toContain('showDialogue(ARRIVAL_DIALOGUE_LINES)');
    expect(mainSource).not.toContain("showDialogue([\n      { speaker: 'レオン', text: 'セリア！ 無事か？");
  });
});
