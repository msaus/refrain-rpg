export type VillagerProp = 'satchel' | 'staff' | 'tool-pack' | 'apothecary' | 'smith' | 'basket' | 'scholar' | 'guard';

export interface VillagerAppearance {
  readonly id: string;
  readonly role: string;
  readonly silhouette: string;
  readonly bodyScale: readonly [number, number, number];
  readonly scale: number;
  /** Authored final world height; keeps profession silhouettes distinct while standardizing feet. */
  readonly targetHeight: number;
  readonly prop: VillagerProp;
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/** Eight residents with distinct proportions, silhouette cues and profession props. */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { id: 'merchant', targetHeight: 1.75, role: '旅商人', silhouette: '標準体格。斜め掛け鞄で胸から腰に斜線を作る。', bodyScale: [1.0, 1.0, 0.96], scale: 1.0, prop: 'satchel', isFemale: false, isGuard: false, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { id: 'herbalist', targetHeight: 1.86, role: '薬草師', silhouette: '細身で背が高い。長髪と縦長の採集杖。', bodyScale: [0.9, 1.08, 0.9], scale: 1.02, prop: 'staff', isFemale: true, isGuard: false, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { id: 'tinkerer', targetHeight: 1.48, role: '若い発明家', silhouette: '小柄で前傾。背中の工具箱で上半身の奥行きが大きい。', bodyScale: [0.88, 0.9, 1.04], scale: 0.92, prop: 'tool-pack', isFemale: false, isGuard: false, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { id: 'apothecary', targetHeight: 1.68, role: '薬師', silhouette: '丸みのある中背。まとめ髪と腰の薬瓶。', bodyScale: [1.02, 0.98, 1.0], scale: 0.99, prop: 'apothecary', isFemale: true, isGuard: false, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { id: 'blacksmith', targetHeight: 1.72, role: '鍛冶職人', silhouette: '肩幅と胴に厚みのある低重心。髭と前掛け。', bodyScale: [1.12, 0.98, 1.08], scale: 1.04, prop: 'smith', isFemale: false, isGuard: false, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { id: 'farmer', targetHeight: 1.74, role: '農家', silhouette: 'がっしりした中背。広めの胴と収穫かご。', bodyScale: [1.08, 1.02, 1.04], scale: 1.03, prop: 'basket', isFemale: false, isGuard: false, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { id: 'scholar', targetHeight: 1.9, role: '研究者', silhouette: '細身で長身。縦長の体格と額のサークレット。', bodyScale: [0.88, 1.14, 0.88], scale: 1.06, prop: 'scholar', isFemale: true, isGuard: false, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { id: 'guard', targetHeight: 1.98, role: '村の衛兵', silhouette: '最も大柄で幅広い。鉄兜・盾・槍で輪郭を広げる。', bodyScale: [1.14, 1.08, 1.12], scale: 1.1, prop: 'guard', isFemale: false, isGuard: true, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;
