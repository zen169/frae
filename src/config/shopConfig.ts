import type { ActiveRoom, FoodItem, FoodStoreCategoryDef, ShopItem } from '../types/game';
import { getAllCatalogDecorItems } from '../utils/catalogLoaders';
import { getAllCatalogOutfitItems } from '../utils/outfitCatalog';

/** Starter food pantry stash granted once on new game or v4 -> v5 migration. */
export const DEFAULT_FOOD_INVENTORY: Record<string, number> = {
  kibble: 3,
  bone: 1
};

export const KITCHEN_PANTRY_PAGE_SIZE = 3;

export const FOOD_STORE_CATEGORIES: readonly FoodStoreCategoryDef[] = [
  { id: 'meals', label: 'MEALS & TREATS' },
  { id: 'sweets', label: 'FRUITS & SWEETS' }
];

export const FOOD_STORE_SHELF_COUNT = 3;

export const ROOM_DECOR_TABS: readonly { id: ActiveRoom; label: string; emoji: string }[] = [
  { id: 'house', label: 'House', emoji: '\uD83C\uDFE0' },
  { id: 'kitchen', label: 'Kitchen', emoji: '\uD83C\uDF7D\uFE0F' },
  { id: 'toilet', label: 'Toilet', emoji: '\uD83D\uDEC1' },
  { id: 'bedroom', label: 'Bedroom', emoji: '\uD83C\uDF19' }
];

/**
 * Consumable foods bought in the Kitchen Fridge Food Store (₱) and stored in `foodInventory`.
 * All 5 original food IDs (`kibble`, `bone`, `pupcup`, `salmon`, `pupcake`) are preserved intact.
 */
export const FOOD_ITEMS: FoodItem[] = [
  // Category: Meals & Treats (3 shelves: 0 = top, 1 = middle, 2 = bottom)
  { id: 'milk', name: 'Warm Milk', emoji: '\uD83E\uDD5B', price: 20, hungerRestore: 16, happinessRestore: 8, xpReward: 14, coinBonus: 0, category: 'meals', shelf: 0, accentColor: '#FFFDF7' },
  { id: 'kibble', name: 'Puppy Kibble', emoji: '\uD83E\uDD63', price: 15, hungerRestore: 18, happinessRestore: 5, xpReward: 12, coinBonus: 0, category: 'meals', shelf: 1, accentColor: '#FFF0DC' },
  { id: 'bone', name: 'Crunchy Bone', emoji: '\uD83E\uDDB4', price: 25, hungerRestore: 28, happinessRestore: 10, xpReward: 18, coinBonus: 0, category: 'meals', shelf: 1, accentColor: '#FBE8D3' },
  { id: 'salmon', name: 'Salmon Bite', emoji: '\uD83C\uDF63', price: 75, hungerRestore: 42, happinessRestore: 22, xpReward: 34, coinBonus: 0, category: 'meals', shelf: 2, accentColor: '#FFE6DC' },

  // Category: Fruits & Sweets (3 shelves: 0 = top, 1 = middle, 2 = bottom)
  { id: 'apple', name: 'Crisp Apple', emoji: '\uD83C\uDF4E', price: 12, hungerRestore: 14, happinessRestore: 8, xpReward: 10, coinBonus: 0, category: 'sweets', shelf: 0, accentColor: '#FFE6E6' },
  { id: 'banana', name: 'Sweet Banana', emoji: '\uD83C\uDF4C', price: 14, hungerRestore: 16, happinessRestore: 10, xpReward: 11, coinBonus: 0, category: 'sweets', shelf: 1, accentColor: '#FFF9D9' },
  { id: 'strawberry', name: 'Berry Pop', emoji: '\uD83C\uDF53', price: 22, hungerRestore: 18, happinessRestore: 16, xpReward: 16, coinBonus: 0, category: 'sweets', shelf: 1, accentColor: '#FFE5EC' },
  { id: 'pupcup', name: 'Berry Pup-Cup', emoji: '\uD83E\uDD64', price: 45, hungerRestore: 24, happinessRestore: 24, xpReward: 26, coinBonus: 0, category: 'sweets', shelf: 2, accentColor: '#FFE5EE' },
  { id: 'pupcake', name: 'Golden Pup-Cake', emoji: '\uD83E\uDDC1', price: 120, hungerRestore: 60, happinessRestore: 40, xpReward: 50, coinBonus: 0, category: 'sweets', shelf: 2, accentColor: '#FFF3CC' }
];

/**
 * 3D Clothing (for Freya) driven by `src/data/outfitsCatalog.json`.
 * Room furniture, wallpapers, and floors are JSON-driven via `furnitureCatalog.json` & `surfacesCatalog.json`.
 */
export const CLOTHING_ITEMS: ShopItem[] = getAllCatalogOutfitItems();

/** Unified lookup list combining JSON-driven Outfits + Furniture & Surface catalogs. */
export const SHOP_ITEMS: ShopItem[] = [...CLOTHING_ITEMS, ...getAllCatalogDecorItems()];
