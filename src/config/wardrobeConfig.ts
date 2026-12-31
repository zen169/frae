import type { WardrobeSlot } from '../types/game';

export interface WardrobeCategoryDef {
  id: WardrobeSlot;
  label: string;
  iconPath: string;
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
    { id: 'hat', label: 'Hat', iconPath: '/assets/icons/wardrobe_hat.svg', side: 'left', tint: '#F6C278' },
    { id: 'glasses', label: 'Shades', iconPath: '/assets/icons/wardrobe_shades.svg', side: 'left', tint: '#8EC6F0' },
    { id: 'collar', label: 'Collar', iconPath: '/assets/icons/wardrobe_collar.svg', side: 'right', tint: '#F29F8F' },
    { id: 'outfit', label: 'Clothes', iconPath: '/assets/icons/wardrobe_outfit.svg', side: 'right', tint: '#9ED6B5' }
  ] as readonly WardrobeCategoryDef[]
} as const;

