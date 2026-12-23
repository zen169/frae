import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FreyaNodeName } from '../types/game';

export type FreyaNodeMap = Partial<Record<FreyaNodeName, Object3D>>;

const TRACKED_NODES: readonly FreyaNodeName[] = [
  'FreyaRoot',
  'Body',
  'Head',
  'HeadMesh',
  'Snout',
  'Nose',
  'Tongue',
  'Eye_L',
  'Eye_R',
  'Ear_L',
  'Ear_R',
  'Anchor_Hat',
  'Anchor_Glasses',
  'Tail',
  'Paw_FL',
  'Paw_FR',
  'Paw_BL',
  'Paw_BR',
  'Collar'
];

/** Verify first 4 bytes are ASCII "glTF" so Vite SPA HTML fallbacks never crash GLTFLoader. */
function isValidGlbHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

/**
 * Safely fetches `/models/freya.glb`. Returns the parsed Object3D if valid, or null otherwise.
 */
export async function loadCustomGlbIfPresent(url: string): Promise<Object3D | null> {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    if (!isValidGlbHeader(buffer)) return null;

    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, '');
    return gltf.scene;
  } catch {
    return null;
  }
}

/** Collect all Blender-compatible named nodes under a Freya hierarchy. */
export function collectNamedNodes(root: Object3D): FreyaNodeMap {
  const map: FreyaNodeMap = {};
  const wanted = new Set<string>(TRACKED_NODES);
  root.traverse((obj) => {
    if (obj.name && wanted.has(obj.name)) {
      map[obj.name as FreyaNodeName] = obj;
    }
  });
  return map;
}

