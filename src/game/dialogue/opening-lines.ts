import type { DialogueLine } from './dialogue-line';

/** Authored opening-scene dialogue, kept separate from application progression state. */
export const OPENING_DIALOGUE_LINES: readonly DialogueLine[] = [
  {
    speaker: 'ナレーション',
    text: '超未来。人類は時空エネルギーの観測に成功し、世界の歴史を記録する研究施設を築いていた。'
  },
  {
    speaker: 'セリア',
    text: 'レオン、観測リングの出力が急上昇してる。昨日の予測値と全然違うよ！'
  },
  {
    speaker: 'レオン',
    text: '制御装置が応答しない……セリア、そこから離れて！'
  },
  {
    speaker: '研究システム',
    text: '警告。時空境界が崩壊。未知の時間座標を検出しました。'
  },
  {
    speaker: 'セリア',
    text: 'レオン、手を離さないで！'
  },
  {
    speaker: 'ナレーション',
    text: '白い閃光が二人を包む。次に目を開けたとき、そこは見知らぬ森の近くだった。遠くには、城へ続く街道が見える。'
  }
] as const;
