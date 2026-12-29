import { getNeedSeverity, MOOD_CONFIG } from '../config/moodConfig';
import type { PetNeeds } from '../types/game';

export interface SmoothMoodState {
  eyeScaleY: number;
  blinkIntervalMult: number;
  blinkDurationMult: number;
  breathSpeedMult: number;
  headNodPitch: number;
  tailSpeedMult: number;
  tailAmpMult: number;
  earDroopZ: number;
  earDroopBackX: number;
  smileCurve: number;
  tongueScale: number;
  bodySwayZ: number;
  headTiltZ: number;
  nextShakeAt: number;
  shakeEndAt: number;
  nextGrumbleAt: number;
  grumbleEndAt: number;
}

export function createInitialMoodState(): SmoothMoodState {
  return {
    eyeScaleY: 1, blinkIntervalMult: 1, blinkDurationMult: 1, breathSpeedMult: 1, headNodPitch: 0,
    tailSpeedMult: 1, tailAmpMult: 1, earDroopZ: 0, earDroopBackX: 0, smileCurve: 1, tongueScale: 1,
    bodySwayZ: 0, headTiltZ: 0,
    nextShakeAt: 3.4, shakeEndAt: 0, nextGrumbleAt: 3.8, grumbleEndAt: 0
  };
}

const MOOD_OUT = { dirtyShake: 0, grumbleWiggle: 0, sleepyNod: 0, hungerSway: 0, hungerTilt: 0 };

/** Step smoothed mood targets + periodic scruffy-shake / hunger-grumble offsets. */
export function stepMoodState(m: SmoothMoodState, needs: PetNeeds, t: number, dt: number, isSleeping: boolean) {
  const eS = isSleeping ? 0 : getNeedSeverity(needs.energy);
  const hS = isSleeping ? 0 : getNeedSeverity(needs.happiness);
  const fS = isSleeping ? 0 : getNeedSeverity(needs.hunger);
  const dS = isSleeping ? 0 : getNeedSeverity(needs.hygiene);
  const mc = MOOD_CONFIG;
  const k = 1 - Math.exp(-mc.moodLerpSpeed * dt);

  m.eyeScaleY += (mc.energy.eyeScaleY[eS] - m.eyeScaleY) * k;
  m.blinkIntervalMult += (mc.energy.blinkIntervalMult[eS] - m.blinkIntervalMult) * k;
  m.blinkDurationMult += (mc.energy.blinkDurationMult[eS] - m.blinkDurationMult) * k;
  m.breathSpeedMult += (mc.energy.breathSpeedMult[eS] - m.breathSpeedMult) * k;
  m.headNodPitch += (mc.energy.headNodPitchRad[eS] - m.headNodPitch) * k;
  m.tailSpeedMult += (mc.happiness.tailSpeedMult[hS] - m.tailSpeedMult) * k;
  m.tailAmpMult += (mc.happiness.tailAmpMult[hS] - m.tailAmpMult) * k;
  m.earDroopZ += (mc.happiness.earDroopZ[hS] - m.earDroopZ) * k;
  m.earDroopBackX += (mc.happiness.earDroopBackX[hS] - m.earDroopBackX) * k;
  m.smileCurve += (mc.happiness.smileCurve[hS] - m.smileCurve) * k;

  const tuckTongue = !isSleeping && (hS >= mc.happiness.tuckTongueAtSeverity || fS >= mc.hunger.tuckTongueAtSeverity);
  m.tongueScale += ((tuckTongue ? 0.01 : 1) - m.tongueScale) * Math.min(1, dt * 8);
  m.bodySwayZ += (mc.hunger.bodySwayZ[fS] - m.bodySwayZ) * k;
  m.headTiltZ += (mc.hunger.headTiltZ[fS] - m.headTiltZ) * k;

  // Periodic scruffy shake/scratch wiggle when dirty (hygiene < 70%).
  let dirtyShake = 0;
  if (dS > 0) {
    if (t >= m.nextShakeAt) {
      m.shakeEndAt = t + mc.hygiene.shakeDurationSec;
      m.nextShakeAt = t + mc.hygiene.shakeIntervalSec[dS];
    }
    if (t < m.shakeEndAt) {
      const env = Math.sin(((m.shakeEndAt - t) / mc.hygiene.shakeDurationSec) * Math.PI);
      dirtyShake = Math.sin(t * 6.0) * (mc.hygiene.shakeAmp[dS] * 0.45) * env;
    }
  } else {
    m.shakeEndAt = 0;
  }

  // Occasional tiny grumble wiggle when very hungry (< 30%).
  let grumbleWiggle = 0;
  if (fS === 3) {
    if (t >= m.nextGrumbleAt) {
      m.grumbleEndAt = t + 0.55;
      m.nextGrumbleAt = t + mc.hunger.cravingIntervalSec;
    }
    if (t < m.grumbleEndAt) {
      const env = Math.sin(((m.grumbleEndAt - t) / 0.55) * Math.PI);
      grumbleWiggle = Math.sin(t * 5.2) * (mc.hunger.grumbleWiggleAmp * 0.55) * env;
    }
  } else {
    m.grumbleEndAt = 0;
  }

  const sleepyNod = eS === 3 ? Math.max(0, Math.sin(t * mc.energy.headNodSpeed)) * mc.energy.headNodAmp : 0;
  const hungerSway = Math.sin(t * mc.hunger.swaySpeed) * m.bodySwayZ;
  const hungerTilt = (0.65 + 0.35 * Math.sin(t * mc.hunger.swaySpeed - 0.6)) * m.headTiltZ;

  MOOD_OUT.dirtyShake = dirtyShake;
  MOOD_OUT.grumbleWiggle = grumbleWiggle;
  MOOD_OUT.sleepyNod = sleepyNod;
  MOOD_OUT.hungerSway = hungerSway;
  MOOD_OUT.hungerTilt = hungerTilt;
  return MOOD_OUT;
}

