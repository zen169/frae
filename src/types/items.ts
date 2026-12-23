import type { ActiveRoom, NeedKey, RoomSlot, SoundKind, WardrobeSlot } from './game';

export type ShopTab = 'food' | 'decor' | 'clothing';
export type FoodCategory = 'meals' | 'sweets';

export interface FoodStoreCategoryDef {
  id: FoodCategory;
  label: string;
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  hungerRestore: number;
  happinessRestore: number;
  xpReward: number;
  coinBonus: number;
  category: FoodCategory;
  shelf: 0 | 1 | 2;
  accentColor?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  category: 'clothing' | 'decor';
  room?: ActiveRoom;
  slot: WardrobeSlot | RoomSlot | string;
  color: string;
  accentColor?: string;
}

export interface MiniGameItemConfig {
  id: string;
  name: string;
  emoji: string;
  points: number;
  isHazard: boolean;
  weight: number;
  sizePx: number;
}

export interface ParticleItem {
  id: number;
  emoji: string;
  color: string;
  xPct: number;
  yPct: number;
  driftX: number;
  sizePx: number;
  durationMs: number;
  delayMs: number;
}

export interface BubbleItem {
  id: number;
  xPct: number;
  yPct: number;
  sizePx: number;
}

export interface ActionBarItem {
  id: 'feed' | 'pet' | 'bath' | 'sleep' | 'shop' | 'play';
  label: string;
  accentBg: string;
  accentText: string;
  hint: string;
}

export interface TouchRewardConfig {
  coins: number;
  xp: number;
  sound: SoundKind;
  particleEmojis: string[];
  particleColor: string;
  particleCount: number;
}

export type { NeedKey };

