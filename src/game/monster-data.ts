export type MonsterEra = 'prehistoric' | 'medieval' | 'civilization' | 'collapse' | 'future' | 'time';
export type MonsterRank = 'normal' | 'elite' | 'boss';
export type Element = 'none' | 'fire' | 'water' | 'wind' | 'earth' | 'lightning' | 'light' | 'dark' | 'time';
export type ElementAffinity = 'weak' | 'resist' | 'immune';
export type MonsterActionKind = 'attack' | 'status' | 'support' | 'special';

export interface MonsterStats {
  hp: number;
  attack: number;
  defense: number;
  magic: number;
  speed: number;
}

export interface MonsterActionData {
  id: string;
  name: string;
  kind: MonsterActionKind;
  power: number;
  element: Element;
  statusEffect?: 'poison' | 'slow' | 'fear' | 'none';
  description: string;
}

export interface MonsterAiPhase {
  id: string;
  /** Enter this phase when current HP ratio is at or below this threshold. */
  belowHpRatio: number;
  actionCycle: readonly string[];
}

export interface MonsterData {
  id: string;
  name: string;
  era: MonsterEra;
  rank: MonsterRank;
  stats: MonsterStats;
  element: Element;
  affinities: Partial<Record<Element, ElementAffinity>>;
  actions: readonly MonsterActionData[];
  ai: {
    actionCycle: readonly string[];
    /** Sorted by belowHpRatio ascending; the first matching phase is selected. */
    phases?: readonly MonsterAiPhase[];
  };
  drops: readonly { itemId: string; chance: number }[];
  modelPath?: string;
  animationPaths?: Partial<Record<'idle' | 'alert' | 'attack' | 'death', string>>;
}

export interface SelectedMonsterAction {
  phaseId: string;
  action: MonsterActionData;
}

const forestWolfActions: readonly MonsterActionData[] = [
  { id: 'bite', name: '噛みつき', kind: 'attack', power: 1, element: 'none', description: '素早く距離を詰めて噛みつく。' },
  { id: 'pounce', name: '跳躍襲撃', kind: 'attack', power: 1.35, element: 'wind', description: '跳びかかり、風をまとった爪で切り裂く。' },
  { id: 'howl', name: '森の遠吠え', kind: 'support', power: 0, element: 'wind', description: '遠吠えで自身の攻撃意欲を高める。' }
];

