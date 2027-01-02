import { describe, expect, it } from 'vitest';
import { resolveChapterInteraction } from './index';

const noNearby = {
  elder: false,
  forest: false,
  ruins: false,
  rize: false,
  king: false,
  gran: false,
  portal: false
};

function resolve(chapterStage: number, nearby: Partial<typeof noNearby> = {}, resident: { name?: string; dialogue?: string } | null = null) {
  return resolveChapterInteraction({
    chapterStage,
    nearby: { ...noNearby, ...nearby },
    resident
  });
}

describe('chapter interaction resolver', () => {
  it('starts chapter one dialogue when the elder is nearby before resident fallback', () => {
    const decision = resolve(0, { elder: true }, { name: '村人', dialogue: 'resident' });
    expect(decision).toMatchObject({
      kind: 'dialogue',
      statePatch: { chapterStage: 1 },
      lines: [
        { speaker: '村長', text: 'レオン、森の奥で時の流れが乱れている。近づいた者の記憶まで奪うほどじゃ。' },
        { speaker: '村長', text: '青白い光を見つけたら、慎重に調べておくれ。村の未来がかかっている。' }
      ]
    });
  });

  it('returns a forest encounter command at chapter stage one', () => {
    expect(resolve(1, { forest: true })).toEqual({
      kind: 'start-forest-battle',
      message: '時蝕の獣が霧の中から現れた！ 攻撃ボタンで戦おう。'
    });
  });

  it('advances memory after the ruin dialogue', () => {
    expect(resolve(2, { ruins: true })).toMatchObject({
      kind: 'dialogue',
      statePatch: { chapterStage: 3, memory: 2 },
      lines: [
        { speaker: 'レオン', text: '壁画が光った……「時環を守る者、約束の場所へ」。これは誰に向けた言葉なんだ？' },
        { speaker: 'セリアの声', text: 'その言葉、どこかで聞いた気がする。ずっと昔から知っていたような……。' }
      ]
    });
  });

  it('advances to the Rize conversation at chapter stage three', () => {
    expect(resolve(3, { rize: true })).toMatchObject({
      kind: 'dialogue',
      statePatch: { chapterStage: 4, memory: 3 },
      lines: [
        { speaker: 'リゼ', text: 'やっと会えた。あなたには、失われた時間が見えるのね。' },
        { speaker: 'レオン', text: '君は何者だ？ どうして僕たちのことを知っている？' },
        { speaker: 'リゼ', text: '答えは時環の向こうにある。まずは、あの光輪を起動させましょう。' }
      ]
    });
  });

  it('preserves the king scene and its stage update', () => {
    const decision = resolve(4, { king: true });
    expect(decision).toEqual({
      kind: 'dialogue',
      statePatch: { chapterStage: 5, memory: 4 },
      lines: [
        { speaker: '王', text: '……その顔立ち、その瞳。まさか、王妃に……いや、そんなはずはない。' },
        { speaker: 'レオン', text: '王妃をご存じなのですか？ セリアは僕の幼なじみです。' },
        { speaker: '王', text: '分かっている。そなたを王妃と呼ぶつもりはない。だが、なぜこれほど似ているのだ……。' },
        { speaker: 'セリア', text: '私はセリアです。誰かの代わりではありません。それだけは、覚えておいてください。' },
        { speaker: '王', text: '……そうだな。今は問うまい。森の奥の光輪を調べよ。そなたたちの来た道に関わるものかもしれぬ。' }
      ]
    });
  });

  it('restores party resources and advances after the Gran conversation', () => {
    const decision = resolve(5, { gran: true });
    expect(decision).toMatchObject({ kind: 'dialogue', statePatch: { chapterStage: 6, hp: 100, mp: 30 } });
    expect(decision).toEqual({
      kind: 'dialogue',
      statePatch: { chapterStage: 6, hp: 100, mp: 30 },
      lines: [
        { speaker: 'グラン', text: '王から話は聞いた。時環を調べるなら、道中の護衛は俺が引き受けよう。' },
        { speaker: 'レオン', text: 'どうしてそこまで協力してくれるんだ？' },
        { speaker: 'グラン', text: '昔、守れなかった仲間がいる。今度は目の前の仲間を見捨てたくない。それだけだ。' },
        { speaker: 'セリア', text: 'ありがとう、グラン。一緒に来てくれると心強いよ。' },
        { speaker: 'グラン', text: '礼は旅の途中で聞かせてもらう。さあ、時環へ向かおう。' }
      ]
    });
  });

  it('returns a distinct party-trial command at the portal', () => {
    expect(resolve(6, { portal: true })).toEqual({
      kind: 'start-party-trial-battle',
      lines: [
        { speaker: 'レオン', text: '時環が反応している……何かが向こう側から近づいてくる！' },
        { speaker: 'グラン', text: 'ここは俺たちの力を合わせる時だ。レオン、セリア、準備はいいか！' }
      ]
    });
  });

  it('marks chapter one complete only when the stage-seven portal is nearby', () => {
    expect(resolve(7, { portal: true })).toEqual({
      kind: 'message',
      statePatch: { chapterStage: 8 },
      message: '時環がまばゆい光を放つ—— 第1章「時の目覚め」達成！ 王妃の謎は、まだ誰にも分からない。'
    });
  });

  it('uses the nearest resident dialogue before generic guidance', () => {
    expect(resolve(8, {}, { name: '旅人', dialogue: '道が東へ続いています。' })).toEqual({
      kind: 'dialogue',
      lines: [{ speaker: '旅人', text: '道が東へ続いています。' }]
    });
  });

  it('returns the stage-specific guidance when no story target or resident is nearby', () => {
    expect(resolve(6)).toEqual({
      kind: 'message',
      message: '時環の前で3人の力を試そう'
    });
  });

  it('preserves every chapter-stage guidance prompt', () => {
    const cases: Array<[number, string]> = [
      [0, '村長の近くまで移動して「話す」を押そう'],
      [1, '森の青白い結晶まで移動して「調べる」を押そう'],
      [2, '遺跡の紫色の結晶まで移動して「調べる」を押そう'],
      [3, '南の道にいるリゼまで移動して「話す」を押そう'],
      [4, '東の王城前にいる王に会おう'],
      [5, '王都の鍛冶場にいるグランに会おう'],
      [6, '時環の前で3人の力を試そう'],
      [7, '時環を調べて次の時代へ進もう'],
      [8, '第1章クリア！']
    ];
    for (const [chapterStage, message] of cases) {
      expect(resolve(chapterStage)).toEqual({ kind: 'message', message });
    }
  });

  it('uses resident fallback defaults when resident text is absent', () => {
    expect(resolve(8, {}, {})).toEqual({
      kind: 'dialogue',
      lines: [{ speaker: '村人', text: 'この村に、また穏やかな時間が戻りますように。' }]
    });
  });
});
