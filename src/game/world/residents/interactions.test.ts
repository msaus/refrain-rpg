import { describe, expect, it } from 'vitest';
import { VILLAGE_RESIDENT_INTERACTIONS, findNearestVillageResidentIndex } from './index';

describe('village resident interactions', () => {
  it('preserves the eight authored names and dialogue lines in roster order', () => {
    expect(VILLAGE_RESIDENT_INTERACTIONS).toEqual([
      { name: '商人', dialogue: '商人「森の霧が濃くなってから、旅人がめっきり減ったよ。早く元に戻るといいね」' },
      { name: '鍛冶職人', dialogue: '鍛冶職人「剣は振るう者の心を映す。焦らず、足元を見て戦うんだ」' },
      { name: '配達人', dialogue: '配達人「南の道の先で、青い光が一瞬だけ空に昇るのを見たんだ」' },
      { name: '薬師', dialogue: '薬師「時の乱れに触れた人は、古い記憶を夢に見ることがあるそうよ」' },
      { name: '大工', dialogue: '大工「遺跡の石は妙に冷たい。近づくと、木々まで静かになるんだ」' },
      { name: 'パン職人', dialogue: 'パン職人「焼きたてを食べていきなよ。旅の前には腹ごしらえが大事さ」' },
      { name: '学者', dialogue: '学者「村の古文書には『時環』という言葉がある。まだ解読の途中だよ」' },
      { name: '衛兵', dialogue: '衛兵「森へ向かうなら気をつけて。霧の中では、距離の感覚が狂うからな」' }
    ]);
  });

  it('selects the nearest resident inside the full 3D interaction radius', () => {
    const origin = { x: 0, y: 0, z: 0 };
    const residents = [
      { x: 2.4, y: 0, z: 0 },
      { x: 1.1, y: 0, z: 0 },
      { x: 0, y: 0, z: 2.1 }
    ];

    expect(findNearestVillageResidentIndex(origin, residents)).toBe(1);
  });

  it('uses vertical distance rather than only the ground-plane distance', () => {
    const origin = { x: 0, y: 0, z: 0 };
    const residents = [
      { x: 0, y: 3.1, z: 0 },
      { x: 1.2, y: 0, z: 0 }
    ];

    expect(findNearestVillageResidentIndex(origin, residents)).toBe(1);
  });

  it('does not select a resident exactly on the strict interaction radius', () => {
    expect(findNearestVillageResidentIndex(
      { x: 0, y: 0, z: 0 },
      [{ x: 2.8, y: 0, z: 0 }]
    )).toBe(-1);
  });

  it('returns the first roster index when residents are equally distant', () => {
    expect(findNearestVillageResidentIndex(
      { x: 0, y: 0, z: 0 },
      [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]
    )).toBe(0);
  });

  it('returns -1 for an empty resident roster', () => {
    expect(findNearestVillageResidentIndex({ x: 0, y: 0, z: 0 }, [])).toBe(-1);
  });
});
