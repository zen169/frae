import type { WardrobeSlot } from '../types/game';

export interface WardrobeCategoryDef {
  id: WardrobeSlot;
  label: string;
  emoji: string;
  side: 'left' | 'right';
  tint: string;
}

/**
 * Tweakable 3D Wardrobe Mode camera framing, Freya placement, & 4 circular category slots.
 */
export const WARDROBE_CONFIG = {
  camera: {
    position: [-0.92, 1.46, 5.15] as [number, number, number],
    lookAt: [-0.92, 1.12, -1.68] as [number, number, number],
    damping: 6.2
  },
  freya: {
    position: [-0.92, 0, -0.32] as [number, number, number],
    yaw: 0
  },
  doorOpenAngleRad: (110 * Math.PI) / 180,
  doorLerpSpeed: 6.2,
  spin: {
    sensitivity: 0.014,
    friction: 5.5,
    maxVel: 9.0,
    returnDamping: 7.5
  },
  categories: [
    { id: 'hat', label: 'Hat', emoji: '\uD83E\uDDE2', side: 'left', tint: '#F6C278' },
    { id: 'glasses', label: 'Shades', emoji: '\uD83D\uDE0E', side: 'left', tint: '#8EC6F0' },
    { id: 'collar', label: 'Collar', emoji: '\uD83D\uDCAB', side: 'right', tint: '#F29F8F' },
    { id: 'outfit', label: 'Clothes', emoji: '\uD83E\uDDE5', side: 'right', tint: '#9ED6B5' }
  ] as readonly WardrobeCategoryDef[]
} as const;

