import type { FreyaNodeName } from '../types/game';

export type FoamAttachNode = 'Head' | 'Ear_L' | 'Ear_R' | 'Neck' | 'Spine' | 'Body';

export interface FoamSlotDef {
  id: string;
  node: FoamAttachNode;
  localPos: readonly [number, number, number];
  radius: number;
}

export interface DirtSpotDef {
  node: Extract<FreyaNodeName, 'Head' | 'Body' | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR'>;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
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
 * Bathroom 3D prop proportions, closer bath camera, sleek 0.75x shower rail,
 * 35 full-coverage foam slots, re-soap puff & progressive 2.0s rinse timings, and floating bubbles.
 */
export const BATHROOM_CONFIG = {
  hygieneWeights: { cleanliness: 0.7, bladder: 0.3 },
  rewards: { potty: { xp: 14, coins: 8, happiness: 4 }, bathFinish: { xp: 18, coins: 12, happiness: 6 } },
  soaps: [
    { id: 'pink', name: 'Rose Pink', color: '#F472B6', foamColor: '#FBCFE8', highlight: '#FDE8F3', shadow: '#BE185D' },
    { id: 'blue', name: 'Sky Blue', color: '#38BDF8', foamColor: '#BAE6FD', highlight: '#E0F2FE', shadow: '#0369A1' },
    { id: 'mint', name: 'Mint Green', color: '#34D399', foamColor: '#A7F3D0', highlight: '#D1FAE5', shadow: '#047857' },
    { id: 'gold', name: 'Honey Gold', color: '#FBBF24', foamColor: '#FDE68A', highlight: '#FEF3C7', shadow: '#B45309' }
  ] as readonly SoapDef[],
  bathDrop: { heightOffset: 1.45, gravity: 17 },
  showerRail: {
    yLocal: 2.06, zLocal: 0.24, minXLocal: -0.56, maxXLocal: 0.56, railHalfWidth: 0.66,
    headScale: 0.75, streamSpreadRadius: 0.18, dropThickness: 0.018, rinseRadius: 0.3
  },
  foam: {
    revealRadiusNdc: 0.115, faceHoverRadiusNdc: 0.175, popInDurationSec: 0.16,
    reSoapPulseDurationSec: 0.28, reSoapPulseAmp: 0.22, colorBlendSpeed: 7,
    roughness: 0.24, metalness: 0.02, emissiveIntensity: 0.14,
    rinseDurationSec: 2.0, earRinseDurationSec: 0.75,
    maxRinseDropWorldY: 0.1, earMaxRinseDropWorldY: 0.03,
    detachWetThreshold: 0.45, earDetachWetThreshold: 0.25
  },
  floatingBubbles: {
    count: 20, minActiveFoamForAmbient: 8, reSoapBurstCount: 3,
    spawnIntervalScrubSec: 0.11, spawnIntervalAmbientSec: 0.42,
    minRadius: 0.028, maxRadius: 0.068, minLifeSec: 1.5, maxLifeSec: 2.5,
    minRiseSpeed: 0.38, maxRiseSpeed: 0.66, swayAmp: 0.055, swayFreq: 2.4,
    baseOpacity: 0.62, whiteTintMix: 0.28, burstSpreadXY: 0.09, burstSpreadZ: 0.06,
    spawnHalfX: 0.52, spawnMinY: 0.86, spawnMaxY: 1.42, spawnMinZ: 0.42, spawnMaxZ: 0.96
  },
  /** 35 pre-placed slots covering 100% of Freya's head, eyes, nose, ears, chin, throat, neck, chest & shoulders. */
  foamSlots: [
    { id: 'crown_c', node: 'Head', localPos: [0.081, 0.411, 0.0], radius: 0.138 },
    { id: 'forehead_l', node: 'Head', localPos: [0.08, 0.404, -0.094], radius: 0.138 },
    { id: 'forehead_r', node: 'Head', localPos: [0.08, 0.404, 0.094], radius: 0.138 },
    { id: 'temple_l', node: 'Head', localPos: [0.028, 0.368, -0.184], radius: 0.134 },
    { id: 'temple_r', node: 'Head', localPos: [0.028, 0.368, 0.184], radius: 0.134 },
    { id: 'cheek_hi_l', node: 'Head', localPos: [-0.069, 0.223, -0.205], radius: 0.132 },
    { id: 'cheek_hi_r', node: 'Head', localPos: [-0.069, 0.223, 0.205], radius: 0.132 },
    { id: 'cheek_lo_l', node: 'Head', localPos: [-0.16, 0.21, -0.152], radius: 0.136 },
    { id: 'cheek_lo_r', node: 'Head', localPos: [-0.16, 0.21, 0.152], radius: 0.136 },
    { id: 'muzzle_l', node: 'Head', localPos: [-0.263, 0.333, -0.086], radius: 0.114 },
    { id: 'muzzle_r', node: 'Head', localPos: [-0.263, 0.333, 0.086], radius: 0.114 },
    { id: 'chin_l', node: 'Head', localPos: [-0.224, 0.192, -0.087], radius: 0.12 },
    { id: 'chin_r', node: 'Head', localPos: [-0.224, 0.192, 0.087], radius: 0.12 },
    { id: 'chin_c', node: 'Head', localPos: [-0.257, 0.2, 0.0], radius: 0.132 },
    { id: 'ear_l_top', node: 'Ear_L', localPos: [-0.026, 0.092, 0.134], radius: 0.156 },
    { id: 'ear_r_top', node: 'Ear_R', localPos: [0.026, 0.092, 0.134], radius: 0.156 },
    { id: 'ear_l_mid', node: 'Ear_L', localPos: [0.01, 0.175, 0.091], radius: 0.146 },
    { id: 'ear_r_mid', node: 'Ear_R', localPos: [-0.01, 0.175, 0.091], radius: 0.146 },
    { id: 'ear_l_low', node: 'Ear_L', localPos: [0.006, 0.166, 0.014], radius: 0.132 },
    { id: 'ear_r_low', node: 'Ear_R', localPos: [-0.006, 0.166, 0.014], radius: 0.132 },
    { id: 'brow_c', node: 'Head', localPos: [-0.025, 0.432, 0.0], radius: 0.128 },
    { id: 'nose_bridge', node: 'Head', localPos: [-0.193, 0.412, 0.0], radius: 0.112 },
    { id: 'cheek_mid_l', node: 'Head', localPos: [-0.091, 0.272, -0.174], radius: 0.124 },
    { id: 'cheek_mid_r', node: 'Head', localPos: [-0.091, 0.272, 0.174], radius: 0.124 },
    { id: 'chest_c', node: 'Neck', localPos: [-0.271, 0.295, 0.0], radius: 0.148 },
    { id: 'neck_l', node: 'Neck', localPos: [-0.154, 0.302, -0.147], radius: 0.136 },
    { id: 'neck_r', node: 'Neck', localPos: [-0.154, 0.302, 0.147], radius: 0.136 },
    { id: 'shoulder_l', node: 'Neck', localPos: [-0.18, 0.256, -0.166], radius: 0.156 },
    { id: 'shoulder_r', node: 'Neck', localPos: [-0.18, 0.256, 0.166], radius: 0.156 },
    { id: 'eye_l', node: 'Head', localPos: [-0.093, 0.354, -0.093], radius: 0.132 },
    { id: 'eye_r', node: 'Head', localPos: [-0.093, 0.354, 0.092], radius: 0.132 },
    { id: 'nose_tip', node: 'Head', localPos: [-0.272, 0.43, 0.0], radius: 0.122 },
    { id: 'throat_c', node: 'Neck', localPos: [-0.239, 0.307, 0.0], radius: 0.138 },
    { id: 'chest_l', node: 'Neck', localPos: [-0.229, 0.267, -0.115], radius: 0.15 },
    { id: 'chest_r', node: 'Neck', localPos: [-0.229, 0.267, 0.115], radius: 0.15 }
  ] as readonly FoamSlotDef[],
  wetShake: {
    durationSec: 1.0, waveFreqHz: 5.5,
    headAmpRad: 0.34, earAmpRad: 0.44, neckAmpRad: 0.22, spineAmpRad: 0.065, tailAmpRad: 0.38,
    dropletCount: 28, dropletSpeed: 1.45, dropletGravity: 3.6
  },
  bathMode: {
    scrubSfxCooldownMs: 170, scrubSwayFreqRad: 3.2, scrubWiggleDecay: 2.6, scrubWiggleRamp: 5.0,
    scrubWiggleAmpRad: 0.054, scrubWrapperRollScale: 0.22, scrubNeckRollScale: 0.35, scrubHeadRollScale: 0.16,
    soapCloseHoldSec: 0.42, rinseSfxIntervalMs: 850, sparkleHoldMs: 1100, waterDropCount: 34
  },
  toiletSequence: {
    enterMs: 560, privacyMs: 2200, flushAtMs: 1450, exitMs: 560,
    doorOpenAngleRad: (106 * Math.PI) / 180, doorLerpSpeed: 7.2, wobbleSpeed: 21, wobbleAmpRad: 0.02
  },
  props: {
    bathtub: { position: [-1.22, 0, -1.2] as [number, number, number], width: 1.95, depth: 1.25, wallHeight: 0.78, wallThickness: 0.13, waterY: 0.71, stripeY: 0.56 },
    bathFreyaPos: [-1.22, 0.06, -1.44] as [number, number, number], bathFreyaYaw: 0,
    bathCamera: { position: [-1.22, 1.46, 3.35] as [number, number, number], lookAt: [-1.22, 1.15, -1.22] as [number, number, number], damping: 5.5 },
    toiletBooth: { position: [1.32, 0, -1.28] as [number, number, number], width: 1.6, height: 2.95, depth: 1.4 },
    boothFreyaPos: [1.32, 0.46, -1.34] as [number, number, number], boothFreyaYaw: 0,
    boothCamera: { position: [1.08, 1.72, 3.65] as [number, number, number], lookAt: [1.32, 1.38, -1.28] as [number, number, number], damping: 5.8 },
    mirrorCaddy: { position: [-1.22, 1.88, -2.06] as [number, number, number] },
    bathMat: { position: [0, 0.015, 0.08] as [number, number, number], width: 1.56, depth: 0.96 },
    spaFern: { position: [-2.12, 0, -0.4] as [number, number, number] },
    candles: { position: [0.14, 0, -1.42] as [number, number, number] }
  },
  pottySquirm: { bladderThreshold: 45, hipSpeed: 9.2, hipAmpRad: 0.055, pawSpeed: 10.6, pawLiftAmp: 0.042 },
  dirtTiers: { cleanThreshold: 75, lightThreshold: 50, noticeableThreshold: 25, opacityLight: 0.42, opacityNoticeable: 0.66, opacityHeavy: 0.88 },
  /** Flush organic mud/dirt smudge patches matched to the articulated 4-legged Freya nodes. */
  dirtSpots: [
    { node: 'Head', pos: [-0.11, 0.2, 0.16], rot: [-0.36, -0.45, 0.25], scale: [0.048, 0.034, 0.015], tier: 1, color: '#6E4C32' },
    { node: 'Body', pos: [0.145, 0.04, 0.06], rot: [0, 1.32, 0], scale: [0.062, 0.044, 0.018], tier: 1, color: '#6B482F' },
    { node: 'Paw_FL', pos: [0.0, -0.175, 0.065], rot: [0.2, 0, 0], scale: [0.038, 0.024, 0.02], tier: 1, color: '#5E3F28' },
    { node: 'Paw_FR', pos: [0.0, -0.175, 0.065], rot: [0.2, 0, 0], scale: [0.038, 0.024, 0.02], tier: 1, color: '#6A4930' },
    { node: 'Head', pos: [0.135, 0.09, 0.155], rot: [0.1, 0.58, -0.3], scale: [0.042, 0.03, 0.014], tier: 1, color: '#78553A' },
    { node: 'Head', pos: [0.02, 0.26, 0.145], rot: [-0.62, 0.08, 0.12], scale: [0.056, 0.036, 0.016], tier: 2, color: '#5A3C26' },
    { node: 'Head', pos: [-0.14, 0.08, 0.145], rot: [0.1, -0.62, 0.18], scale: [0.048, 0.034, 0.015], tier: 2, color: '#634229' },
    { node: 'Body', pos: [-0.142, 0.05, -0.04], rot: [0, -1.45, 0], scale: [0.068, 0.046, 0.018], tier: 2, color: '#5A3B24' },
    { node: 'Body', pos: [0.03, 0.158, -0.02], rot: [-1.45, 0, 0], scale: [0.072, 0.052, 0.018], tier: 2, color: '#6A472E' },
    { node: 'Paw_BL', pos: [0.0, -0.175, 0.06], rot: [0.2, 0, 0], scale: [0.038, 0.026, 0.018], tier: 2, color: '#553822' },
    { node: 'Head', pos: [0.1, 0.22, 0.15], rot: [-0.46, 0.42, -0.2], scale: [0.054, 0.038, 0.016], tier: 3, color: '#4E331F' },
    { node: 'Head', pos: [-0.06, 0.295, 0.09], rot: [-0.95, -0.22, 0.1], scale: [0.056, 0.036, 0.015], tier: 3, color: '#5A3B25' },
    { node: 'Body', pos: [0.152, 0.01, -0.18], rot: [0, 1.38, 0], scale: [0.068, 0.048, 0.018], tier: 3, color: '#4F3320' },
    { node: 'Body', pos: [-0.152, 0.02, 0.16], rot: [0, -1.25, 0], scale: [0.066, 0.046, 0.018], tier: 3, color: '#5A3C26' },
    { node: 'Paw_BR', pos: [0.0, -0.175, 0.06], rot: [0.2, 0, 0], scale: [0.038, 0.026, 0.018], tier: 3, color: '#4F3320' },
    { node: 'Body', pos: [0.0, 0.16, 0.14], rot: [-1.42, 0, 0], scale: [0.058, 0.046, 0.018], tier: 3, color: '#63432A' }
  ] as readonly DirtSpotDef[]
} as const;
