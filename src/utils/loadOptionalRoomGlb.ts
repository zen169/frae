import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ActiveRoom } from '../types/game';

/** Optional custom Blender room `.glb` URLs mapped per room. */
export const OPTIONAL_ROOM_GLB_URLS: Record<ActiveRoom, string> = {
  house: '/models/room_house.glb',
  kitchen: '/models/room_kitchen.glb',
  toilet: '/models/room_toilet.glb',
  bedroom: '/models/room_bedroom.glb'
};

/** Verify first 4 bytes are ASCII "glTF" so Vite SPA HTML fallbacks never crash GLTFLoader. */
function isValidGlbHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

const missingRoomCache = new Set<ActiveRoom>();

/**
 * Safely fetches an optional custom Blender room `.glb` (`/models/room_*.glb`).
 * Returns the parsed `Object3D` scene if valid, or `null` silently if missing/invalid.
 */
export async function loadOptionalRoomGlb(room: ActiveRoom): Promise<Object3D | null> {
  if (missingRoomCache.has(room)) return null;
  const url = OPTIONAL_ROOM_GLB_URLS[room];
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) {
      missingRoomCache.add(room);
      return null;
    }
    const buffer = await res.arrayBuffer();
    if (!isValidGlbHeader(buffer)) {
      missingRoomCache.add(room);
      return null;
    }
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, '');
    gltf.scene.name = gltf.scene.name || `CustomRoom_${room}`;
    return gltf.scene;
  } catch {
    missingRoomCache.add(room);
    return null;
  }
}

/** Disposes geometries, materials, and textures inside a replaced custom room scene. */
export function disposeRoomScene(root: Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as { geometry?: { dispose?: () => void }; material?: unknown };
    mesh.geometry?.dispose?.();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      const rec = m as Record<string, { dispose?: () => void } | undefined> & { dispose?: () => void };
      rec.map?.dispose?.(); rec.normalMap?.dispose?.(); rec.roughnessMap?.dispose?.(); rec.dispose?.();
    }
  });
}

/** Clears cached room misses (useful during dev HMR after dropping a new `.glb`). */
export function resetOptionalRoomCache(): void {
  missingRoomCache.clear();
}
