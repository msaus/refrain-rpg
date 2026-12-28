export type CharacterDesignId = 'leon' | 'seria' | 'rize' | 'gran' | 'gear' | 'asha' | 'zelevan';

export interface CharacterDesign {
  id: CharacterDesignId;
  name: string;
  role: string;
  silhouette: string;
  bodyScale: readonly [number, number, number];
  palette: { primary: string; secondary: string; accent: string; hair: string };
  hair: string;
  costume: string;
  signature: string;
  weapon: string;
}

/**
 * Original visual bible for the seven playable characters.
 * Silhouette and costume language are deliberately distinct; palette is only
 * one part of each design and must never be used as the sole differentiator.
 */
export const CHARACTER_DESIGNS: Record<CharacterDesignId, CharacterDesign> = {
  leon: {
    id: 'leon', name: 'レオン', role: '超未来出身の剣士・主人公',
    silhouette: '標準〜やや長身。片側に流した短髪、斜めに走る胸当て、片側だけ大きい肩装甲、短い後ろ布。',
    bodyScale: [0.96, 1.04, 0.94],
    palette: { primary: '#263d59', secondary: '#172333', accent: '#d7b66a', hair: '#20212b' },
    hair: '前髪を右へ流した短い束感ヘア。後頭部はすっきり。',
    costume: '未来素材を騎士時代で補修した濃紺の軽装。胸に斜めの銀ライン、片肩の非対称装甲。',
    signature: '背中で左に流れる短い布と、青白く発光する細身の片手剣。',
    weapon: '片手剣'
  },
  seria: {
    id: 'seria', name: 'セリア', role: '超未来出身の回復・支援役',
    silhouette: '細身でやや長身。腰まで届く二股の編み込み髪、長い袖、後方へ広がる二枚布。',
    bodyScale: [0.88, 1.08, 0.9],
    palette: { primary: '#477f91', secondary: '#d9e8e5', accent: '#d6b66d', hair: '#d9b7a2' },
    hair: '淡い灰桜色のロング。左右の細い編み込みを胸前へ垂らし、後ろ髪は二股に分ける。',
    costume: '青緑のハイウエスト旅装。白い長袖と肩から流れる二枚の薄布。王冠・王族記章は付けない。',
    signature: '胸元の小さな時空結晶と、先端が二股に分かれた細身の魔法杖。',
    weapon: '共鳴杖'
  },
  rize: {
    id: 'rize', name: 'リゼ', role: '文明時代の発明家',
    silhouette: '小柄で前傾気味。大きな片眼ゴーグル、跳ねた短髪、背中の四角い工具パック。',
    bodyScale: [0.82, 0.88, 0.86],
    palette: { primary: '#8b6b9e', secondary: '#35404b', accent: '#e3b65f', hair: '#c9e6e6' },
    hair: '青白いショートボブに、片側だけ長い跳ね束。',
    costume: '紫の短い作業ジャケット、革の工具ベルト、片腕だけの耐熱ガントレット。',
    signature: '背中の角張った工具パックと、手持ちの折り畳み式発明銃。',
    weapon: '発明銃・装置'
  },
  gran: {
    id: 'gran', name: 'グラン', role: '騎士時代の守備役',
    silhouette: '7人で最も幅広く重厚。低い重心、角張った肩当て、膝までの前垂れ。',
    bodyScale: [1.22, 1.02, 1.14],
    palette: { primary: '#435b69', secondary: '#29343d', accent: '#c5a45f', hair: '#292d32' },
    hair: '短く刈り込んだ黒髪。顎に短い整えた髭。',
    costume: 'くすんだ青鉄色の重装鎧。革の帯と大きな胸板、左腕に幅広の盾。',
    signature: '背丈ほどの大剣と、傷の入った大型の角盾。',
    weapon: '大剣・盾'
  },
  gear: {
    id: 'gear', name: 'ギア', role: '崩壊時代で発見される機械生命体',
    silhouette: '人間より幅広い胴体、球状の関節、片腕が大型クランプ。頭部は顔でなく横長の発光センサー。',
    bodyScale: [1.16, 1.08, 1.12],
    palette: { primary: '#647985', secondary: '#26333a', accent: '#77d7ce', hair: '#26333a' },
    hair: '髪なし。頭部に横長のシアン発光センサーと左右の放熱フィン。',
    costume: '継ぎはぎの装甲板。胸の中央に露出した円形コア、片側に配線と補修パネル。',
    signature: '右腕の大型クランプと、背面の二本の短い排熱フィン。',
    weapon: '機械腕・電磁モジュール'
  },
  asha: {
    id: 'asha', name: 'アシャ', role: '原始時代の狩人',
    silhouette: '小柄で筋肉質、前傾の低重心。高い位置の短いポニーテール、片脚だけの毛皮ガード。',
    bodyScale: [0.94, 0.96, 0.88],
    palette: { primary: '#a65f3d', secondary: '#4a4935', accent: '#d5b16b', hair: '#38251e' },
    hair: '濃い赤褐色の高いポニーテール。額に細い編み込み。',
    costume: '赤土色と深緑の狩猟服。片肩だけ毛皮、骨と木の小さな護符、左右非対称の脚当て。',
    signature: '腰の獣牙ポーチと、左右で長さの違う双短剣。',
    weapon: '双短剣・狩猟爪'
  },
  zelevan: {
    id: 'zelevan', name: 'ゼルヴァン', role: '時空魔術師',
    silhouette: '非常に細身で長身。頭身高め、床近くまで垂れる縦長の外套、浮遊する肩布。',
    bodyScale: [0.9, 1.2, 0.88],
    palette: { primary: '#3d315b', secondary: '#171b31', accent: '#8e83d8', hair: '#b7bfd8' },
    hair: '青白い長髪を後ろで一つに束ね、顔の片側を長い前髪で隠す。',
    costume: '濃紫の長外套に星図の刺繍。襟は高く、裾は左右で長さが異なる。',
    signature: '先端に時空環が浮く長杖と、背後に浮遊する三枚の薄い結晶片。',
    weapon: '時空杖・魔導書'
  }
};

export const PLAYABLE_CHARACTER_ORDER: CharacterDesignId[] = [
  'leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'
];
