import { describe, expect, it } from 'vitest';
import { resolveChapterBattleVictory } from './index';

describe('chapter battle victory outcome', () => {
  it('returns the exact forest victory story outcome', () => {
    expect(resolveChapterBattleVictory('forest')).toEqual({
      kind: 'message',
      statePatch: { chapterStage: 2, memory: 1 },
      message: '時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。'
    });
  });

  it('returns the party-trial victory dialogue in authored order', () => {
    expect(resolveChapterBattleVictory('party-trial')).toEqual({
      kind: 'dialogue',
      statePatch: { chapterStage: 7, memory: 4 },
      lines: [
        { speaker: 'グラン', text: '今の連携、見事だった。これなら時環の向こうでも戦える。' },
        { speaker: 'セリア', text: '三人の力が重なった時、時環が応えてくれたみたい。' },
        { speaker: 'レオン', text: 'ああ。ここからが本当の旅の始まりだ。行こう！' }
      ]
    });
  });

  it('returns independent state patches and dialogue arrays for repeated calls', () => {
    const firstForest = resolveChapterBattleVictory('forest');
    const secondForest = resolveChapterBattleVictory('forest');
    const firstTrial = resolveChapterBattleVictory('party-trial');
    const secondTrial = resolveChapterBattleVictory('party-trial');

    expect(firstForest).not.toBe(secondForest);
    expect(firstForest.statePatch).not.toBe(secondForest.statePatch);
    expect(firstTrial).not.toBe(secondTrial);
    expect(firstTrial.statePatch).not.toBe(secondTrial.statePatch);
    if (firstTrial.kind !== 'dialogue' || secondTrial.kind !== 'dialogue') {
      throw new Error('Expected party-trial dialogue outcomes');
    }
    expect(firstTrial.lines).not.toBe(secondTrial.lines);
    expect(firstTrial.lines[0]).not.toBe(secondTrial.lines[0]);
  });
});
