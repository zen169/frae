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

/**
 * Per-stall backgrounds & exact measured painted shelf ledge ratios (all 3 are `756×1344` pixel-aligned):
 * - `meats`: terracotta/cream awning (`store_bg.png`)
 * - `fruits`: sunny yellow/cream awning (`store_bg_fruits.jpg`)
 * - `treats`: sky-blue/cream awning (`store_bg_treats.jpg`)
 */
export const FOOD_STORE_CATEGORIES: readonly FoodStoreCategoryDef[] = [
  {
    id: 'meats',
    label: 'MEATS & PROTEIN',
    bgSrc: '/assets/store_bg.png',
    bgWidth: 756,
    bgHeight: 1344,
    shelfTopRatio: 0.369,
    shelfTopLipGap: 0.025,
    shelfBottomRatio: 0.602,
    shelfBottomLipGap: 0.03
  },
  {
    id: 'fruits',
    label: 'FRUITS & VEGGIES',
    bgSrc: '/assets/store_bg_fruits.jpg',
    bgWidth: 756,
    bgHeight: 1344,
    shelfTopRatio: 0.369,
    shelfTopLipGap: 0.025,
    shelfBottomRatio: 0.602,
    shelfBottomLipGap: 0.03
  },
  {
    id: 'treats',
    label: 'TREATS & BAKERY',
    bgSrc: '/assets/store_bg_treats.jpg',
    bgWidth: 756,
    bgHeight: 1344,
    shelfTopRatio: 0.369,
    shelfTopLipGap: 0.025,
    shelfBottomRatio: 0.602,
    shelfBottomLipGap: 0.03
  }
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
