import type { ActiveRoom, NeedKey, RoomSlot, SoundKind, WardrobeSlot } from './game';

export type ShopTab = 'food' | 'decor' | 'clothing';
export type FoodCategory = 'meats' | 'fruits' | 'treats';
export type ConsumeStyle = 'eat' | 'drink';

export type FeedMode = 'mouth' | 'catch';

export interface FeedingEvent {
  id: number;
  color: string;
  consumeStyle: ConsumeStyle;
  mode?: FeedMode;
}

export interface FoodStoreCategoryDef {
  id: FoodCategory;
  label: string;
  bgSrc: string;
  bgWidth: number;
  bgHeight: number;
  shelfTopRatio: number;
  shelfTopLipGap: number;
  shelfBottomRatio: number;
  shelfBottomLipGap: number;
}

export interface FoodItem {
  id: string;
  name: string;
  iconPath: string;
  price: number;
  hungerGain: number;
  hungerRestore: number;
  happinessRestore: number;
  xpReward: number;
  coinBonus: number;
  category: FoodCategory;
  shelf: 0 | 1 | 2;
  glbPath?: string | null;
  glbScale?: number | [number, number, number];
  color?: string;
  accentColor?: string;
  consumeStyle: ConsumeStyle;
}

export interface ShopItem {
  id: string;
  name: string;
  iconPath: string;
  price: number;
  category: 'clothing' | 'decor';
  room?: ActiveRoom;
  slot: WardrobeSlot | RoomSlot | string;
  color: string;
  accentColor?: string;
  isDefault?: boolean;
}

export interface ParticleItem {
  id: number;
  iconPath: string;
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
  sound: SoundKind;
  particleIcons: string[];
  particleColor: string;
  particleCount: number;
}

export type { NeedKey };

