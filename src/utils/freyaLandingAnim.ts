export interface LandingCushionState {
  active: boolean;
  t: number;
  duration: number;
  intensity: number;
}

export interface LandingFlexOutput {
  neck: number;
  head: number;
  tail: number;
}

export function createLandingCushionState(): LandingCushionState {
  return { active: false, t: 0, duration: 0.36, intensity: 0 };
}

/**
 * Scales landing cushion intensity proportionally to peak fall height (meters):
 * - Low drop (< 0.25m): barely noticeable gentle settle (0..0.20)
 * - High drop (~1.0m+): smooth, deeper upper-body cushioned flex & recover (up to 1.0)
 */
export function computeLandingIntensity(fallHeight: number): number {
  if (fallHeight <= 0.04) return 0;
  if (fallHeight < 0.25) return ((fallHeight - 0.04) / 0.21) * 0.2;
  return Math.min(1, 0.2 + ((fallHeight - 0.25) / 0.75) * 0.8);
}

/** Starts a smooth non-oscillating floor-safe upper-body cushion dip after touching down. */
export function triggerLandingCushion(st: LandingCushionState, fallHeight: number): void {
  const intensity = computeLandingIntensity(fallHeight);
  if (intensity <= 0.005) {
    st.active = false;
    st.t = 0;
    st.intensity = 0;
    return;
  }
  st.active = true;
  st.t = 0;
  st.intensity = intensity;
  st.duration = 0.28 + intensity * 0.22;
}

function cushionEnvelope(u: number, peakU: number): number {
  if (u <= 0 || u >= 1) return 0;
  return u < peakU
    ? Math.sin((u / peakU) * Math.PI * 0.5)
    : Math.pow(0.5 + 0.5 * Math.cos(((u - peakU) / (1 - peakU)) * Math.PI), 1.35);
}

const LAND_OUT: LandingFlexOutput = { neck: 0, head: 0, tail: 0 };

/**
 * Returns floor-safe upper-body cushion weights strictly above the legs (`neck`, `head`/`ears`, `tail`).
 * NEVER drops `Body` or pitches `Body`/`Spine`/`Leg_*` downward (since `Leg_FL/FR` are children of `Spine`/`Body`).
 */
export function stepLandingCushion(st: LandingCushionState, dt: number): LandingFlexOutput {
  if (!st.active) { LAND_OUT.neck = 0; LAND_OUT.head = 0; LAND_OUT.tail = 0; return LAND_OUT; }
  st.t += dt;
  const u = st.t / Math.max(0.05, st.duration);
  if (u >= 1) {
    st.active = false;
    st.intensity = 0;
    LAND_OUT.neck = 0; LAND_OUT.head = 0; LAND_OUT.tail = 0;
    return LAND_OUT;
  }
  const headU = Math.max(0, (u - 0.06) / 0.94);
  const tailU = Math.max(0, (u - 0.03) / 0.97);
  LAND_OUT.neck = cushionEnvelope(u, 0.26) * st.intensity;
  LAND_OUT.head = cushionEnvelope(headU, 0.30) * st.intensity;
  LAND_OUT.tail = cushionEnvelope(tailU, 0.28) * st.intensity;
  return LAND_OUT;
}
