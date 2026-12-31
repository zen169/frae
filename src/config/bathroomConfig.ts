import type { FreyaNodeName } from '../types/game';

export type FoamAttachNode = 'Head' | 'Ear_L' | 'Ear_R' | 'Neck' | 'Spine' | 'Body';

export interface FoamSlotDef {
  id: string;
  node: FoamAttachNode;
  localPos: readonly [number, number, number];
  radius: number;
}

export interface DirtSpotDef {
  node: Extract<FreyaNodeName, 'Head' | 'Neck' | 'Spine' | 'Body' | 'Leg_FL' | 'Leg_FR' | 'Leg_BL' | 'Leg_BR' | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR'>;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  tier: 1 | 2 | 3;
  color: string;
  variant: 0 | 1 | 2;
  spin: number;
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
 * Bathroom 3D prop proportions, closer bath camera, ceiling-mounted sliding shower pipe,
 * 35 full-coverage foam slots, re-soap puff & progressive 2.0s rinse timings, and floating bubbles.
 */
export const BATHROOM_CONFIG = {
  hygieneWeights: { cleanliness: 0.7, bladder: 0.3 },
  rewards: { potty: { coins: 0 }, bathFinish: { coins: 0 } },
  soaps: [
    { id: 'pink', name: 'Rose Pink', color: '#F472B6', foamColor: '#FBCFE8', highlight: '#FDE8F3', shadow: '#BE185D' },
    { id: 'blue', name: 'Sky Blue', color: '#38BDF8', foamColor: '#BAE6FD', highlight: '#E0F2FE', shadow: '#0369A1' },
    { id: 'mint', name: 'Mint Green', color: '#34D399', foamColor: '#A7F3D0', highlight: '#D1FAE5', shadow: '#047857' },
    { id: 'gold', name: 'Honey Gold', color: '#FBBF24', foamColor: '#FDE68A', highlight: '#FEF3C7', shadow: '#B45309' }
  ] as readonly SoapDef[],
  bathDrop: { heightOffset: 1.45, gravity: 17 },
  showerRail: {
    yLocal: 2.06, zLocal: 0.24, minXLocal: -0.56, maxXLocal: 0.56, pipeTopYLocal: 4.35,
    headScale: 0.75, streamSpreadRadius: 0.18, dropThickness: 0.018, rinseRadius: 0.3
  },
  foam: {
    minFoamSlotsForCleanBath: 4,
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
    enterMs: 650, pottyWaterAtMs: 420, flushAtMs: 1850, privacyMs: 3150, exitMs: 600,
    doorOpenAngleRad: (112 * Math.PI) / 180, doorLerpSpeed: 7.2,
    doorBottomY: 0.38, doorHeight: 1.22
  },
  props: {
    bathtub: { position: [-1.22, 0, -1.2] as [number, number, number], width: 1.95, depth: 1.25, wallHeight: 0.78, wallThickness: 0.13, waterY: 0.71, stripeY: 0.56 },
    bathFreyaPos: [-1.22, 0.06, -1.44] as [number, number, number], bathFreyaYaw: 0,
    bathCamera: { position: [-1.22, 1.46, 3.35] as [number, number, number], lookAt: [-1.22, 1.15, -1.22] as [number, number, number], damping: 5.5 },
    toiletDoorway: { centerX: 1.24, width: 1.65, height: 2.8, wallZ: -2.15, alcoveWidth: 1.88, alcoveHeight: 2.88, recessDepth: 2.05 },
    toiletBooth: { position: [1.24, 0, -3.52] as [number, number, number], width: 1.65, height: 2.8, depth: 2.05 },
    boothFreyaPos: [1.24, 0.48, -3.18] as [number, number, number], boothFreyaYaw: 0,
    boothCamera: { position: [1.12, 1.56, 3.55] as [number, number, number], lookAt: [1.24, 1.32, -2.25] as [number, number, number], damping: 5.8 },
    bathMat: { position: [0, 0.015, 0.08] as [number, number, number], width: 1.56, depth: 0.96 }
  },
  pottySquirm: { bladderThreshold: 45, hipSpeed: 9.2, hipAmpRad: 0.055, pawSpeed: 10.6, pawLiftAmp: 0.042 },
  dirtTiers: { cleanThreshold: 75, lightThreshold: 50, noticeableThreshold: 25, opacityLight: 0.52, opacityNoticeable: 0.78, opacityHeavy: 0.94 },
  /** 32 organic mud splatter patches measured flush onto `public/models/freya.glb` bone-local surfaces. */
  dirtSpots: [
    { node: 'Head', pos: [-0.0928, 0.1247, -0.1942], rot: [2.811, -0.494, 1.973], scale: [0.068, 0.058, 0.068], tier: 1, color: '#54341D', variant: 0, spin: 0.0 },
    { node: 'Head', pos: [-0.0729, 0.1091, 0.1995], rot: [0.215, -0.184, 0.02], scale: [0.064, 0.062, 0.064], tier: 1, color: '#654025', variant: 1, spin: 1.7 },
    { node: 'Head', pos: [-0.1483, 0.0717, -0.1218], rot: [-2.736, -0.564, -1.909], scale: [0.056, 0.061, 0.056], tier: 2, color: '#472B17', variant: 2, spin: 3.4 },
    { node: 'Head', pos: [-0.1422, 0.0759, 0.1275], rot: [-0.316, -0.62, -0.102], scale: [0.058, 0.049, 0.058], tier: 3, color: '#734A2C', variant: 0, spin: 5.1 },
    { node: 'Head', pos: [0.0296, 0.4233, 0.0269], rot: [-1.433, 0.214, 0.186], scale: [0.072, 0.07, 0.072], tier: 1, color: '#5C3920', variant: 1, spin: 0.52 },
    { node: 'Head', pos: [0.0191, 0.3255, -0.1572], rot: [-2.554, 0.039, 0.128], scale: [0.056, 0.061, 0.056], tier: 2, color: '#54341D', variant: 2, spin: 2.22 },
    { node: 'Head', pos: [0.0279, 0.2643, 0.1882], rot: [-0.429, -0.215, -0.047], scale: [0.062, 0.053, 0.062], tier: 3, color: '#472B17', variant: 0, spin: 3.92 },
    { node: 'Head', pos: [-0.209, 0.2243, -0.1035], rot: [-2.793, -0.455, -1.839], scale: [0.046, 0.045, 0.046], tier: 2, color: '#654025', variant: 1, spin: 5.62 },
    { node: 'Head', pos: [-0.2084, 0.2295, 0.1012], rot: [-0.61, -0.972, -0.33], scale: [0.048, 0.052, 0.048], tier: 3, color: '#5C3920', variant: 2, spin: 1.03 },
    { node: 'Head', pos: [-0.2415, 0.1061, -0.0077], rot: [-1.999, -0.975, -1.379], scale: [0.052, 0.044, 0.052], tier: 3, color: '#54341D', variant: 0, spin: 2.73 },
    { node: 'Neck', pos: [-0.3528, 0.0781, 0.0358], rot: [0.187, -1.086, 0.113], scale: [0.092, 0.089, 0.092], tier: 1, color: '#54341D', variant: 1, spin: 4.43 },
    { node: 'Neck', pos: [-0.2597, 0.1043, -0.1607], rot: [-2.671, -0.429, -1.473], scale: [0.078, 0.085, 0.078], tier: 2, color: '#472B17', variant: 2, spin: 6.13 },
    { node: 'Neck', pos: [-0.2603, 0.0921, 0.1733], rot: [-0.577, -0.633, -0.194], scale: [0.082, 0.07, 0.082], tier: 1, color: '#734A2C', variant: 0, spin: 1.55 },
    { node: 'Neck', pos: [-0.3476, -0.0408, 0.0036], rot: [1.456, -1.21, 1.104], scale: [0.072, 0.07, 0.072], tier: 3, color: '#654025', variant: 1, spin: 3.25 },
    { node: 'Neck', pos: [-0.0566, 0.055, -0.2153], rot: [-3.096, 0.32, 2.863], scale: [0.074, 0.081, 0.074], tier: 2, color: '#5C3920', variant: 2, spin: 4.95 },
    { node: 'Neck', pos: [-0.0609, 0.0874, 0.2155], rot: [-0.226, 0.185, 0.021], scale: [0.07, 0.06, 0.07], tier: 3, color: '#54341D', variant: 0, spin: 0.37 },
    { node: 'Spine', pos: [-0.0402, 0.1172, -0.1853], rot: [3.044, -0.011, 0.223], scale: [0.092, 0.089, 0.092], tier: 1, color: '#472B17', variant: 1, spin: 2.07 },
    { node: 'Spine', pos: [-0.0296, 0.107, 0.1876], rot: [0.107, 0.015, -0.001], scale: [0.088, 0.096, 0.088], tier: 2, color: '#54341D', variant: 2, spin: 3.77 },
    { node: 'Spine', pos: [0.143, 0.0432, -0.0141], rot: [-2.051, 1.419, 1.911], scale: [0.095, 0.081, 0.095], tier: 2, color: '#734A2C', variant: 0, spin: 5.47 },
    { node: 'Spine', pos: [-0.1142, -0.0002, -0.1621], rot: [2.447, -0.542, 1.31], scale: [0.078, 0.076, 0.078], tier: 3, color: '#654025', variant: 1, spin: 0.88 },
    { node: 'Body', pos: [-0.1617, 0.1984, -0.097], rot: [2.654, -0.683, 1.92], scale: [0.082, 0.089, 0.082], tier: 3, color: '#472B17', variant: 2, spin: 2.58 },
    { node: 'Body', pos: [-0.1668, 0.1878, 0.0895], rot: [0.494, -0.724, 0.19], scale: [0.076, 0.065, 0.076], tier: 2, color: '#5C3920', variant: 0, spin: 4.28 },
    { node: 'Body', pos: [-0.0361, 0.1036, -0.1604], rot: [-2.359, -0.221, -0.525], scale: [0.094, 0.091, 0.094], tier: 1, color: '#654025', variant: 1, spin: 5.98 },
    { node: 'Body', pos: [0.0034, 0.113, 0.1684], rot: [-0.538, -0.228, -0.063], scale: [0.088, 0.096, 0.088], tier: 3, color: '#54341D', variant: 2, spin: 1.4 },
    { node: 'Leg_FL', pos: [0.0915, 0.2322, -0.0133], rot: [-2.088, 0.953, 1.451], scale: [0.064, 0.054, 0.064], tier: 1, color: '#734A2C', variant: 0, spin: 3.1 },
    { node: 'Leg_FR', pos: [0.0703, 0.187, 0.0758], rot: [-0.33, 0.38, 0.064], scale: [0.062, 0.06, 0.062], tier: 2, color: '#54341D', variant: 1, spin: 4.8 },
    { node: 'Paw_FL', pos: [0.027, 0.1161, -0.0004], rot: [-2.6, 1.308, 2.447], scale: [0.06, 0.065, 0.06], tier: 1, color: '#472B17', variant: 2, spin: 0.22 },
    { node: 'Paw_FR', pos: [0.0172, 0.1101, 0.0301], rot: [-0.13, 0.971, 0.069], scale: [0.062, 0.053, 0.062], tier: 1, color: '#5C3920', variant: 0, spin: 1.92 },
    { node: 'Paw_FL', pos: [0.0317, 0.1543, -0.0197], rot: [2.1, 0.81, -1.283], scale: [0.052, 0.05, 0.052], tier: 2, color: '#54341D', variant: 1, spin: 3.62 },
    { node: 'Paw_FR', pos: [0.0334, 0.1626, 0.0356], rot: [1.004, 0.747, -0.423], scale: [0.052, 0.057, 0.052], tier: 3, color: '#654025', variant: 2, spin: 5.32 },
    { node: 'Leg_BL', pos: [0.0807, 0.1698, -0.0742], rot: [-2.975, -0.019, -0.231], scale: [0.078, 0.066, 0.078], tier: 2, color: '#734A2C', variant: 0, spin: 0.73 },
    { node: 'Leg_BR', pos: [0.0974, 0.1592, 0.0747], rot: [-0.13, 0.048, 0.003], scale: [0.076, 0.074, 0.076], tier: 3, color: '#472B17', variant: 1, spin: 2.43 }
  ] as readonly DirtSpotDef[]
} as const;
