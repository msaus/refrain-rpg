export interface ResidentWorldPosition {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface VillageResidentInteraction {
  readonly name: string;
  readonly dialogue: string;
}

export const VILLAGE_RESIDENT_INTERACTIONS: readonly VillageResidentInteraction[] = [
  { name: '商人', dialogue: '商人「森の霧が濃くなってから、旅人がめっきり減ったよ。早く元に戻るといいね」' },
  { name: '鍛冶職人', dialogue: '鍛冶職人「剣は振るう者の心を映す。焦らず、足元を見て戦うんだ」' },
  { name: '配達人', dialogue: '配達人「南の道の先で、青い光が一瞬だけ空に昇るのを見たんだ」' },
  { name: '薬師', dialogue: '薬師「時の乱れに触れた人は、古い記憶を夢に見ることがあるそうよ」' },
  { name: '大工', dialogue: '大工「遺跡の石は妙に冷たい。近づくと、木々まで静かになるんだ」' },
  { name: 'パン職人', dialogue: 'パン職人「焼きたてを食べていきなよ。旅の前には腹ごしらえが大事さ」' },
  { name: '学者', dialogue: '学者「村の古文書には『時環』という言葉がある。まだ解読の途中だよ」' },
  { name: '衛兵', dialogue: '衛兵「森へ向かうなら気をつけて。霧の中では、距離の感覚が狂うからな」' }
];

/** Returns the nearest resident index inside the strict 3D interaction radius, or -1. */
export function findNearestVillageResidentIndex(
  origin: ResidentWorldPosition,
  residents: readonly ResidentWorldPosition[],
  radius = 2.8
): number {
  let nearestIndex = -1;
  let nearestDistance = radius;
  for (let index = 0; index < residents.length; index += 1) {
    const resident = residents[index];
    const dx = origin.x - resident.x;
    const dy = origin.y - resident.y;
    const dz = origin.z - resident.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  }
  return nearestIndex;
}
