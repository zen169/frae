import foodsRaw from '../data/foodsCatalog.json';
import type { ConsumeStyle, FoodCategory, FoodItem } from '../types/game';

export interface FoodCatalogDef {
  id: string;
  category: FoodCategory;
  shelf: 0 | 1 | 2;
  name: string;
  price: number;
  hungerGain: number;
  happinessRestore?: number;
  xpReward?: number;
  coinBonus?: number;
  iconPath: string;
  glbPath: string | null;
  glbScale?: number | [number, number, number];
  color: string;
  consumeStyle?: ConsumeStyle;
}

export const FOODS_CATALOG = foodsRaw as FoodCatalogDef[];

export function foodDefToItem(def: FoodCatalogDef): FoodItem {
  return {
    id: def.id,
    name: def.name,
    iconPath: def.iconPath,
    price: def.price,
    hungerGain: def.hungerGain,
    hungerRestore: def.hungerGain,
    happinessRestore: def.happinessRestore ?? 0,
    xpReward: def.xpReward ?? 0,
    coinBonus: def.coinBonus ?? 0,
    category: def.category,
    shelf: def.shelf,
    glbPath: def.glbPath,
    glbScale: def.glbScale ?? 1,
    color: def.color,
    accentColor: def.color,
    consumeStyle: def.consumeStyle === 'drink' ? 'drink' : 'eat'
  };
}

/** All Kitchen foods loaded dynamically from `src/data/foodsCatalog.json`. */
export const FOOD_ITEMS: FoodItem[] = FOODS_CATALOG.map(foodDefToItem);

const FOOD_BY_ID = new Map<string, FoodItem>(FOOD_ITEMS.map((item) => [item.id, item]));

export function getFoodById(id: string | null | undefined): FoodItem | undefined {
  if (!id) return undefined;
  return FOOD_BY_ID.get(id);
}

export function getFoodsByCategory(category: FoodCategory, shelf?: number): FoodItem[] {
  return FOOD_ITEMS.filter((f) => f.category === category && (shelf === undefined || f.shelf === shelf));
}

