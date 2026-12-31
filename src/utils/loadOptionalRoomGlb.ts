import type { Object3D } from 'three';
import type { ActiveRoom } from '../types/game';
import { disposeObject3D, loadOptionalGlb, resetCustomAssetCaches } from './customAssetLoader';

/** Optional custom Blender room `.glb` URLs mapped per room. */
export const OPTIONAL_ROOM_GLB_URLS: Record<ActiveRoom, string> = {
  house: '/models/room_house.glb',
  kitchen: '/models/room_kitchen.glb',
  toilet: '/models/room_toilet.glb',
  bedroom: '/models/room_bedroom.glb'
};

/**
 * Safely fetches an optional custom Blender room `.glb` (`/models/room_*.glb`).
 * Returns a cloned `Object3D` scene if valid, or `null` silently if missing/invalid.
 */
export async function loadOptionalRoomGlb(room: ActiveRoom): Promise<Object3D | null> {
  return loadOptionalGlb(OPTIONAL_ROOM_GLB_URLS[room], `CustomRoom_${room}`);
}

/** Disposes geometries and cloned materials inside a replaced custom room scene. */
export function disposeRoomScene(root: Object3D): void {
  disposeObject3D(root, false);
}

/** Clears cached asset misses (useful during dev HMR after dropping a new `.glb`). */
export function resetOptionalRoomCache(): void {
  resetCustomAssetCaches();
}
