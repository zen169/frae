import type { ActivityKind } from '../types/couple';
import { FOOD_ICON_PATHS, GAME_ICONS } from './iconRegistry';

/** Semantic Lucide fallback tokens for icons that don't require a dedicated SVG asset file. */
export type LucideIconToken =
  | 'lucide:music'
  | 'lucide:droplets'
  | 'lucide:party'
  | 'lucide:sun'
  | 'lucide:moon'
  | 'lucide:note'
  | 'lucide:radio'
  | 'lucide:bath'
  | 'lucide:shower'
  | 'lucide:fridge'
  | 'lucide:utensils'
  | 'lucide:bed'
  | 'lucide:door'
  | 'lucide:window'
  | 'lucide:cloud'
  | 'lucide:refresh'
  | 'lucide:gamepad'
  | 'lucide:coins'
  | 'lucide:bag'
  | 'lucide:zap';

/** Returns a safe custom icon path (or Lucide token) for any `ActivityItem`, incl. legacy Firestore logs. */
export function resolveActivityIcon(kind: ActivityKind, iconPath?: string | null): string {
  if (iconPath && (iconPath.startsWith('/') || iconPath.startsWith('lucide:'))) return iconPath;
  switch (kind) {
    case 'feed': return FOOD_ICON_PATHS.kibble;
    case 'pet': return GAME_ICONS.paw;
    case 'bath': return 'lucide:droplets';
    case 'potty': return 'lucide:droplets';
    case 'sleep': return GAME_ICONS.sleepZzz;
    case 'wake': return 'lucide:sun';
    case 'arcade':
    case 'minigame': return GAME_ICONS.trophy;
    case 'note': return 'lucide:note';
    case 'affection': return GAME_ICONS.heart;
    case 'streak_complete':
    case 'streak_revive': return GAME_ICONS.streakFlame;
    case 'shop': return 'lucide:bag';
    case 'radio': return 'lucide:radio';
    case 'level': return GAME_ICONS.crown;
    default: return GAME_ICONS.sparkle;
  }
}

/** Resolves a decor/furniture slot name to a cohesive custom `<GameIcon>` path or Lucide icon token. */
export function resolveSlotIcon(slot: string): string {
  switch (slot) {
    case 'wallpaper': return GAME_ICONS.decorWallpaper;
    case 'floor': return GAME_ICONS.decorFloor;
    case 'rug': return GAME_ICONS.decorFurniture;
    case 'curtain': return 'lucide:window';
    case 'radio': return 'lucide:radio';
    case 'fridge': return 'lucide:fridge';
    case 'table': return 'lucide:utensils';
    case 'bowls': return FOOD_ICON_PATHS.kibble;
    case 'shower': return 'lucide:shower';
    case 'bathtub': return 'lucide:bath';
    case 'toilet': return 'lucide:droplets';
    case 'cabinet': return 'lucide:door';
    case 'lamp': return 'lucide:moon';
    case 'bed': return 'lucide:bed';
    case 'hat': return GAME_ICONS.wardrobeHat;
    case 'glasses': return GAME_ICONS.wardrobeShades;
    case 'collar': return GAME_ICONS.wardrobeCollar;
    case 'outfit': return GAME_ICONS.wardrobeOutfit;
    default: return GAME_ICONS.sparkle;
  }
}

