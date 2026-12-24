import { describe, expect, it } from 'vitest';
import { advanceDialogue, beginDialogue } from './dialogue';

describe('dialogue flow', () => {
  it('starts at the first line and preserves the supplied order', () => {
    const session = beginDialogue([
      { speaker: 'レオン', text: 'ここはどこだ？' },
      { speaker: 'セリア', text: 'わからない。でも一緒にいるよ。' }
    ]);
    expect(session?.index).toBe(0);
    expect(session?.lines[0].speaker).toBe('レオン');
  });

  it('advances one line at a time and closes after the final line', () => {
    const first = beginDialogue([
      { speaker: 'レオン', text: 'ここはどこだ？' },
      { speaker: 'セリア', text: 'わからない。' }
    ]);
    expect(first).not.toBeNull();
    const second = advanceDialogue(first!);
    expect(second?.index).toBe(1);
    expect(advanceDialogue(second!)).toBeNull();
  });

  it('does not create a session for empty dialogue', () => {
    expect(beginDialogue([])).toBeNull();
  });
});
