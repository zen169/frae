import type { Raycaster, Scene } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../config/wardrobeConfig';
import type { ActiveRoom, ToiletPhase } from '../types/game';

export type RoomLoc = 'floor' | 'tub' | 'booth' | 'bed' | 'wardrobe';
export interface DropTarget { x: number; y: number; z: number; yaw: number }
export type PropDropAction = 'tub' | 'booth' | 'cabinet' | 'bed';

export const resolveRoomLoc = (room: ActiveRoom, onBed: boolean, wardrobe: boolean, bath: boolean, toilet: ToiletPhase): RoomLoc =>
  room === 'toilet' ? (bath ? 'tub' : (toilet === 'entering' || toilet === 'privacy') ? 'booth' : 'floor')
    : room === 'bedroom' ? (wardrobe ? 'wardrobe' : onBed ? 'bed' : 'floor') : 'floor';

export const resolveLocPose = (loc: RoomLoc, inToilet: boolean, sleeping: boolean): DropTarget => {
  const bp = BATHROOM_CONFIG.props, bed = PET_LAYOUT_CONFIG.bedroomProps.bed, wf = WARDROBE_CONFIG.freya;
  if (loc === 'tub') return { x: bp.bathFreyaPos[0], y: bp.bathFreyaPos[1], z: bp.bathFreyaPos[2], yaw: bp.bathFreyaYaw };
  if (loc === 'booth') return { x: bp.boothFreyaPos[0], y: bp.boothFreyaPos[1], z: bp.boothFreyaPos[2], yaw: bp.boothFreyaYaw };
  if (loc === 'wardrobe') return { x: wf.position[0], y: wf.position[1], z: wf.position[2], yaw: wf.yaw };
  if (loc === 'bed') return { x: bed.position[0], y: bed.restY + (sleeping ? bed.sleepYOffset : 0), z: bed.position[2], yaw: bed.facingYaw };
  return inToilet ? { x: bp.bathMat.position[0], y: 0, z: bp.bathMat.position[2], yaw: 0 } : { x: 0, y: 0, z: 0, yaw: 0 };
};

function projectEdgeToZ0(x: number, z: number): number {
  const camZ = PET_LAYOUT_CONFIG.camera.position[2];
  return x * (camZ / (camZ - z));
}

function hitsNamedProp(scene: Scene, ray: Raycaster, name: string): boolean {
  const obj = scene.getObjectByName(name);
  return Boolean(obj && ray.intersectObject(obj, true).length > 0);
}

/** Detects whether releasing a dragged Freya should trigger a prop interaction (raycast first, projected bounds fallback). */
export function detectPropDropAction(
  room: ActiveRoom,
  scene: Scene,
  ray: Raycaster,
  posX: number,
  posY: number
): PropDropAction | null {
  if (room === 'toilet') {
    if (hitsNamedProp(scene, ray, 'Bathtub3D')) return 'tub';
    if (hitsNamedProp(scene, ray, 'ToiletSeatHit') || hitsNamedProp(scene, ray, 'ToiletBooth3D')) return 'booth';
    if (posY < 0.05) return null;
    const tb = BATHROOM_CONFIG.props.bathtub;
    const dw = BATHROOM_CONFIG.props.toiletDoorway;
    if (posX <= projectEdgeToZ0(tb.position[0] + tb.width / 2, tb.position[2])) return 'tub';
    if (posX >= projectEdgeToZ0(dw.centerX - dw.width / 2, dw.wallZ)) return 'booth';
    return null;
  }
  if (room === 'bedroom') {
    if (hitsNamedProp(scene, ray, 'Cabinet3D')) return 'cabinet';
    if (hitsNamedProp(scene, ray, 'Bed3D')) return 'bed';
    if (posY < 0.05) return null;
    const cab = PET_LAYOUT_CONFIG.bedroomProps.cabinet;
    const bed = PET_LAYOUT_CONFIG.bedroomProps.bed;
    if (posX <= projectEdgeToZ0(cab.position[0] + cab.width / 2, cab.position[2])) return 'cabinet';
    if (posX >= bed.position[0] - bed.dropRadiusX) return 'bed';
    return null;
  }
  return null;
}

