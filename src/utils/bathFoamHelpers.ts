import type { Mesh, Object3D } from 'three';
import { BATHROOM_CONFIG, type SoapDef } from '../config/bathroomConfig';

export type FoamAttachNode = 'Head' | 'Ear_L' | 'Ear_R';

export interface CloudLobe {
  pos: [number, number, number];
  r: number;
}

export interface FoamBubble {
  id: number;
  nodeName: FoamAttachNode;
  soapId: SoapDef['id'];
  localPos: [number, number, number];
  radius: number;
  spawnedAt: number;
  lobes: CloudLobe[];
}

export const FOAM_ATTACH_NODES: readonly FoamAttachNode[] = ['Head', 'Ear_L', 'Ear_R'];
const ATTACH_SET = new Set<string>(FOAM_ATTACH_NODES);

export function resolveMaxDirtTier(cleanliness: number): 0 | 1 | 2 | 3 {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return 0;
  if (cleanliness >= dt.lightThreshold) return 1;
  if (cleanliness >= dt.noticeableThreshold) return 2;
  return 3;
}

/** Generates a dense, snug overlapping cluster of 4–5 puffy cartoon cloud-foam spheres (normalized to radius 1). */
export function generateCloudLobes(): CloudLobe[] {
  const fm = BATHROOM_CONFIG.foam;
  const count = fm.spheresPerClusterMin + Math.floor(Math.random() * (fm.spheresPerClusterMax - fm.spheresPerClusterMin + 1));
  const lobes: CloudLobe[] = [{ pos: [0, 0, 0], r: 0.72 + Math.random() * 0.12 }];
  const baseAng = Math.random() * Math.PI * 2;
  for (let i = 1; i < count; i++) {
    const a = baseAng + ((i - 1) / Math.max(1, count - 1)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const dist = 0.36 + Math.random() * 0.16;
    lobes.push({
      pos: [Math.cos(a) * dist, Math.sin(a) * dist * 0.85, (Math.random() - 0.5) * 0.24],
      r: 0.48 + Math.random() * 0.16
    });
  }
  return lobes;
}

/** Resolves the face-only attach node (`Head | Ear_L | Ear_R`) from proxy `userData.bathAttachNode` or ancestor hierarchy. */
export function resolveAttachNode(obj: Object3D): FoamAttachNode | null {
  const direct = obj.userData?.bathAttachNode;
  if (typeof direct === 'string' && ATTACH_SET.has(direct)) return direct as FoamAttachNode;
  let cur: Object3D | null = obj;
  while (cur) {
    if (ATTACH_SET.has(cur.name)) return cur.name as FoamAttachNode;
    cur = cur.parent;
  }
  return null;
}

/** Ensures a hit mesh list helper stays typed if needed by callers. */
export function isFaceColliderMesh(obj: Object3D): obj is Mesh {
  return (obj as Mesh).isMesh === true && resolveAttachNode(obj) !== null;
}
