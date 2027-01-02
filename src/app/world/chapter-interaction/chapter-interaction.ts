import type { DialogueLine } from '../../../game/dialogue';

export interface ChapterInteractionNearby {
  elder: boolean;
  forest: boolean;
  ruins: boolean;
  rize: boolean;
  king: boolean;
  gran: boolean;
  portal: boolean;
}

export interface NearbyResidentDialogue {
  name?: string;
  dialogue?: string;
}

export interface ChapterInteractionInput {
  chapterStage: number;
  nearby: ChapterInteractionNearby;
  resident: NearbyResidentDialogue | null;
}

export interface ChapterInteractionStatePatch {
  chapterStage?: number;
  memory?: number;
  hp?: number;
  mp?: number;
}

export type BattleVictoryPurpose = 'forest' | 'party-trial';

export type ChapterBattleVictoryOutcome =
  | {
      kind: 'message';
      statePatch: ChapterInteractionStatePatch;
      message: string;
    }
  | {
      kind: 'dialogue';
      statePatch: ChapterInteractionStatePatch;
      lines: DialogueLine[];
    };

/** Resolves authored chapter-story consequences after a battle victory. */
export function resolveChapterBattleVictory(
  purpose: BattleVictoryPurpose
): ChapterBattleVictoryOutcome {
  if (purpose === 'forest') {
    return {
      kind: 'message',
      statePatch: { chapterStage: 2, memory: 1 },
      message: '時蝕の獣を退けた！ 森に静けさが戻り、記憶片が姿を現した。'
    };
  }

  return {
    kind: 'dialogue',
    statePatch: { chapterStage: 7, memory: 4 },
    lines: [
      { speaker: 'グラン', text: '今の連携、見事だった。これなら時環の向こうでも戦える。' },
      { speaker: 'セリア', text: '三人の力が重なった時、時環が応えてくれたみたい。' },
      { speaker: 'レオン', text: 'ああ。ここからが本当の旅の始まりだ。行こう！' }
    ]
  };
}

export type ChapterInteractionDecision =
  | {
      kind: 'dialogue';
      lines: DialogueLine[];
      statePatch?: ChapterInteractionStatePatch;
    }
  | {
      kind: 'start-forest-battle';
      message: string;
    }
  | {
      kind: 'start-party-trial-battle';
      lines: DialogueLine[];
    }
  | {
      kind: 'message';
      message: string;
      statePatch?: ChapterInteractionStatePatch;
    };

const chapterObjectives = [
  '村長に近づいて「話す」',
  '森の青白い結晶に近づいて「調べる」',
  '遺跡の紫色の結晶に近づいて「調べる」',
  '南の道にいるリゼに近づいて「話す」',
  '東の王城前にいる王に近づいて「謁見する」',
  '王都の鍛冶場にいるグランに近づいて「話す」',
  '時環の前で3人の力を試そう',
  '時環を調べて次の時代へ',
  '第1章クリア'
] as const;

/** Returns the authored HUD objective for a chapter stage, if one exists. */
export function getChapterObjective(chapterStage: number): string | undefined {
  return chapterObjectives[chapterStage];
}

const guidanceMessages: Record<number, string> = {
  0: '村長の近くまで移動して「話す」を押そう',
  1: '森の青白い結晶まで移動して「調べる」を押そう',
  2: '遺跡の紫色の結晶まで移動して「調べる」を押そう',
  3: '南の道にいるリゼまで移動して「話す」を押そう',
  4: '東の王城前にいる王に会おう',
  5: '王都の鍛冶場にいるグランに会おう',
  6: '時環の前で3人の力を試そう',
  7: '時環を調べて次の時代へ進もう',
  8: '第1章クリア！'
};