export const MONSTER_CATALOG = {
  'forest-wolf': {
    id: 'forest-wolf', name: '森の狼', era: 'prehistoric', rank: 'normal',
    stats: { hp: 76, attack: 16, defense: 8, magic: 4, speed: 19 },
    element: 'wind', affinities: { fire: 'weak', wind: 'resist' },
    actions: forestWolfActions,
    ai: { actionCycle: ['bite', 'pounce', 'bite', 'howl'] },
    drops: [{ itemId: 'wolf-fang', chance: 0.45 }, { itemId: 'wild-hide', chance: 0.3 }],
    modelPath: '/assets/monsters/forest/forest-wolf.glb',
    animationPaths: {
      idle: '/assets/monsters/forest/animations/wolf-idle.glb',
      alert: '/assets/monsters/forest/animations/wolf-alert.glb',
      attack: '/assets/monsters/forest/animations/wolf-lunge.glb',
      death: '/assets/monsters/forest/animations/wolf-death.glb'
    }
  },
  'horned-boar': {
    id: 'horned-boar', name: '角イノシシ', era: 'prehistoric', rank: 'normal',
    stats: { hp: 118, attack: 21, defense: 14, magic: 2, speed: 9 },
    element: 'earth', affinities: { wind: 'weak', earth: 'resist' },
    actions: [
      { id: 'tusk', name: '突き上げ', kind: 'attack', power: 1, element: 'none', description: '大きな牙で正面を突き上げる。' },
      { id: 'charge', name: '大地の突進', kind: 'attack', power: 1.7, element: 'earth', description: '地面を蹴り、一直線に突進する。' }
    ],
    ai: { actionCycle: ['tusk', 'tusk', 'charge'] },
    drops: [{ itemId: 'boar-tusk', chance: 0.5 }, { itemId: 'wild-meat', chance: 0.35 }]
  },
  'forest-bee': {
    id: 'forest-bee', name: '森の蜂', era: 'prehistoric', rank: 'normal',
    stats: { hp: 48, attack: 13, defense: 4, magic: 8, speed: 23 },
    element: 'wind', affinities: { fire: 'weak', wind: 'resist' },
    actions: [
      { id: 'needle', name: '針攻撃', kind: 'attack', power: 0.85, element: 'none', description: '鋭い針で素早く刺す。' },
      { id: 'venom-sting', name: '毒針', kind: 'status', power: 0.9, element: 'earth', statusEffect: 'poison', description: '毒を含んだ針で攻撃する。' }
    ],
    ai: { actionCycle: ['needle', 'venom-sting', 'needle'] },
    drops: [{ itemId: 'forest-honey', chance: 0.4 }, { itemId: 'venom-sac', chance: 0.2 }]
  },
  'rock-giant': {
    id: 'rock-giant', name: '岩の巨人', era: 'prehistoric', rank: 'elite',
    stats: { hp: 260, attack: 25, defense: 23, magic: 5, speed: 5 },
    element: 'earth', affinities: { lightning: 'weak', earth: 'immune', water: 'resist' },
    actions: [
      { id: 'stone-fist', name: '岩拳', kind: 'attack', power: 1.2, element: 'earth', description: '巨腕を振り下ろす。' },
      { id: 'quake', name: '地割れ', kind: 'special', power: 1.5, element: 'earth', description: '足元の大地を揺るがす。' }
    ],
    ai: { actionCycle: ['stone-fist', 'stone-fist', 'quake'] },
    drops: [{ itemId: 'giant-core', chance: 0.25 }, { itemId: 'ancient-stone', chance: 0.6 }]
  },
  'skeleton-soldier': {
    id: 'skeleton-soldier', name: '骸骨兵', era: 'medieval', rank: 'normal',
    stats: { hp: 92, attack: 17, defense: 9, magic: 3, speed: 13 },
    element: 'dark', affinities: { light: 'weak', dark: 'resist' },
    actions: [
      { id: 'rusty-slash', name: '錆びた斬撃', kind: 'attack', power: 1, element: 'none', description: '古びた剣で斬りつける。' },
      { id: 'bone-guard', name: '骨の構え', kind: 'support', power: 0, element: 'dark', description: '骨を組み合わせて身を守る。' }
    ],
    ai: { actionCycle: ['rusty-slash', 'bone-guard', 'rusty-slash'] },
    drops: [{ itemId: 'old-bone', chance: 0.55 }, { itemId: 'rusty-sword-fragment', chance: 0.2 }]
  },
  'cursed-armor': {
    id: 'cursed-armor', name: '呪われた鎧', era: 'medieval', rank: 'elite',
    stats: { hp: 176, attack: 22, defense: 21, magic: 8, speed: 7 },
    element: 'dark', affinities: { light: 'weak', dark: 'resist' },
    actions: [
      { id: 'heavy-cleave', name: '重斬撃', kind: 'attack', power: 1.35, element: 'none', description: '全身の重みを乗せて斬る。' },
      { id: 'curse-wave', name: '呪詛の波動', kind: 'status', power: 0.8, element: 'dark', statusEffect: 'fear', description: '呪いの波動で恐怖を与える。' }
    ],
    ai: { actionCycle: ['heavy-cleave', 'curse-wave', 'heavy-cleave'] },
    drops: [{ itemId: 'cursed-metal', chance: 0.4 }, { itemId: 'dark-shard', chance: 0.25 }]
  },
  'mechanical-crawler': {
    id: 'mechanical-crawler', name: '機械走行兵器', era: 'civilization', rank: 'normal',
    stats: { hp: 154, attack: 22, defense: 16, magic: 12, speed: 12 },
    element: 'lightning', affinities: { water: 'weak', lightning: 'resist' },
    actions: [
      { id: 'clamp-crush', name: 'クランプ粉砕', kind: 'attack', power: 1.25, element: 'none', description: '大型クランプを振り下ろして押し潰す。' },
      { id: 'core-discharge', name: '炉心放電', kind: 'special', power: 1.35, element: 'lightning', description: '露出した炉心から帯電した衝撃波を放つ。' }
    ],
    ai: { actionCycle: ['clamp-crush', 'core-discharge', 'clamp-crush'] },
    drops: [{ itemId: 'machine-gear', chance: 0.5 }, { itemId: 'charged-core', chance: 0.25 }],
    modelPath: '/assets/monsters/civilization/mechanical-crawler.glb'
  },
  'mechanical-spider': {
    id: 'mechanical-spider', name: '機械蜘蛛', era: 'civilization', rank: 'normal',
    stats: { hp: 138, attack: 20, defense: 15, magic: 9, speed: 17 },
    element: 'lightning', affinities: { water: 'weak', lightning: 'resist' },
    actions: [
      { id: 'steel-leg', name: '鋼脚連打', kind: 'attack', power: 1.15, element: 'none', description: '鋼鉄の脚で連続して突く。' },
      { id: 'wire-snare', name: '拘束ワイヤー', kind: 'status', power: 0.7, element: 'lightning', statusEffect: 'slow', description: '帯電ワイヤーで動きを鈍らせる。' }
    ],
    ai: { actionCycle: ['steel-leg', 'wire-snare', 'steel-leg'] },
    drops: [{ itemId: 'machine-gear', chance: 0.5 }, { itemId: 'charged-coil', chance: 0.3 }]
  },
  'ancient-golem': {
    id: 'ancient-golem', name: '古代ゴーレム', era: 'civilization', rank: 'elite',
    stats: { hp: 285, attack: 27, defense: 27, magic: 12, speed: 6 },
    element: 'earth', affinities: { lightning: 'weak', earth: 'resist' },
    actions: [
      { id: 'guardian-punch', name: '守護者の拳', kind: 'attack', power: 1.3, element: 'earth', description: '巨大な拳で地面ごと叩きつける。' },
      { id: 'energy-beam', name: '古代光線', kind: 'special', power: 1.55, element: 'light', description: '胸部の炉心から光線を放つ。' }
    ],
    ai: { actionCycle: ['guardian-punch', 'guardian-punch', 'energy-beam'] },
    drops: [{ itemId: 'golem-core', chance: 0.35 }, { itemId: 'ancient-circuit', chance: 0.5 }]
  },
  'mutant-plant': {
    id: 'mutant-plant', name: '変異植物', era: 'collapse', rank: 'normal',
    stats: { hp: 152, attack: 21, defense: 13, magic: 15, speed: 10 },
    element: 'earth', affinities: { fire: 'weak', earth: 'resist', water: 'resist' },
    actions: [
      { id: 'thorn-whip', name: '棘の鞭', kind: 'attack', power: 1.1, element: 'earth', description: '伸ばした蔓で打ち据える。' },
      { id: 'spore-cloud', name: '胞子の霧', kind: 'status', power: 0.65, element: 'earth', statusEffect: 'poison', description: '毒胞子を周囲に散布する。' }
    ],
    ai: { actionCycle: ['thorn-whip', 'spore-cloud', 'thorn-whip'] },
    drops: [{ itemId: 'mutant-seed', chance: 0.5 }, { itemId: 'toxic-pollen', chance: 0.25 }]
  },
  'security-android': {
    id: 'security-android', name: '警備アンドロイド', era: 'future', rank: 'elite',
    stats: { hp: 194, attack: 26, defense: 19, magic: 18, speed: 18 },
    element: 'lightning', affinities: { water: 'weak', lightning: 'immune' },
    actions: [
      { id: 'pulse-shot', name: 'パルス射撃', kind: 'attack', power: 1.15, element: 'lightning', description: '高出力パルスを撃ち込む。' },
      { id: 'target-lock', name: '照準固定', kind: 'support', power: 0, element: 'none', description: '照準を固定し、次の攻撃を強化する。' }
    ],
    ai: { actionCycle: ['pulse-shot', 'target-lock', 'pulse-shot'] },
    drops: [{ itemId: 'android-circuit', chance: 0.45 }, { itemId: 'energy-cell', chance: 0.35 }]
  },
  'temporal-echo': {
    id: 'temporal-echo', name: '時間の残像', era: 'time', rank: 'elite',
    stats: { hp: 212, attack: 25, defense: 16, magic: 22, speed: 21 },
    element: 'time', affinities: { light: 'weak', time: 'resist', dark: 'resist' },
    actions: [
      { id: 'afterimage-cut', name: '残像斬り', kind: 'attack', power: 1.25, element: 'time', description: '時間差の斬撃を重ねる。' },
      { id: 'time-slip', name: '時滑り', kind: 'status', power: 0.8, element: 'time', statusEffect: 'slow', description: '相手の時間感覚をずらす。' }
    ],
    ai: { actionCycle: ['afterimage-cut', 'time-slip', 'afterimage-cut'] },
    drops: [{ itemId: 'time-fragment', chance: 0.45 }, { itemId: 'memory-dust', chance: 0.3 }]
  },
  'time-guardian': {
    id: 'time-guardian', name: '時空守護者', era: 'time', rank: 'boss',
    stats: { hp: 720, attack: 32, defense: 25, magic: 28, speed: 14 },
    element: 'time', affinities: { light: 'weak', time: 'immune', dark: 'resist' },
    actions: [
      { id: 'rift-claw', name: '裂界爪', kind: 'attack', power: 1.25, element: 'time', description: '空間の裂け目から爪を伸ばす。' },
      { id: 'time-pulse', name: '時蝕波', kind: 'special', power: 1.5, element: 'time', description: '広範囲に時蝕波を放つ。' },
      { id: 'chronal-collapse', name: '時環崩壊', kind: 'special', power: 2, element: 'time', description: '時環の力を解放する大技。' }
    ],
    ai: {
      actionCycle: ['rift-claw', 'time-pulse'],
      phases: [
        { id: 'fracture', belowHpRatio: 0.35, actionCycle: ['chronal-collapse', 'rift-claw'] },
        { id: 'awakened', belowHpRatio: 0.7, actionCycle: ['time-pulse', 'rift-claw', 'time-pulse'] }
      ]
    },
    drops: [{ itemId: 'guardian-core', chance: 1 }, { itemId: 'time-crystal', chance: 0.6 }]
  }
} satisfies Record<string, MonsterData>;

