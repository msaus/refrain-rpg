import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OPENING_DIALOGUE_LINES, type DialogueLine } from './index';

describe('opening dialogue content', () => {
  it('keeps the six authored speakers in the original sequence', () => {
    expect(OPENING_DIALOGUE_LINES.map((line: DialogueLine) => line.speaker)).toEqual([
      'ナレーション',
      'セリア',
      'レオン',
      '研究システム',
      'セリア',
      'ナレーション'
    ]);
  });

  it('preserves the exact opening story text in order', () => {
    expect(OPENING_DIALOGUE_LINES.map((line: DialogueLine) => line.text)).toEqual([
      '超未来。人類は時空エネルギーの観測に成功し、世界の歴史を記録する研究施設を築いていた。',
      'レオン、観測リングの出力が急上昇してる。昨日の予測値と全然違うよ！',
      '制御装置が応答しない……セリア、そこから離れて！',
      '警告。時空境界が崩壊。未知の時間座標を検出しました。',
      'レオン、手を離さないで！',
      '白い閃光が二人を包む。次に目を開けたとき、そこは見知らぬ森の近くだった。遠くには、城へ続く街道が見える。'
    ]);
  });

  it('uses the canonical dialogue source in the application instead of duplicating the lines', () => {
    const mainSource = readFileSync(new URL('../../main.ts', import.meta.url), 'utf8');

    expect(mainSource).toContain("import { DialogueSessionController, OPENING_DIALOGUE_LINES, type DialogueLine } from './game/dialogue';");
    expect(mainSource).toContain('narrativeScreens.renderOpening(openingIndex, OPENING_DIALOGUE_LINES)');
    expect(mainSource).toContain('openingIndex < OPENING_DIALOGUE_LINES.length - 1');
    expect(mainSource).not.toContain('const openingLines = [');
  });
});
