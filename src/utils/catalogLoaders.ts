import furnitureRaw from '../data/furnitureCatalog.json';
import surfacesRaw from '../data/surfacesCatalog.json';
import type { ActiveRoom, EquippedDecorByRoom, ShopItem } from '../types/game';

export interface FurnitureItemDef {
  id: string;
  room: ActiveRoom;
  slot: string;
  name: string;
  iconPath: string;
  price: number;
  isDefault: boolean;
  color: string;
  accentColor: string;
  trimColor?: string;
  glbPath: string | null;
  glbScale?: number | [number, number, number];
  glbOffset?: [number, number, number];
  glbRotationY?: number;
}

export interface SurfaceItemDef {
  id: string;
  slot: 'wallpaper' | 'floor';
  rooms: ActiveRoom[];
  defaultFor?: ActiveRoom[];
  name: string;
  iconPath: string;
  price: number;
  texturePath: string;
  repeat: [number, number];
  tint?: string;
  roughness?: number;
  metalness?: number;
}

export const FURNITURE_CATALOG = furnitureRaw as FurnitureItemDef[];
export const SURFACES_CATALOG = surfacesRaw as SurfaceItemDef[];

const FURNITURE_BY_ID = new Map<string, FurnitureItemDef>(FURNITURE_CATALOG.map((item) => [item.id, item]));
const SURFACE_BY_ID = new Map<string, SurfaceItemDef>(SURFACES_CATALOG.map((item) => [item.id, item]));

export function isSurfaceSlot(slot: string): slot is 'wallpaper' | 'floor' {
  return slot === 'wallpaper' || slot === 'floor';
}

export function getFurnitureForSlot(room: ActiveRoom, slot: string): FurnitureItemDef[] {
  const list = FURNITURE_CATALOG.filter((i) => i.room === room && i.slot === slot);
  return [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export function getDefaultFurniture(room: ActiveRoom, slot: string): FurnitureItemDef | null {
  const items = getFurnitureForSlot(room, slot);
  return items.find((i) => i.isDefault) ?? items[0] ?? null;
}

export function getEquippedFurniture(
  room: ActiveRoom,
  slot: string,
  equippedDecorByRoom: EquippedDecorByRoom
): FurnitureItemDef | null {
  const equippedId = equippedDecorByRoom[room]?.[slot];
  if (equippedId) {
    const found = FURNITURE_BY_ID.get(equippedId);
    if (found && found.room === room && found.slot === slot) return found;
  }
  return getDefaultFurniture(room, slot);
}

export function isDefaultSurfaceForRoom(item: SurfaceItemDef, room: ActiveRoom): boolean {
  return Boolean(item.defaultFor?.includes(room));
}

export function getSurfacesForSlot(room: ActiveRoom, slot: 'wallpaper' | 'floor'): SurfaceItemDef[] {
  const list = SURFACES_CATALOG.filter((i) => i.slot === slot && i.rooms.includes(room));
  return [...list].sort((a, b) => Number(isDefaultSurfaceForRoom(b, room)) - Number(isDefaultSurfaceForRoom(a, room)));
}

export function getDefaultSurface(room: ActiveRoom, slot: 'wallpaper' | 'floor'): SurfaceItemDef | null {
  const items = getSurfacesForSlot(room, slot);
  return items.find((i) => isDefaultSurfaceForRoom(i, room)) ?? items[0] ?? null;
}

export function getEquippedSurface(
  room: ActiveRoom,
  slot: 'wallpaper' | 'floor',
  equippedDecorByRoom: EquippedDecorByRoom
): SurfaceItemDef | null {
  const equippedId = equippedDecorByRoom[room]?.[slot];
  if (equippedId) {
    const found = SURFACE_BY_ID.get(equippedId);
    if (found && found.slot === slot && found.rooms.includes(room)) return found;
  }
  return getDefaultSurface(room, slot);
}

export function furnitureToShopItem(def: FurnitureItemDef): ShopItem {
  return {
    id: def.id,
    name: def.name,
    iconPath: def.iconPath,
    price: def.price,
    category: 'decor',
    room: def.room,
    slot: def.slot,
    color: def.color,
    accentColor: def.accentColor,
    isDefault: def.isDefault
  };
}

export function surfaceToShopItem(def: SurfaceItemDef, room: ActiveRoom): ShopItem {
  return {
    id: def.id,
    name: def.name,
    iconPath: def.iconPath,
    price: def.price,
    category: 'decor',
    room,
    slot: def.slot,
    color: def.tint ?? '#FFF8EE',
    accentColor: def.tint ?? '#FFF8EE',
    isDefault: isDefaultSurfaceForRoom(def, room)
  };
}

/** Ordered carousel list (default first) for any Decorate Mode slot (`wallpaper`, `floor`, or furniture). */
export function getDecorItemsForSlot(room: ActiveRoom, slot: string): ShopItem[] {
  if (isSurfaceSlot(slot)) return getSurfacesForSlot(room, slot).map((s) => surfaceToShopItem(s, room));
  return getFurnitureForSlot(room, slot).map(furnitureToShopItem);
}

/** Find a decor `ShopItem` by ID across both `furnitureCatalog.json` and `surfacesCatalog.json`. */
export function findDecorShopItemById(id: string): ShopItem | undefined {
  const furn = FURNITURE_BY_ID.get(id);
  if (furn) return furnitureToShopItem(furn);
  const surf = SURFACE_BY_ID.get(id);
  if (surf && surf.rooms[0]) return surfaceToShopItem(surf, surf.rooms[0]);
  return undefined;
}

/** Convenience check: is `itemId` the free default entry for `(room, slot)`? */
export function isDefaultDecorSelection(room: ActiveRoom, slot: string, itemId: string | null): boolean {
  if (itemId === null) return true;
  if (isSurfaceSlot(slot)) {
    const def = getDefaultSurface(room, slot);
    return def?.id === itemId;
  }
  const def = getDefaultFurniture(room, slot);
  return def?.id === itemId;
}

export function getAllCatalogDecorItems(): ShopItem[] {
  return [
    ...FURNITURE_CATALOG.map(furnitureToShopItem),
    ...SURFACES_CATALOG.filter((s) => s.rooms[0]).map((s) => surfaceToShopItem(s, s.rooms[0]))
  ];
}

