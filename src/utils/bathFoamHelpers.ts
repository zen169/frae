import { Color, SphereGeometry, type Group } from 'three';
import { BATHROOM_CONFIG, type FoamAttachNode, type FoamSlotDef, type SoapDef } from '../config/bathroomConfig';

export type { FoamAttachNode, FoamSlotDef };

export interface CloudLobe {
  pos: readonly [number, number, number];
  r: number;
}

export interface FoamSlotRuntime {
  status: 'hidden' | 'active';
  targetColorKey: SoapDef['id'];
  revealedAt: number;
  reSoapRemaining: number;
  wetProgress: number;
  currentColor: Color;
  targetColor: Color;
  currentEmissive: Color;
  targetEmissive: Color;
  colorDirty: boolean;
}

/** Single shared low-poly sphere geometry reused across all 35 foam clusters & 20 floating bubbles. */
export const SHARED_FOAM_GEO = new SphereGeometry(1, 10, 8);

/** Precomputed soap colors & highlights for zero allocations inside `useFrame`. */
export const SOAP_COLORS: Record<SoapDef['id'], { color: Color; emissive: Color; foam: Color }> = Object.fromEntries(
  BATHROOM_CONFIG.soaps.map((s) => [
    s.id,
    { color: new Color(s.color), emissive: new Color(s.highlight), foam: new Color(s.foamColor) }
  ])
) as Record<SoapDef['id'], { color: Color; emissive: Color; foam: Color }>;

export const FOAM_ATTACH_NODES: readonly FoamAttachNode[] = ['Head', 'Ear_L', 'Ear_R', 'Neck', 'Spine', 'Body'];

export function resolveMaxDirtTier(cleanliness: number): 0 | 1 | 2 | 3 {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return 0;
  if (cleanliness >= dt.lightThreshold) return 1;
  if (cleanliness >= dt.noticeableThreshold) return 2;
  return 3;
}

/** Deterministic puffy 4–5 sphere cloud cluster (normalized to radius 1) — zero jitter, zero coplanar z-fighting. */
export function buildCloudLobes(seed: number, radius: number): readonly CloudLobe[] {
  const count = radius >= 0.114 ? 5 : 4;
  const lobes: CloudLobe[] = [{ pos: [0, 0, 0], r: 0.56 }];
  const baseAng = seed * 0.93;
  const satCount = count - 1;
  for (let i = 0; i < satCount; i++) {
    const a = baseAng + (i / satCount) * Math.PI * 2;
    const dist = 0.34 + (i % 2) * 0.03;
    const zOff = (i % 2 === 0 ? 0.08 : -0.05) + (((seed + i) % 3) - 1) * 0.02;
    lobes.push({ pos: [Math.cos(a) * dist, Math.sin(a) * dist * 0.92, zOff], r: 0.39 - (i % 2) * 0.02 });
  }
  return lobes;
}

/** Precomputed cluster lobes matching `BATHROOM_CONFIG.foamSlots` index-for-index (allocated once). */
export const PRECOMPUTED_FOAM_LOBES: readonly (readonly CloudLobe[])[] = BATHROOM_CONFIG.foamSlots.map(
  (slot, idx) => buildCloudLobes(idx, slot.radius)
);

export function createInitialFoamSlotStates(): FoamSlotRuntime[] {
  const defId = BATHROOM_CONFIG.soaps[0].id;
  const def = SOAP_COLORS[defId];
  return BATHROOM_CONFIG.foamSlots.map(() => ({
    status: 'hidden',
    targetColorKey: defId,
    revealedAt: 0,
    reSoapRemaining: 0,
    wetProgress: 0,
    currentColor: def.color.clone(),
    targetColor: def.color.clone(),
    currentEmissive: def.emissive.clone(),
    targetEmissive: def.emissive.clone(),
    colorDirty: false
  }));
}

export function colorDistSq(a: Color, b: Color): number {
  const dr = a.r - b.r, dg = a.g - b.g, db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

export function resetFoamSlotGroup(slot: FoamSlotDef, st: FoamSlotRuntime, g: Group | null): void {
  st.status = 'hidden';
  st.revealedAt = 0;
  st.reSoapRemaining = 0;
  st.wetProgress = 0;
  st.colorDirty = false;
  if (!g) return;
  g.visible = false;
  g.scale.setScalar(0.001);
  g.position.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]);
}
