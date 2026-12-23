import type { FreyaNodeName } from '../types/game';

export interface DirtSpotDef {
  node: Extract<FreyaNodeName, 'Head' | 'Body' | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR'>;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  /** 1 = light (<75%), 2 = noticeable (<50%), 3 = heavily muddy (<25%). */
  tier: 1 | 2 | 3;
  color: string;
}

/**
 * Bathroom 3D prop positions, composite hygiene weights (70% cleanliness + 30% bladder),
 * Toilet Booth sequence timings, potty-squirm tuning, and Freya dirt-spot placements.
 */
export const BATHROOM_CONFIG = {
  hygieneWeights: {
    cleanliness: 0.7,
    bladder: 0.3
  },

  rewards: {
    potty: { xp: 14, coins: 8, happiness: 4 },
    bathFinish: { xp: 18, coins: 12, happiness: 6 }
  },

  toiletSequence: {
    enterMs: 560,
    privacyMs: 2200,
    flushAtMs: 1450,
    exitMs: 560,
    doorOpenAngleRad: (104 * Math.PI) / 180,
    doorLerpSpeed: 7.2,
    wobbleSpeed: 21,
    wobbleAmpRad: 0.036
  },

  props: {
    bathtub: {
      position: [-0.92, 0, -1.26] as [number, number, number]
    },
    toiletBooth: {
      position: [0.86, 0, -1.42] as [number, number, number],
      width: 0.94,
      height: 1.88,
      depth: 0.74
    },
    boothFreyaPos: [0.86, 0.02, -1.36] as [number, number, number],
    boothFreyaYaw: 0,
    boothCamera: {
      position: [0.68, 1.28, 3.68] as [number, number, number],
      lookAt: [0.84, 0.9, -1.36] as [number, number, number],
      damping: 5.8
    },
    spaFern: { position: [-1.56, 0, -1.12] as [number, number, number] },
    candles: { position: [-0.04, 0, -1.58] as [number, number, number] }
  },

  pottySquirm: {
    bladderThreshold: 45,
    hipSpeed: 9.2,
    hipAmpRad: 0.055,
    pawSpeed: 10.6,
    pawLiftAmp: 0.042
  },

  dirtTiers: {
    cleanThreshold: 75,
    lightThreshold: 50,
    noticeableThreshold: 25,
    opacityLight: 0.42,
    opacityNoticeable: 0.66,
    opacityHeavy: 0.88
  },

  /** Flush organic mud/dirt smudge patches portaled straight onto Freya's Blender nodes. */
  dirtSpots: [
    // Tier 1 (light spots when cleanliness < 75%)
    { node: 'Head', pos: [-0.18, 0.42, 0.31], rot: [-0.36, -0.45, 0.25], scale: [0.068, 0.048, 0.02], tier: 1, color: '#6E4C32' },
    { node: 'Body', pos: [0.14, 0.04, 0.38], rot: [0.05, 0.35, -0.2], scale: [0.088, 0.066, 0.022], tier: 1, color: '#6B482F' },
    { node: 'Paw_FL', pos: [0.01, 0.01, 0.132], rot: [0, 0.1, 0.1], scale: [0.05, 0.036, 0.018], tier: 1, color: '#5E3F28' },
    { node: 'Paw_FR', pos: [-0.02, 0.02, 0.13], rot: [0, -0.1, -0.1], scale: [0.046, 0.032, 0.018], tier: 1, color: '#6A4930' },
    { node: 'Head', pos: [0.22, 0.26, 0.3], rot: [0.1, 0.56, -0.3], scale: [0.055, 0.042, 0.02], tier: 1, color: '#78553A' },

    // Tier 2 (noticeable muddy patches when cleanliness < 50%)
    { node: 'Head', pos: [0.03, 0.48, 0.31], rot: [-0.55, 0.08, 0.12], scale: [0.082, 0.052, 0.022], tier: 2, color: '#5A3C26' },
    { node: 'Head', pos: [-0.23, 0.24, 0.29], rot: [0.1, -0.62, 0.18], scale: [0.072, 0.048, 0.02], tier: 2, color: '#634229' },
    { node: 'Body', pos: [-0.12, 0.14, 0.38], rot: [-0.2, -0.34, 0.3], scale: [0.098, 0.074, 0.024], tier: 2, color: '#5A3B24' },
    { node: 'Body', pos: [-0.05, -0.16, 0.355], rot: [0.32, -0.15, 0.15], scale: [0.105, 0.068, 0.024], tier: 2, color: '#6A472E' },
    { node: 'Paw_FL', pos: [-0.01, 0.13, 0.062], rot: [0, 0, 0.2], scale: [0.048, 0.042, 0.018], tier: 2, color: '#553822' },

    // Tier 3 (heavily muddy patches when cleanliness < 25%)
    { node: 'Head', pos: [0.16, 0.45, 0.29], rot: [-0.46, 0.42, -0.2], scale: [0.088, 0.058, 0.022], tier: 3, color: '#4E331F' },
    { node: 'Head', pos: [-0.09, 0.56, 0.22], rot: [-0.95, -0.22, 0.1], scale: [0.092, 0.056, 0.022], tier: 3, color: '#5A3B25' },
    { node: 'Body', pos: [0.24, -0.09, 0.34], rot: [0.18, 0.65, -0.25], scale: [0.102, 0.078, 0.024], tier: 3, color: '#4F3320' },
    { node: 'Body', pos: [-0.26, -0.03, 0.31], rot: [0.06, -0.78, 0.2], scale: [0.095, 0.072, 0.024], tier: 3, color: '#5A3C26' },
    { node: 'Paw_FR', pos: [0.01, 0.125, 0.064], rot: [0, 0, -0.15], scale: [0.052, 0.042, 0.018], tier: 3, color: '#4F3320' },
    { node: 'Body', pos: [0.01, 0.23, 0.35], rot: [-0.4, 0.04, -0.12], scale: [0.078, 0.052, 0.022], tier: 3, color: '#63432A' }
  ] as readonly DirtSpotDef[]
} as const;

