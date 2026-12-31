import outfitsRaw from '../data/outfitsCatalog.json';
import type { ShopItem, WardrobeSlot } from '../types/game';

export type OutfitAttachTarget =
  | 'Anchor_Hat'
  | 'Anchor_Glasses'
  | 'Anchor_Collar'
  | 'Anchor_Outfit'
  | 'Spine'
  | 'Neck'
  | 'Head'
  | 'Body';

export interface OutfitItemDef {
  id: string;
  slot: WardrobeSlot;
  name: string;
  iconPath: string;
  price: number;
  glbPath: string | null;
  attachTo: OutfitAttachTarget;
  offset: [number, number, number];
  rotation: [number, number, number];
  scale: number | [number, number, number];
  color: string;
  accentColor?: string;
}

export const OUTFITS_CATALOG = outfitsRaw as OutfitItemDef[];

const OUTFIT_BY_ID = new Map<string, OutfitItemDef>(OUTFITS_CATALOG.map((item) => [item.id, item]));

export function getOutfitById(id: string | null | undefined): OutfitItemDef | null {
  if (!id) return null;
  return OUTFIT_BY_ID.get(id) ?? null;
}

export function getOutfitsForSlot(slot: WardrobeSlot): OutfitItemDef[] {
  return OUTFITS_CATALOG.filter((item) => item.slot === slot);
}

export function outfitToShopItem(def: OutfitItemDef): ShopItem {
  return {
    id: def.id,
    name: def.name,
    iconPath: def.iconPath,
    price: def.price,
    category: 'clothing',
    slot: def.slot,
    color: def.color,
    accentColor: def.accentColor
  };
}

export function getAllCatalogOutfitItems(): ShopItem[] {
  return OUTFITS_CATALOG.map(outfitToShopItem);
}