/** Resolves the current chapter interaction without touching runtime or UI state. */
export function resolveChapterInteraction(
  input: ChapterInteractionInput
): ChapterInteractionDecision {
  const { chapterStage, nearby, resident } = input;

  if (chapterStage === 0 && nearby.elder) {
    return {
      kind: 'dialogue',
      statePatch: { chapterStage: 1 },
      lines: [
        { speaker: '村長', text: 'レオン、森の奥で時の流れが乱れている。近づいた者の記憶まで奪うほどじゃ。' },
        { speaker: '村長', text: '青白い光を見つけたら、慎重に調べておくれ。村の未来がかかっている。' }
      ]
    };
  }

  if (chapterStage === 1 && nearby.forest) {
    return {
      kind: 'start-forest-battle',
      message: '時蝕の獣が霧の中から現れた！ 攻撃ボタンで戦おう。'
    };
  }

  if (chapterStage === 2 && nearby.ruins) {
    return {
      kind: 'dialogue',
      statePatch: { chapterStage: 3, memory: 2 },
      lines: [
        { speaker: 'レオン', text: '壁画が光った……「時環を守る者、約束の場所へ」。これは誰に向けた言葉なんだ？' },
        { speaker: 'セリアの声', text: 'その言葉、どこかで聞いた気がする。ずっと昔から知っていたような……。' }
      ]
    };
  }

  if (chapterStage === 3 && nearby.rize) {
    return {
      kind: 'dialogue',
      statePatch: { chapterStage: 4, memory: 3 },
      lines: [
        { speaker: 'リゼ', text: 'やっと会えた。あなたには、失われた時間が見えるのね。' },
        { speaker: 'レオン', text: '君は何者だ？ どうして僕たちのことを知っている？' },
        { speaker: 'リゼ', text: '答えは時環の向こうにある。まずは、あの光輪を起動させましょう。' }
      ]
    };
  }

  if (chapterStage === 4 && nearby.king) {
    return {
      kind: 'dialogue',
      statePatch: { chapterStage: 5, memory: 4 },
      lines: [
        { speaker: '王', text: '……その顔立ち、その瞳。まさか、王妃に……いや、そんなはずはない。' },
        { speaker: 'レオン', text: '王妃をご存じなのですか？ セリアは僕の幼なじみです。' },
        { speaker: '王', text: '分かっている。そなたを王妃と呼ぶつもりはない。だが、なぜこれほど似ているのだ……。' },
        { speaker: 'セリア', text: '私はセリアです。誰かの代わりではありません。それだけは、覚えておいてください。' },
        { speaker: '王', text: '……そうだな。今は問うまい。森の奥の光輪を調べよ。そなたたちの来た道に関わるものかもしれぬ。' }
      ]
    };
  }

  if (chapterStage === 5 && nearby.gran) {
    return {
      kind: 'dialogue',
      statePatch: { chapterStage: 6, hp: 100, mp: 30 },
      lines: [
        { speaker: 'グラン', text: '王から話は聞いた。時環を調べるなら、道中の護衛は俺が引き受けよう。' },
        { speaker: 'レオン', text: 'どうしてそこまで協力してくれるんだ？' },
        { speaker: 'グラン', text: '昔、守れなかった仲間がいる。今度は目の前の仲間を見捨てたくない。それだけだ。' },
        { speaker: 'セリア', text: 'ありがとう、グラン。一緒に来てくれると心強いよ。' },
        { speaker: 'グラン', text: '礼は旅の途中で聞かせてもらう。さあ、時環へ向かおう。' }
      ]
    };
  }

  if (chapterStage === 6 && nearby.portal) {
    return {
      kind: 'start-party-trial-battle',
      lines: [
        { speaker: 'レオン', text: '時環が反応している……何かが向こう側から近づいてくる！' },
        { speaker: 'グラン', text: 'ここは俺たちの力を合わせる時だ。レオン、セリア、準備はいいか！' }
      ]
    };
  }

  if (chapterStage === 7 && nearby.portal) {
    return {
      kind: 'message',
      statePatch: { chapterStage: 8 },
      message: '時環がまばゆい光を放つ—— 第1章「時の目覚め」達成！ 王妃の謎は、まだ誰にも分からない。'
    };
  }

  if (resident) {
    return {
      kind: 'dialogue',
      lines: [{
        speaker: resident.name ?? '村人',
        text: resident.dialogue ?? 'この村に、また穏やかな時間が戻りますように。'
      }]
    };
  }

  return {
    kind: 'message',
    message: guidanceMessages[chapterStage] ?? guidanceMessages[8]
  };
}

export interface InteractionPromptInput {
  readonly nearby: Pick<ChapterInteractionNearby, 'elder' | 'rize' | 'king' | 'gran'>;
  readonly residentName: string | null;
}

/** Resolves the label shown for the highest-priority nearby interaction target. */
export function resolveInteractionPrompt(input: InteractionPromptInput): string {
  const { nearby, residentName } = input;

  if (nearby.elder) return '村長と話す';
  if (nearby.rize) return 'リゼと話す';
  if (nearby.king) return '王に謁見する';
  if (nearby.gran) return 'グランと話す';
  if (residentName !== null) return `${residentName}と話す`;
  return '調べる';
}
