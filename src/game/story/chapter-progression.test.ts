import { describe, expect, it } from 'vitest';
import {
  getChapterObjective,
  resolveChapterBattleVictory,
  resolveChapterInteraction
} from './index';

const noNearby = {
  elder: false,
  forest: false,
  ruins: false,
  rize: false,
  king: false,
  gran: false,
  portal: false
};

describe('Game Story chapter progression', () => {
  it('prioritizes the stage-specific elder story over resident fallback', () => {
    expect(resolveChapterInteraction({
      chapterStage: 0,
      nearby: { ...noNearby, elder: true },
      resident: { name: '村人', dialogue: 'resident fallback' }
    })).toMatchObject({
      kind: 'dialogue',
      statePatch: { chapterStage: 1 },
      lines: [
        { speaker: '村長', text: 'レオン、森の奥で時の流れが乱れている。近づいた者の記憶まで奪うほどじゃ。' },
        { speaker: '村長', text: '青白い光を見つけたら、慎重に調べておくれ。村の未来がかかっている。' }
      ]
    });
  });

  it('returns the party trial battle intent at the portal in stage six', () => {
    expect(resolveChapterInteraction({
      chapterStage: 6,
      nearby: { ...noNearby, portal: true },
      resident: null
    })).toEqual({
      kind: 'start-party-trial-battle',
      lines: [
        { speaker: 'レオン', text: '時環が反応している……何かが向こう側から近づいてくる！' },
        { speaker: 'グラン', text: 'ここは俺たちの力を合わせる時だ。レオン、セリア、準備はいいか！' }
      ]
    });
  });

  it('uses the resident fallback and preserves missing-text defaults', () => {
    expect(resolveChapterInteraction({
      chapterStage: 8,
      nearby: noNearby,
      resident: {}
    })).toEqual({
      kind: 'dialogue',
      lines: [{ speaker: '村人', text: 'この村に、また穏やかな時間が戻りますように。' }]
    });
  });

  it('returns distinct authored battle victory outcomes and state patches', () => {
    expect(resolveChapterBattleVictory('forest')).toEqual({
      kind: 'message',
      statePatch: { chapterStage: 2, memory: 1 },
      message: '時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。'
    });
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

  it('returns authored chapter objectives and undefined for invalid stages', () => {
    expect(getChapterObjective(0)).toBe('村長に近づいて「話す」');
    expect(getChapterObjective(8)).toBe('第1章クリア');
    expect(getChapterObjective(-1)).toBeUndefined();
    expect(getChapterObjective(9)).toBeUndefined();
  });
});
