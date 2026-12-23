import { useCallback, useEffect, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../config/wardrobeConfig';
import type { ActiveRoom, FreyaNodeName, ToiletPhase, TouchPart } from '../types/game';
import { playSound } from '../utils/sound';

interface PressState {
  pointerId: number; startX: number; startY: number; curX: number; curY: number;
  part: TouchPart; pawName: FreyaNodeName | null; pickedUp: boolean;
}
type BathLoc = 'floor' | 'tub' | 'booth';

const HEAD_NAMES = new Set(['Head', 'HeadMesh', 'Snout', 'Tongue', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R']);
const PAW_NAMES = new Set(['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']);
const Z_PLANE = new Plane(new Vector3(0, 0, 1), 0), RAY = new Raycaster(), NDC = new Vector2(), HIT = new Vector3();
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function resolveHitPart(obj: Object3D): { part: TouchPart; pawName: FreyaNodeName | null } {
  let cur: Object3D | null = obj;
  while (cur) {
    if (cur.name === 'Nose') return { part: 'nose', pawName: null };
    if (PAW_NAMES.has(cur.name)) return { part: 'paw', pawName: cur.name as FreyaNodeName };
    if (HEAD_NAMES.has(cur.name)) return { part: 'head', pawName: null };
    if (cur.name === 'Body' || cur.name === 'Collar' || cur.name === 'Tail') return { part: 'body', pawName: null };
    cur = cur.parent;
  }
  return { part: 'body', pawName: null };
}

interface UseFreyaDragParams {
  activeRoom: ActiveRoom; isOnBed: boolean; isSleeping: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  soundMuted: boolean; onSetOnBed: (onBed: boolean) => void;
  onTap: (part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => void;
}
/** Tap-vs-pickup drag physics w/ exact `grabOffset`, Bed glide, Wardrobe lock, & Bathroom top-drop teleport. */
export function useFreyaDrag({
  activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, soundMuted, onSetOnBed, onTap
}: UseFreyaDragParams) {
  const { camera, gl } = useThree();
  const pressRef = useRef<PressState | null>(null);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const roomRef = useRef(activeRoom); roomRef.current = activeRoom;
  const onBedRef = useRef(isOnBed); onBedRef.current = isOnBed;
  const sleepRef = useRef(isSleeping); sleepRef.current = isSleeping;
  const wardrobeRef = useRef(isWardrobe); wardrobeRef.current = isWardrobe;
  const bathRef = useRef(isBath); bathRef.current = isBath;
  const toiletRef = useRef<ToiletPhase>(toiletPhase); toiletRef.current = toiletPhase;
  const onSetOnBedRef = useRef(onSetOnBed); onSetOnBedRef.current = onSetOnBed;

  const posXRef = useRef(PET_LAYOUT_CONFIG.root.position[0]), posYRef = useRef(PET_LAYOUT_CONFIG.root.position[1]), posZRef = useRef(PET_LAYOUT_CONFIG.root.position[2]);
  const yawRef = useRef(0), freeFloorXRef = useRef<number | null>(null), prevRoomRef = useRef<ActiveRoom>(activeRoom);
  const prevBathLocRef = useRef<BathLoc>('floor'), dropTargetRef = useRef<{ x: number; y: number; z: number; yaw: number } | null>(null);
  const grabOffsetRef = useRef<{ dx: number; dy: number } | null>(null), liftElapsedRef = useRef(0), smoothTiltRef = useRef(0), dropVelRef = useRef(0);
  const isDroppingRef = useRef(false), bounceRef = useRef({ active: false, t: 0, amp: 0.16 });

  useEffect(() => {
    if (prevRoomRef.current !== activeRoom) {
      prevRoomRef.current = activeRoom; freeFloorXRef.current = null;
      if (activeRoom !== 'toilet') { prevBathLocRef.current = 'floor'; dropTargetRef.current = null; }
    }
  }, [activeRoom]);
  useEffect(() => { if (isOnBed || isWardrobe || isBath || toiletPhase !== 'idle') freeFloorXRef.current = null; }, [isOnBed, isWardrobe, isBath, toiletPhase]);

  const mapPointerToPlane = useCallback((clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    NDC.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    RAY.setFromCamera(NDC, camera);
    return RAY.ray.intersectPlane(Z_PLANE, HIT) ? HIT : null;
  }, [camera, gl]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pressRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      p.curX = e.clientX; p.curY = e.clientY;
      if (!wardrobeRef.current && !bathRef.current && toiletRef.current === 'idle' && !p.pickedUp && Math.hypot(p.curX - p.startX, p.curY - p.startY) > PET_LAYOUT_CONFIG.pickup.dragThresholdPx) {
        p.pickedUp = true; isPickedUpRef.current = true; isDroppingRef.current = false; dropTargetRef.current = null; dropVelRef.current = 0; liftElapsedRef.current = 0;
        const hit = mapPointerToPlane(p.curX, p.curY);
        grabOffsetRef.current = hit ? { dx: posXRef.current - hit.x, dy: posYRef.current - hit.y } : { dx: 0, dy: 0 };
        playSound('pickup', soundMutedRef.current);
      }
    };
    const onUp = (e: PointerEvent) => {
      const p = pressRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      pressRef.current = null; isDraggingPetRef.current = false; isPickedUpRef.current = false; grabOffsetRef.current = null;
      if (p.pickedUp) {
        const bed = PET_LAYOUT_CONFIG.bedroomProps.bed;
        if (roomRef.current === 'bedroom' && posXRef.current >= bed.position[0] - bed.dropRadiusX && posYRef.current >= 0.05) { freeFloorXRef.current = null; onSetOnBedRef.current(true); }
        else { if (onBedRef.current) onSetOnBedRef.current(false); freeFloorXRef.current = posXRef.current; }
        if (posYRef.current > 0.005) { isDroppingRef.current = true; dropTargetRef.current = null; dropVelRef.current = 0; }
      } else { onTap(p.part, p.pawName, p.curX, p.curY); }
    };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    return () => { isDraggingPetRef.current = false; isPickedUpRef.current = false; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
  }, [isDraggingPetRef, isPickedUpRef, mapPointerToPlane, onTap]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (toiletRef.current !== 'idle' || bathRef.current) return;
    if (!wardrobeRef.current) isDraggingPetRef.current = true;
    const { part, pawName } = resolveHitPart(e.object);
    pressRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, curX: e.clientX, curY: e.clientY, part, pawName, pickedUp: false };
  }, [isDraggingPetRef]);

  const stepPhysics = (dt: number) => {
    const pk = PET_LAYOUT_CONFIG.pickup, bed = PET_LAYOUT_CONFIG.bedroomProps.bed, bp = BATHROOM_CONFIG.props;
    const p = pressRef.current, held = Boolean(p?.pickedUp);
    const inToiletRoom = roomRef.current === 'toilet';
    const curLoc: BathLoc = !inToiletRoom ? 'floor' : bathRef.current ? 'tub' : (toiletRef.current === 'entering' || toiletRef.current === 'privacy') ? 'booth' : 'floor';

    if (inToiletRoom && curLoc !== prevBathLocRef.current) {
      prevBathLocRef.current = curLoc;
      const target = curLoc === 'tub' ? { x: bp.bathFreyaPos[0], y: bp.bathFreyaPos[1], z: bp.bathFreyaPos[2], yaw: bp.bathFreyaYaw }
        : curLoc === 'booth' ? { x: bp.boothFreyaPos[0], y: bp.boothFreyaPos[1], z: bp.boothFreyaPos[2], yaw: bp.boothFreyaYaw }
        : { x: bp.bathMat.position[0], y: 0, z: bp.bathMat.position[2], yaw: 0 };
      posXRef.current = target.x; posZRef.current = target.z; yawRef.current = target.yaw;
      posYRef.current = target.y + BATHROOM_CONFIG.bathDrop.heightOffset;
      dropTargetRef.current = target; dropVelRef.current = 0; isDroppingRef.current = true;
      bounceRef.current = { active: false, t: 0, amp: 0 }; smoothTiltRef.current = 0;
    }

    const onBedTarget = roomRef.current === 'bedroom' && onBedRef.current && !wardrobeRef.current;
    const baseY = dropTargetRef.current ? dropTargetRef.current.y : onBedTarget ? bed.restY + (sleepRef.current ? bed.sleepYOffset : 0) : 0;
    const moveK = 1 - Math.exp(-PET_LAYOUT_CONFIG.bedroomProps.moveLerp * dt);
    let targetTilt = 0;

    if (held && p) {
      liftElapsedRef.current = Math.min(pk.liftEaseSec, liftElapsedRef.current + dt);
      const u = pk.liftEaseSec > 0 ? liftElapsedRef.current / pk.liftEaseSec : 1;
      const hit = mapPointerToPlane(p.curX, p.curY);
      if (hit) {
        const off = grabOffsetRef.current ?? { dx: 0, dy: 0 };
        const tx = clamp(hit.x + off.dx, pk.minX, pk.maxX), ty = clamp(hit.y + off.dy + (1 - Math.pow(1 - u, 3)) * pk.liftHeight, pk.minY, pk.maxY);
        const k = 1 - Math.exp(-pk.followLerp * dt), prevX = posXRef.current;
        posXRef.current += (tx - posXRef.current) * k; posYRef.current += (ty - posYRef.current) * k; posZRef.current += (0 - posZRef.current) * k;
        targetTilt = clamp(-(dt > 0.0001 ? (posXRef.current - prevX) / dt : 0) * pk.tiltVelScale, -pk.maxTiltRad, pk.maxTiltRad);
      }
      yawRef.current += (0 - yawRef.current) * moveK;
    } else if (isDroppingRef.current) {
      const dtgt = dropTargetRef.current;
      dropVelRef.current -= (dtgt ? BATHROOM_CONFIG.bathDrop.gravity : pk.dropGravity) * dt;
      posYRef.current += dropVelRef.current * dt;
      if (dtgt) { posXRef.current = dtgt.x; posZRef.current = dtgt.z; yawRef.current = dtgt.yaw; }
      else if (onBedTarget) { posXRef.current += (bed.position[0] - posXRef.current) * moveK; posZRef.current += (bed.position[2] - posZRef.current) * moveK; }
      if (posYRef.current <= baseY) {
        const impact = Math.min(1, Math.abs(dropVelRef.current) / 6.2);
        posYRef.current = baseY; isDroppingRef.current = false; dropTargetRef.current = null; dropVelRef.current = 0;
        bounceRef.current = { active: true, t: 0, amp: 0.06 + impact * 0.12 };
        playSound('land', soundMutedRef.current);
      }
    } else {
      const tx = wardrobeRef.current ? WARDROBE_CONFIG.freya.position[0] : curLoc === 'tub' ? bp.bathFreyaPos[0] : curLoc === 'booth' ? bp.boothFreyaPos[0] : onBedTarget ? bed.position[0] : (freeFloorXRef.current ?? (inToiletRoom ? bp.bathMat.position[0] : 0));
      const ty = curLoc === 'tub' ? bp.bathFreyaPos[1] : curLoc === 'booth' ? bp.boothFreyaPos[1] : baseY;
      const tz = wardrobeRef.current ? WARDROBE_CONFIG.freya.position[2] : curLoc === 'tub' ? bp.bathFreyaPos[2] : curLoc === 'booth' ? bp.boothFreyaPos[2] : onBedTarget ? bed.position[2] : (inToiletRoom ? bp.bathMat.position[2] : 0);
      const tyaw = wardrobeRef.current ? WARDROBE_CONFIG.freya.yaw : curLoc === 'tub' ? bp.bathFreyaYaw : curLoc === 'booth' ? bp.boothFreyaYaw : onBedTarget ? bed.facingYaw : 0;
      posXRef.current += (tx - posXRef.current) * moveK; posYRef.current += (ty - posYRef.current) * moveK; posZRef.current += (tz - posZRef.current) * moveK; yawRef.current += (tyaw - yawRef.current) * moveK;
    }

    smoothTiltRef.current += (targetTilt - smoothTiltRef.current) * (1 - Math.exp(-12 * dt));
    let squash = 0;
    if (bounceRef.current.active) {
      bounceRef.current.t += dt; const u = bounceRef.current.t / 0.36;
      if (u >= 1) bounceRef.current.active = false; else squash = Math.sin(u * Math.PI * 2.5) * Math.exp(-u * 6.5) * bounceRef.current.amp;
    }
    return { held, dropping: isDroppingRef.current, x: posXRef.current, y: posYRef.current, z: posZRef.current, baseY, yaw: yawRef.current, tiltZ: smoothTiltRef.current, squash };
  };

  return { handlePointerDown, stepPhysics };
}
