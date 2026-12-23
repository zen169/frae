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

export interface SoapDef {
  id: 'pink' | 'blue' | 'mint' | 'gold';
  name: string;
  color: string;
  foamColor: string;
  highlight: string;
  shadow: string;
}

/**
 * Bathroom 3D prop proportions (collision-free alcove layout), rail bounds,
 * localized foam eye-exclusion radius, cut-drop heights, soap colors, and dirt spots.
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

  soaps: [
    { id: 'pink', name: 'Rose Pink', color: '#F472B6', foamColor: '#FBCFE8', highlight: '#FDE8F3', shadow: '#BE185D' },
    { id: 'blue', name: 'Sky Blue', color: '#38BDF8', foamColor: '#BAE6FD', highlight: '#E0F2FE', shadow: '#0369A1' },
    { id: 'mint', name: 'Mint Green', color: '#34D399', foamColor: '#A7F3D0', highlight: '#D1FAE5', shadow: '#047857' },
    { id: 'gold', name: 'Honey Gold', color: '#FBBF24', foamColor: '#FDE68A', highlight: '#FEF3C7', shadow: '#B45309' }
  ] as readonly SoapDef[],

  bathDrop: {
    heightOffset: 1.45,
    gravity: 17
  },

  showerRail: {
    yLocal: 2.32,
    zLocal: 0.04,
    minXLocal: -0.78,
    maxXLocal: 0.78,
    railHalfWidth: 0.88,
    rinseRadius: 0.34,
    foamWashRate: 3.6,
    dirtWashRate: 2.4
  },

  foam: {
    eyeExclusionRadius: 0.138,
    maxBubbles: 110,
    spawnCooldownMs: 42,
    minMovePx: 5,
    minRadius: 0.046,
    maxRadius: 0.074,
    clusterCount: 2,
    duplicateCheckDist: 0.04
  },

  bathMode: {
    scrubSfxCooldownMs: 170,
    scrubWiggleDecay: 5.5,
    scrubWiggleAmpRad: 0.12,
    rinseSfxIntervalMs: 850,
    sparkleHoldMs: 1100,
    waterDropCount: 34
  },

  toiletSequence: {
    enterMs: 560,
    privacyMs: 2200,
    flushAtMs: 1450,
    exitMs: 560,
    doorOpenAngleRad: (106 * Math.PI) / 180,
    doorLerpSpeed: 7.2,
    wobbleSpeed: 21,
    wobbleAmpRad: 0.02
  },

  props: {
    bathtub: {
      position: [-1.22, 0, -1.2] as [number, number, number],
      width: 1.95,
      depth: 1.25,
      wallHeight: 0.78,
      wallThickness: 0.13,
      waterY: 0.71,
      stripeY: 0.56
    },
    bathFreyaPos: [-1.22, 0.04, -1.18] as [number, number, number],
    bathFreyaYaw: 0,
    bathCamera: {
      position: [-1.22, 1.62, 4.35] as [number, number, number],
      lookAt: [-1.22, 1.08, -1.2] as [number, number, number],
      damping: 5.5
    },
    toiletBooth: {
      position: [1.32, 0, -1.28] as [number, number, number],
      width: 1.6,
      height: 2.95,
      depth: 1.4
    },
    boothFreyaPos: [1.32, 0.46, -1.34] as [number, number, number],
    boothFreyaYaw: 0,
    boothCamera: {
      position: [1.08, 1.72, 3.65] as [number, number, number],
      lookAt: [1.32, 1.38, -1.28] as [number, number, number],
      damping: 5.8
    },
    mirrorCaddy: { position: [-1.22, 1.88, -2.06] as [number, number, number] },
    bathMat: { position: [0, 0.015, 0.08] as [number, number, number], width: 1.56, depth: 0.96 },
    spaFern: { position: [-2.12, 0, -0.4] as [number, number, number] },
    candles: { position: [0.14, 0, -1.42] as [number, number, number] }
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
