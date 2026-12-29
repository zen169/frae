import type { Mesh, Object3D } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import type { FreyaNodeMap } from './loadCustomGlb';

export type FoamAttachNode =
  | 'Head' | 'Neck' | 'Spine' | 'Body' | 'Ear_L' | 'Ear_R'
  | 'Tail' | 'Tail_Mid' | 'Tail_Tip'
  | 'Leg_FL' | 'Leg_FR' | 'Leg_BL' | 'Leg_BR'
  | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR';

export interface CloudLobe {
  pos: [number, number, number];
  r: number;
}

export interface FoamBubble {
  id: number;
  nodeName: FoamAttachNode;
  localPos: [number, number, number];
  radius: number;
  color: string;
  highlight: string;
  spawnedAt: number;
  lobes: CloudLobe[];
}

export const FOAM_ATTACH_NODES: readonly FoamAttachNode[] = [
  'Head', 'Neck', 'Spine', 'Body', 'Ear_L', 'Ear_R',
  'Tail', 'Tail_Mid', 'Tail_Tip',
  'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR',
  'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
];

const ATTACH_SET = new Set<string>(FOAM_ATTACH_NODES);
const SKIP_SUBTREES = new Set<string>(['Eye_L', 'Eye_R', 'Eyebrow_L', 'Eyebrow_R', 'Jaw', 'Tongue', 'Collar', 'Anchor_Hat', 'Anchor_Glasses', 'Anchor_Outfit']);

export function resolveMaxDirtTier(cleanliness: number): 0 | 1 | 2 | 3 {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return 0;
  if (cleanliness >= dt.lightThreshold) return 1;
  if (cleanliness >= dt.noticeableThreshold) return 2;
  return 3;
}

/** Generates a tight overlapping cluster of 3–5 puffy cartoon cloud-foam spheres (normalized to radius 1). */
export function generateCloudLobes(): CloudLobe[] {
  const fm = BATHROOM_CONFIG.foam;
  const count = fm.spheresPerClusterMin + Math.floor(Math.random() * (fm.spheresPerClusterMax - fm.spheresPerClusterMin + 1));
  const lobes: CloudLobe[] = [{ pos: [0, 0, 0], r: 0.72 + Math.random() * 0.14 }];
  const baseAng = Math.random() * Math.PI * 2;
  for (let i = 1; i < count; i++) {
    const a = baseAng + ((i - 1) / Math.max(1, count - 1)) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
    const dist = 0.42 + Math.random() * 0.24;
    lobes.push({
      pos: [Math.cos(a) * dist, Math.sin(a) * dist * 0.85, (Math.random() - 0.5) * 0.36],
      r: 0.48 + Math.random() * 0.22
    });
  }
  return lobes;
}

/** Fallback collector for Freya's scrubbable meshes if proxy colliders are not yet ready. */
export function collectScrubMeshes(nodes: FreyaNodeMap): Mesh[] {
  const root = nodes.FreyaRoot;
  if (!root) return [];
  const meshes: Mesh[] = [];
  const visit = (obj: Object3D, inSkipped: boolean) => {
    if (SKIP_SUBTREES.has(obj.name) || obj.userData?.ignoreSoapRaycast) return;
    if ((obj as Mesh).isMesh === true && !inSkipped) meshes.push(obj as Mesh);
    for (const child of obj.children) visit(child, inSkipped || SKIP_SUBTREES.has(child.name));
  };
  visit(root, false);
  return meshes;
}

/** Resolves the target attach bone directly from proxy `userData.bathAttachNode` or ancestor hierarchy. */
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
