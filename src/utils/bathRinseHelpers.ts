import { Vector3, type Group, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { resetFoamSlotGroup, type FoamSlotDef, type FoamSlotRuntime } from './bathFoamHelpers';

// Pre-allocated scratch vectors to guarantee zero GC allocations inside useFrame.
const REST_W = new Vector3();
const TARGET_W = new Vector3();

const easeOutQuad = (u: number): number => 1 - (1 - u) * (1 - u);
const easeInQuad = (u: number): number => u * u;

/** Soft sinusoidal bounce `1.0 -> 1 + amp -> 1.0` with zero slope at both ends when re-soaped. */
export function computeReSoapPuffScale(remaining: number, durationSec: number, amp: number): number {
  if (remaining <= 0 || durationSec <= 0) return 1;
  const u = Math.min(1, Math.max(0, 1 - remaining / durationSec));
  const s = Math.sin(u * Math.PI);
  return 1 + amp * s * s;
}

/**
 * Progressively rinses an active foam slot ONLY while directly underneath the shower stream.
 * If water moves away mid-rinse, `wetProgress`, shrunk scale, and vertical drop stay paused
 * until water returns to finish washing it down to `wetProgress >= 1`.
 */
export function stepFoamSlotRinseAndTransform(
  slot: FoamSlotDef,
  st: FoamSlotRuntime,
  g: Group,
  spraying: boolean,
  showerWorldX: number,
  t: number,
  dt: number
): { removed: boolean; rinsedNow: boolean } {
  const fm = BATHROOM_CONFIG.foam;
  const rail = BATHROOM_CONFIG.showerRail;
  const attachObj = g.parent;
  let rinsedNow = false;

  if (attachObj) {
    REST_W.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]).applyMatrix4(attachObj.matrixWorld);
    if (spraying && Math.abs(REST_W.x - showerWorldX) < rail.rinseRadius) {
      st.wetProgress = Math.min(1, st.wetProgress + dt / fm.rinseDurationSec);
      rinsedNow = true;
    }
    if (st.wetProgress >= 1) {
      resetFoamSlotGroup(slot, st, g);
      return { removed: true, rinsedNow };
    }
    const dropWorldY = easeInQuad(st.wetProgress) * fm.maxRinseDropWorldY;
    if (dropWorldY > 0.0001) {
      TARGET_W.set(REST_W.x, REST_W.y - dropWorldY, REST_W.z);
      attachObj.worldToLocal(TARGET_W);
      g.position.copy(TARGET_W);
    } else {
      g.position.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]);
    }
  } else if (st.wetProgress >= 1) {
    resetFoamSlotGroup(slot, st, g);
    return { removed: true, rinsedNow };
  }

  if (st.reSoapRemaining > 0) st.reSoapRemaining = Math.max(0, st.reSoapRemaining - dt);
  const popU = Math.min(1, Math.max(0, (t - st.revealedAt) / fm.popInDurationSec));
  const popScale = 1 - Math.pow(1 - popU, 3);
  const shrinkScale = easeOutQuad(Math.max(0, 1 - st.wetProgress));
  const puffScale = computeReSoapPuffScale(st.reSoapRemaining, fm.reSoapPulseDurationSec, fm.reSoapPulseAmp);
  g.scale.setScalar(Math.max(0.0001, slot.radius * popScale * shrinkScale * puffScale));
  g.visible = shrinkScale > 0.001;
  return { removed: false, rinsedNow };
}

/** Progressively fades dirt spots over `rinseDurationSec` ONLY while beneath the shower stream. */
export function stepDirtRinse(
  maxTier: 0 | 1 | 2 | 3, spraying: boolean, showerWorldX: number, rinseRadius: number,
  rinseDurationSec: number, dt: number, elapsed: number, dirtFade: number[],
  dirtMeshes: (Mesh | null)[], tmpW: Vector3
): { remaining: number; rinsedAny: boolean } {
  const dirtSpots = BATHROOM_CONFIG.dirtSpots;
  let remaining = 0, rinsedAny = false;
  for (let idx = 0; idx < dirtSpots.length; idx++) {
    if (dirtSpots[idx].tier > maxTier) continue;
    const curFade = dirtFade[idx] ?? 0;
    if (curFade >= 0.99) continue;
    const dm = dirtMeshes[idx];
    if (!dm) { if (elapsed < 0.25) remaining++; continue; }
    if (spraying) {
      dm.getWorldPosition(tmpW);
      if (Math.abs(tmpW.x - showerWorldX) < rinseRadius) {
        const nextFade = Math.min(1, curFade + dt / rinseDurationSec);
        dirtFade[idx] = nextFade; rinsedAny = true;
        if (nextFade < 0.99) remaining++;
        continue;
      }
    }
    remaining++;
  }
  return { remaining, rinsedAny };
}

