export type VillagerProp = 'satchel' | 'staff' | 'tool-pack' | 'apothecary' | 'smith' | 'basket' | 'scholar' | 'guard';

export interface VillagerAppearance {
  readonly id: string;
  readonly role: string;
  readonly signature: string;
  readonly prop: VillagerProp;
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly scale: number;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/**
 * Eight village residents are intentionally not palette-only variants.
 * Gender-matched hair assets, profession-specific headwear and outfit tints
 * make their silhouettes readable even when viewed at gameplay camera distance.
 */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { id: 'merchant', role: '旅商人', signature: '肩掛け鞄と胸元の真鍮リング', prop: 'satchel', isFemale: false, isGuard: false, scale: 0.98, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { isFemale: true, isGuard: false, scale: 1.02, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { id: 'herbalist', role: '薬草師', signature: '腰の採集ナイフと薬草杖', prop: 'staff', isFemale: false, isGuard: false, scale: 0.94, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { isFemale: true, isGuard: false, scale: 1.0, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { id: 'tinkerer', role: '若い発明家', signature: '背負い工具箱', prop: 'tool-pack', isFemale: false, isGuard: false, scale: 0.96, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { isFemale: false, isGuard: false, scale: 1.04, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { id: 'apothecary', role: '薬師', signature: '腰に吊るした薬瓶', prop: 'apothecary', isFemale: true, isGuard: false, scale: 0.98, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { isFemale: false, isGuard: true, scale: 1.08, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;
{ id: 'blacksmith', role: '鍛冶職人', signature: '金床槌と厚い革前掛け', prop: 'smith', isFemale:export type VillagerProp = 'satchel' | 'staff' | 'tool-pack' | 'apothecary' | 'smith' | 'basket' | 'scholar' | 'guard';

export interface VillagerAppearance {
  readonly id: string;
  readonly role: string;
  readonly signature: string;
  readonly prop: VillagerProp;
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly scale: number;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/**
 * Eight village residents are intentionally not palette-only variants.
 * Gender-matched hair assets, profession-specific headwear and outfit tints
 * make their silhouettes readable even when viewed at gameplay camera distance.
 */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { id: 'merchant', role: '旅商人', signature: '肩掛け鞄と胸元の真鍮リング', prop: 'satchel', isFemale: false, isGuard: false, scale: 0.98, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { isFemale: true, isGuard: false, scale: 1.02, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { id: 'herbalist', role: '薬草師', signature: '腰の採集ナイフと薬草杖', prop: 'staff', isFemale: false, isGuard: false, scale: 0.94, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { id: 'farmer', role: '農家', signature: '収穫かご', prop: 'basket', isFemale: true, isGuard: false, scale: 1.0, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { id: 'tinkerer', role: '若い発明家', signature: '背負い工具箱', prop: 'tool-pack', isFemale: false, isGuard: false, scale: 0.96, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { isFemale: false, isGuard: false, scale: 1.04, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { id: 'apothecary', role: '薬師', signature: '腰に吊るした薬瓶', prop: 'apothecary', isFemale: true, isGuard: false, scale: 0.98, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { id: 'scholar', role: '研究者', signature: '古文書ケースと額のサークレット', prop: 'scholar', isFemale: false, isGuard: true, scale: 1.08, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;
{ id: 'guard', role: '村の衛兵', signature: '鉄兜・盾・槍', prop: 'guard', isFemale:export type VillagerProp = 'satchel' | 'staff' | 'tool-pack' | 'apothecary' | 'smith' | 'basket' | 'scholar' | 'guard';

export interface VillagerAppearance {
  readonly id: string;
  readonly role: string;
  readonly signature: string;
  readonly prop: VillagerProp;
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly scale: number;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/**
 * Eight village residents are intentionally not palette-only variants.
 * Gender-matched hair assets, profession-specific headwear and outfit tints
 * make their silhouettes readable even when viewed at gameplay camera distance.
 */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { id: 'merchant', role: '旅商人', signature: '肩掛け鞄と胸元の真鍮リング', prop: 'satchel', isFemale: false, isGuard: false, scale: 0.98, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { isFemale: true, isGuard: false, scale: 1.02, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { id: 'herbalist', role: '薬草師', signature: '腰の採集ナイフと薬草杖', prop: 'staff', isFemale: false, isGuard: false, scale: 0.94, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { isFemale: true, isGuard: false, scale: 1.0, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { id: 'tinkerer', role: '若い発明家', signature: '背負い工具箱', prop: 'tool-pack', isFemale: false, isGuard: false, scale: 0.96, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { isFemale: false, isGuard: false, scale: 1.04, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { id: 'apothecary', role: '薬師', signature: '腰に吊るした薬瓶', prop: 'apothecary', isFemale: true, isGuard: false, scale: 0.98, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { isFemale: false, isGuard: true, scale: 1.08, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;
{ id: 'blacksmith', role: '鍛冶職人', signature: '金床槌と厚い革前掛け', prop: 'smith', isFemale:export type VillagerProp = 'satchel' | 'staff' | 'tool-pack' | 'apothecary' | 'smith' | 'basket' | 'scholar' | 'guard';

export interface VillagerAppearance {
  readonly id: string;
  readonly role: string;
  readonly signature: string;
  readonly prop: VillagerProp;
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly scale: number;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/**
 * Eight village residents are intentionally not palette-only variants.
 * Gender-matched hair assets, profession-specific headwear and outfit tints
 * make their silhouettes readable even when viewed at gameplay camera distance.
 */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { id: 'merchant', role: '旅商人', signature: '肩掛け鞄と胸元の真鍮リング', prop: 'satchel', isFemale: false, isGuard: false, scale: 0.98, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { isFemale: true, isGuard: false, scale: 1.02, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { id: 'herbalist', role: '薬草師', signature: '腰の採集ナイフと薬草杖', prop: 'staff', isFemale: false, isGuard: false, scale: 0.94, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { id: 'farmer', role: '農家', signature: '収穫かご', prop: 'basket', isFemale: true, isGuard: false, scale: 1.0, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { id: 'tinkerer', role: '若い発明家', signature: '背負い工具箱', prop: 'tool-pack', isFemale: false, isGuard: false, scale: 0.96, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { isFemale: false, isGuard: false, scale: 1.04, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { id: 'apothecary', role: '薬師', signature: '腰に吊るした薬瓶', prop: 'apothecary', isFemale: true, isGuard: false, scale: 0.98, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { id: 'scholar', role: '研究者', signature: '古文書ケースと額のサークレット', prop: 'scholar', isFemale: false, isGuard: true, scale: 1.08, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;
