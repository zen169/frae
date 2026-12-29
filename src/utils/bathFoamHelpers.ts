import type { Mesh, Object3D } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import type { FreyaNodeMap } from './loadCustomGlb';

export type FoamAttachNode =
  | 'Head' | 'Neck' | 'Body' | 'Ear_L' | 'Ear_R'
  | 'Leg_FL' | 'Leg_FR' | 'Leg_BL' | 'Leg_BR'
  | 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR';

export interface FoamBubble {
  id: number;
  nodeName: FoamAttachNode;
  localPos: [number, number, number];
  radius: number;
  color: string;
  highlight: string;
  phase: number;
}

const ATTACH_NODES = new Set<string>([
  'Head', 'Neck', 'Body', 'Ear_L', 'Ear_R',
  'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR',
  'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
]);
const SKIP_SUBTREES = new Set<string>(['Eye_L', 'Eye_R', 'Eyebrow_L', 'Eyebrow_R', 'Jaw', 'Tongue', 'Collar', 'Anchor_Hat', 'Anchor_Glasses', 'Anchor_Outfit']);

export function resolveMaxDirtTier(cleanliness: number): 0 | 1 | 2 | 3 {
  const dt = BATHROOM_CONFIG.dirtTiers;
  if (cleanliness >= dt.cleanThreshold) return 0;
  if (cleanliness >= dt.lightThreshold) return 1;
  if (cleanliness >= dt.noticeableThreshold) return 2;
  return 3;
}

/** Collects Freya's scrubbable 3D meshes (face/muzzle/ears/body/paws), excluding eyes & overlays. */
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

/** Resolves the uniform-scale parent `<group>` node to attach spawned bubbles onto. */
export function resolveAttachNode(obj: Object3D): FoamAttachNode | null {
  let cur: Object3D | null = obj;
  while (cur) {
    if (ATTACH_NODES.has(cur.name)) return cur.name as FoamAttachNode;
    cur = cur.parent;
  }
  return null;
}