export type MonsterId = keyof typeof MONSTER_CATALOG;

export function getMonster(id: MonsterId): MonsterData {
  return MONSTER_CATALOG[id];
}

export function getElementMultiplier(monster: MonsterData, attackElement: Element): number {
  const affinity = monster.affinities[attackElement];
  if (affinity === 'weak') return 1.5;
  if (affinity === 'resist') return 0.5;
  if (affinity === 'immune') return 0;
  return 1;
}

export function calculateMonsterDamage(
  attack: number,
  defense: number,
  skillMultiplier: number,
  elementMultiplier: number
): number {
  if (elementMultiplier <= 0) return 0;
  const safeAttack = Number.isFinite(attack) ? Math.max(0, attack) : 0;
  const safeDefense = Number.isFinite(defense) ? Math.max(0, defense) : 0;
  const safeSkill = Number.isFinite(skillMultiplier) ? Math.max(0, skillMultiplier) : 0;
  const safeElement = Number.isFinite(elementMultiplier) ? Math.max(0, elementMultiplier) : 0;
  return Math.max(1, Math.floor((safeAttack - safeDefense) * safeSkill * safeElement));
}

export function selectMonsterAction(
  monster: MonsterData,
  turn: number,
  currentHpRatio = 1
): SelectedMonsterAction {
  const hpRatio = Number.isFinite(currentHpRatio) ? Math.min(1, Math.max(0, currentHpRatio)) : 1;
  const phase = monster.ai.phases?.find((candidate) => hpRatio <= candidate.belowHpRatio);
  const phaseId = phase?.id ?? 'default';
  const cycle = phase?.actionCycle ?? monster.ai.actionCycle;
  const safeTurn = Number.isFinite(turn) ? Math.max(0, Math.floor(turn)) : 0;
  const actionId = cycle[safeTurn % cycle.length] ?? monster.ai.actionCycle[0];
  const action = monster.actions.find((candidate) => candidate.id === actionId) ?? monster.actions[0];
  if (!action) throw new Error(`Monster ${monster.id} has no actions configured.`);
  return { phaseId, action };
}
