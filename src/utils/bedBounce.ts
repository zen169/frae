import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';

/** Zero-GC mutable damped-spring state shared between `Bed3D` and `FreyaModel`. */
export interface BedBounceState {
  /** Positive = downward mattress compression (`scaleY = 1 - disp`). */
  disp: number;
  vel: number;
  scaleY: number;
  scaleXZ: number;
  /** Signed vertical cushion offset in meters applied to Freya on the bed. */
  offsetY: number;
  lastClock: number;
  active: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function createBedBounceState(): BedBounceState {
  return { disp: 0, vel: 0, scaleY: 1, scaleXZ: 1, offsetY: 0, lastClock: -1, active: false };
}

/**
 * Fires a plush mattress squash-and-rebound impulse scaled by `sqrt(fallHeight)`
 * (matching physical impact speed `sqrt(2*g*h)` so higher drops dip deeper).
 */
export function triggerBedBounce(state: BedBounceState, fallHeight: number): void {
  const cfg = PET_LAYOUT_CONFIG.bedroomProps.bedBounce;
  const h = Math.max(cfg.minFallHeight, fallHeight);
  const peakDip = clamp(Math.sqrt(h / cfg.refFallHeight) * cfg.maxDip, 0.055, cfg.maxDipCap);
  // Underdamped oscillator peak factor: for k=195, c=9.2 -> v0 / peakDip ≈ 21.48.
  const wn = Math.sqrt(cfg.stiffness);
  const zeta = cfg.damping / (2 * wn);
  const wd = wn * Math.sqrt(Math.max(0.05, 1 - zeta * zeta));
  const tPeak = Math.atan2(wd, zeta * wn) / wd;
  const peakUnit = (Math.exp(-zeta * wn * tPeak) * Math.sin(wd * tPeak)) / wd;
  const impulseVel = peakDip / Math.max(0.01, peakUnit);
  state.vel = Math.max(state.vel, impulseVel);
  state.active = true;
}

/**
 * Advances the damped spring once per render frame using `clockElapsed` so `Bed3D`
 * and `FreyaModel` read the exact same `scaleY`, `scaleXZ`, and `offsetY` with zero lag.
 */
export function stepBedBounce(state: BedBounceState, clockElapsed: number): BedBounceState {
  if (state.lastClock < 0) {
    state.lastClock = clockElapsed;
    return state;
  }
  const rawDt = clockElapsed - state.lastClock;
  if (rawDt <= 0.0001) return state;
  state.lastClock = clockElapsed;
  if (!state.active) return state;

  const cfg = PET_LAYOUT_CONFIG.bedroomProps.bedBounce;
  const dt = Math.min(rawDt, 0.05);
  // Sub-step semi-implicit Euler for unconditional spring stability on 30-120Hz displays.
  const steps = dt > 0.018 ? 2 : 1;
  const subDt = dt / steps;
  for (let i = 0; i < steps; i++) {
    const accel = -cfg.stiffness * state.disp - cfg.damping * state.vel;
    state.vel += accel * subDt;
    state.disp += state.vel * subDt;
  }
  state.disp = clamp(state.disp, -0.14, cfg.maxDipCap + 0.04);

  if (Math.abs(state.disp) < 0.0008 && Math.abs(state.vel) < 0.008) {
    state.disp = 0;
    state.vel = 0;
    state.scaleY = 1;
    state.scaleXZ = 1;
    state.offsetY = 0;
    state.active = false;
    return state;
  }

  const sy = clamp(1 - state.disp, 0.72, 1.14);
  const invSqrt = 1 / Math.sqrt(sy);
  state.scaleY = sy;
  state.scaleXZ = 1 + (invSqrt - 1) * cfg.xzPuffFactor;
  state.offsetY = (sy - 1) * cfg.cushionHeight;
  return state;
}

