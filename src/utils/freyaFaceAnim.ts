import { MathUtils, type Mesh, type Object3D } from 'three';
import type { FreyaNodeName } from '../types/game';
import type { FreyaNodeMap } from './loadCustomGlb';

export interface MouthMorphRef {
  mesh: Mesh;
  index: number;
}

export interface EyelidAnimState {
  upperAngle: number;
  lowerAngle: number;
  nextBlinkAt: number;
}

export interface MouthAnimState {
  open: number;
  nextPantAt: number;
  pantEndAt: number;
  pantDuration: number;
}

const UPPER_LIDS: readonly FreyaNodeName[] = ['Eyelid_Upper_L', 'Eyelid_Upper_R'];
const LOWER_LIDS: readonly FreyaNodeName[] = ['Eyelid_Lower_L', 'Eyelid_Lower_R'];
const UPPER_CLOSED_RAD = 1.26; // ~72 deg forward/down over eye (matches Blender verified closed angle)
const LOWER_CLOSED_RAD = -0.63; // ~-36 deg upward over eye
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function createEyelidAnimState(): EyelidAnimState {
  return { upperAngle: 0, lowerAngle: 0, nextBlinkAt: 2.2 };
}

export function createMouthAnimState(): MouthAnimState {
  return { open: 0, nextPantAt: 12 + Math.random() * 6, pantEndAt: 0, pantDuration: 2.1 };
}

/** Locates the mesh holding the Blender `MouthOpen` morph target (shape key), if exported. */
export function findMouthMorphTarget(root: Object3D): MouthMorphRef | null {
  let found: MouthMorphRef | null = null;
  root.traverse((obj) => {
    if (found) return;
    const mesh = obj as Mesh;
    const dict = mesh.morphTargetDictionary;
    if (!mesh.isMesh || !dict || !mesh.morphTargetInfluences) return;
    const key = Object.keys(dict).find((k) => k.toLowerCase() === 'mouthopen');
    if (key !== undefined) found = { mesh, index: dict[key] };
  });
  return found;
}

export function hasRealEyelids(nodes: FreyaNodeMap): boolean {
  return Boolean(nodes.Eyelid_Upper_L || nodes.Eyelid_Upper_R);
}

/**
 * Smoothly rotates real 3D eyelids (`Eyelid_Upper_L/R`, `Eyelid_Lower_L/R`) around their local +X axis
 * for cosine-eased natural blinking, sleepy energy drooping (`energy < 70%`), and full closed sleep eyes.
 * Falls back cleanly to legacy Eye scale-Y blinking only when no eyelid nodes exist.
 */
