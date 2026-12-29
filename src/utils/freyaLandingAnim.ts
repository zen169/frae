import { Vector3, type Object3D } from 'three';

export interface LandingCushionState {
  active: boolean;
  t: number;
  duration: number;
  intensity: number;
}

const _rootUp = new Vector3();
const _worldPos = new Vector3();

export function createLandingCushionState(): LandingCushionState {
  return { active: false, t: 0, duration: 0.36, intensity: 0 };
}

/**
 * Scales landing cushion intensity proportionally to peak fall height (meters):
 * - Low drop (< 0.25m): barely noticeable gentle settle (0..0.20)
 * - High drop (~1.0m+): smooth, deeper cushioned land-and-recover motion (up to 1.0)
 */
export function computeLandingIntensity(fallHeight: number): number {
  if (fallHeight <= 0.04) return 0;
  if (fallHeight < 0.25) return ((fallHeight - 0.04) / 0.21) * 0.2;
  return Math.min(1, 0.2 + ((fallHeight - 0.25) / 0.75) * 0.8);
}

/** Starts a smooth non-oscillating downward cushion dip after touching down from `fallHeight` meters. */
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
  st.duration = 0.28 + intensity * 0.2;
}

/** Returns smooth [0..1] bone-cushion dip weight (0-slope ease-down + silky recover, zero rubbery bounce). */
export function stepLandingCushion(st: LandingCushionState, dt: number): number {
  if (!st.active) return 0;
  st.t += dt;
  const u = st.t / Math.max(0.05, st.duration);
  if (u >= 1) {
    st.active = false;
    st.intensity = 0;
    return 0;
  }
  const peakU = 0.28;
  const env = u < peakU
    ? Math.sin((u / peakU) * Math.PI * 0.5)
    : Math.pow(0.5 + 0.5 * Math.cos(((u - peakU) / (1 - peakU)) * Math.PI), 1.35);
  return env * st.intensity;
}

/** Translates a bone along `-freyaRootUp` in parent-local space (immune to Blender bone roll & scale). */
export function applyAdditiveWorldDrop(node: Object3D, freyaRoot: Object3D, dropY: number): void {
  if (Math.abs(dropY) < 1e-5) return;
  freyaRoot.updateWorldMatrix(true, false);
  node.updateWorldMatrix(true, false);
  _rootUp.set(0, 1, 0).transformDirection(freyaRoot.matrixWorld).normalize();
  node.getWorldPosition(_worldPos);
  _worldPos.addScaledVector(_rootUp, -dropY);
  if (node.parent) {
    node.parent.updateWorldMatrix(true, false);
    node.parent.worldToLocal(_worldPos);
  }
  node.position.copy(_worldPos);
}

