import type { ActiveRoom, FoodItem, FoodStoreCategoryDef, ShopItem } from '../types/game';
import { getAllCatalogDecorItems } from '../utils/catalogLoaders';
import { FOOD_ITEMS as CATALOG_FOOD_ITEMS } from '../utils/foodCatalog';
import { getAllCatalogOutfitItems } from '../utils/outfitCatalog';

/** Starter food pantry stash granted once on new game or v4 -> v5 migration. */
export const DEFAULT_FOOD_INVENTORY: Record<string, number> = {
  bone: 3,
  carrot: 2
};

export const KITCHEN_PANTRY_PAGE_SIZE = 3;

export const FOOD_STORE_CATEGORIES: readonly FoodStoreCategoryDef[] = [
  { id: 'meats', label: 'MEATS & PROTEIN' },
  { id: 'fruits', label: 'FRUITS & VEGGIES' },
  { id: 'treats', label: 'TREATS & BAKERY' }
];

export const FOOD_STORE_SHELF_COUNT = 2;

export const ROOM_DECOR_TABS: readonly { id: ActiveRoom; label: string; iconPath: string }[] = [
  { id: 'house', label: 'House', iconPath: 'lucide:window' },
  { id: 'kitchen', label: 'Kitchen', iconPath: 'lucide:utensils' },
  { id: 'toilet', label: 'Toilet', iconPath: 'lucide:bath' },
  { id: 'bedroom', label: 'Bedroom', iconPath: 'lucide:moon' }
];

/**
 * Consumable foods moved into `src/data/foodsCatalog.json` (with custom 2D icon & 3D `.glb` support).
 * All 15 standalone foods live in `src/data/foodsCatalog.json` across 3 stalls (`meats`, `fruits`, `treats`).
 */
export const FOOD_ITEMS: FoodItem[] = CATALOG_FOOD_ITEMS;

/**
 * 3D Clothing (for Freya) driven by `src/data/outfitsCatalog.json`.
 * Room furniture, wallpapers, and floors are JSON-driven via `furnitureCatalog.json` & `surfacesCatalog.json`.
 */
export const CLOTHING_ITEMS: ShopItem[] = getAllCatalogOutfitItems();

/** Unified lookup list combining JSON-driven Outfits + Furniture & Surface catalogs. */
export const SHOP_ITEMS: ShopItem[] = [...CLOTHING_ITEMS, ...getAllCatalogDecorItems()];