export function applyEyelidsOrEyeScale(
  nodes: FreyaNodeMap,
  restScaleY: Partial<Record<'Eye_L' | 'Eye_R', number>>,
  usingMixer: boolean,
  st: EyelidAnimState,
  t: number,
  dt: number,
  energy: number,
  blinkIntervalSec: number,
  blinkJitterSec: number,
  blinkDurationSec: number,
  blinkIntervalMult: number,
  blinkDurationMult: number,
  isSleeping: boolean,
  eyeSquint: boolean,
  hovering: boolean,
  moodEyeScaleY: number
): void {
  const dur = blinkDurationSec * blinkDurationMult * 1.25;
  const elapsed = t - st.nextBlinkAt;
  let blinkFactor = 0; // 0 = open, 1 = fully closed
  if (elapsed >= 0 && elapsed <= dur) {
    blinkFactor = 0.5 - 0.5 * Math.cos((elapsed / dur) * Math.PI * 2);
  } else if (elapsed > dur) {
    st.nextBlinkAt = t + (blinkIntervalSec + Math.random() * blinkJitterSec) * blinkIntervalMult;
  }

  if (hasRealEyelids(nodes)) {
    const sleepy = !isSleeping && energy < 70 ? clamp((70 - energy) / 70, 0, 1) * 0.34 : 0;
    const baseClose = isSleeping || eyeSquint ? 1.0 : hovering ? Math.max(0, sleepy * 0.25) : sleepy;
    const closeK = clamp(Math.max(baseClose, blinkFactor), 0, 1);
    const goalUpper = UPPER_CLOSED_RAD * closeK;
    const goalLower = LOWER_CLOSED_RAD * (isSleeping || eyeSquint ? 1.0 : closeK * 0.72);
    const speed = isSleeping ? 5.2 : blinkFactor > 0.05 ? 24 : eyeSquint ? 11.5 : 6.0;
    st.upperAngle = MathUtils.damp(st.upperAngle, goalUpper, speed, dt);
    st.lowerAngle = MathUtils.damp(st.lowerAngle, goalLower, speed, dt);

    for (const k of UPPER_LIDS) {
      const lid = nodes[k];
      if (lid) lid.rotateX(st.upperAngle);
    }
    for (const k of LOWER_LIDS) {
      const lid = nodes[k];
      if (lid) lid.rotateX(st.lowerAngle);
    }
    return;
  }

  const openY = isSleeping || eyeSquint ? 0.12 : (hovering ? Math.min(1.06, moodEyeScaleY * 1.08) : moodEyeScaleY) * (1 - 0.88 * blinkFactor);
  (['Eye_L', 'Eye_R'] as const).forEach((k) => {
    const n = nodes[k];
    if (n && (usingMixer || restScaleY[k] !== undefined)) n.scale.y = (usingMixer ? n.scale.y : restScaleY[k]!) * openY;
  });
}

/**
 * Keeps `MouthOpen` shape key closed (0) at rest, and smoothly opens it during eating, food hover,
 * petting/taps, Happy reactions, and subtle periodic happy pants every ~12–20s when happiness >= 70%.
 */
export function applyMouthOpenMorph(
  target: MouthMorphRef | null,
  st: MouthAnimState,
  t: number,
  dt: number,
  isSleeping: boolean,
  happiness: number,
  hovering: boolean,
  isEating: boolean,
  feedMouthOpen: number,
  rxActive: boolean,
  rxK: number,
  mouthDampSpeed = 14
): void {
  if (!target) return;
  const inf = target.mesh.morphTargetInfluences;
  if (!inf) return;

  let pant = 0;
  const canPant = !isSleeping && !hovering && !isEating && !rxActive && happiness >= 70;
  if (canPant) {
    if (t >= st.nextPantAt) {
      st.pantDuration = 1.9 + Math.random() * 0.6;
      st.pantEndAt = t + st.pantDuration;
      st.nextPantAt = t + 12 + Math.random() * 8;
    }
    if (t < st.pantEndAt) {
      const u = 1 - (st.pantEndAt - t) / st.pantDuration;
      const env = Math.sin(u * Math.PI);
      pant = env * (0.34 + 0.14 * Math.sin(u * Math.PI * 6));
    }
  } else {
    st.pantEndAt = 0;
    if (t >= st.nextPantAt) st.nextPantAt = t + 12 + Math.random() * 8;
  }

  let goal = 0;
  if (!isSleeping) {
    if (isEating) goal = Math.max(goal, feedMouthOpen);
    else if (hovering) goal = Math.max(goal, 0.56 + 0.10 * Math.sin(t * 7.5));
    if (rxActive) goal = Math.max(goal, 0.25 + 0.62 * rxK);
    if (pant > 0) goal = Math.max(goal, pant);
  }

  st.open = MathUtils.damp(st.open, clamp(goal, 0, 1), isEating ? mouthDampSpeed : 6.5, dt);
  const mixerVal = inf[target.index] ?? 0;
  // While eating/drinking, drive MouthOpen explicitly so gulp seals shut & lapping pulses cleanly!
  inf[target.index] = isSleeping ? 0 : isEating ? st.open : Math.max(mixerVal, st.open);
}

