import { useCallback, useEffect, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';
import type { ActiveRoom, FreyaNodeName, ToiletPhase, TouchPart } from '../types/game';
import { detectPropDropAction, resolveLocPose, resolveRoomLoc, type DropTarget, type RoomLoc } from '../utils/freyaDropTargets';
import { createLandingCushionState, stepLandingCushion, triggerLandingCushion } from '../utils/freyaLandingAnim';
import { resolveFreyaHitPart } from '../utils/freyaLookAt';
import { playSound } from '../utils/sound';

interface PressState { pointerId: number; startX: number; startY: number; curX: number; curY: number; part: TouchPart; pawName: FreyaNodeName | null; pickedUp: boolean }

const Z_PLANE = new Plane(new Vector3(0, 0, 1), 0), RAY = new Raycaster(), NDC = new Vector2(), HIT = new Vector3();
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface UseFreyaDragParams {
  activeRoom: ActiveRoom; isOnBed: boolean; isSleeping: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  rootRef?: React.MutableRefObject<Object3D | null>;
  soundMuted: boolean; onSetOnBed: (onBed: boolean) => void;
  onDropBathroomTub: () => void; onDropBathroomBooth: () => void; onDropBedroomCabinet: () => void;
  onPickupStart?: () => void; onDropLanding?: (onBedDrop: boolean) => void;
  onTap: (part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => void;
}
/** Tap-vs-pickup drag physics w/ `grabOffset`, peak-height landing cushion, pose interrupt, & prop drops. */
export function useFreyaDrag({
  activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, rootRef, soundMuted,
  onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onPickupStart, onDropLanding, onTap
}: UseFreyaDragParams) {
  const { camera, gl, scene } = useThree(), pressRef = useRef<PressState | null>(null);
  const soundMutedRef = useRef(soundMuted), roomRef = useRef(activeRoom), onBedRef = useRef(isOnBed), sleepRef = useRef(isSleeping);
  const wardrobeRef = useRef(isWardrobe), bathRef = useRef(isBath), toiletRef = useRef<ToiletPhase>(toiletPhase), onSetOnBedRef = useRef(onSetOnBed);
  const onDropTubRef = useRef(onDropBathroomTub), onDropBoothRef = useRef(onDropBathroomBooth), onDropCabRef = useRef(onDropBedroomCabinet);
  const onPickupStartRef = useRef(onPickupStart), onDropLandingRef = useRef(onDropLanding);
  soundMutedRef.current = soundMuted; roomRef.current = activeRoom; onBedRef.current = isOnBed; sleepRef.current = isSleeping;
  wardrobeRef.current = isWardrobe; bathRef.current = isBath; toiletRef.current = toiletPhase; onSetOnBedRef.current = onSetOnBed;
  onDropTubRef.current = onDropBathroomTub; onDropBoothRef.current = onDropBathroomBooth; onDropCabRef.current = onDropBedroomCabinet;
  onPickupStartRef.current = onPickupStart; onDropLandingRef.current = onDropLanding;

  const initLoc = resolveRoomLoc(activeRoom, isOnBed, isWardrobe, isBath, toiletPhase);
  const initPose = resolveLocPose(initLoc, activeRoom === 'toilet', isSleeping);
  const posXRef = useRef<number>(initPose.x), posYRef = useRef<number>(initPose.y), posZRef = useRef<number>(initPose.z);
  const yawRef = useRef<number>(initPose.yaw), freeFloorXRef = useRef<number | null>(null), prevRoomRef = useRef<ActiveRoom>(activeRoom);
  const prevLocRef = useRef<RoomLoc>(initLoc), dropTargetRef = useRef<DropTarget | null>(null);
  const grabOffsetRef = useRef<{ dx: number; dy: number } | null>(null), liftElapsedRef = useRef(0), smoothTiltRef = useRef(0), dropVelRef = useRef(0);
  const isDroppingRef = useRef(false), maxDropHeightRef = useRef(0), landRef = useRef(createLandingCushionState());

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
        landRef.current.active = false; maxDropHeightRef.current = 0;
        onPickupStartRef.current?.();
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
        const rect = gl.domElement.getBoundingClientRect();
        NDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        RAY.setFromCamera(NDC, camera);
        const action = e.type === 'pointercancel' ? null : detectPropDropAction(roomRef.current, scene, RAY, posXRef.current, posYRef.current);
        if (action === 'tub' || action === 'booth' || action === 'cabinet') {
          freeFloorXRef.current = null;
          if (action === 'tub') onDropTubRef.current();
          else if (action === 'booth') onDropBoothRef.current();
          else onDropCabRef.current();
          return;
        }
        if (action === 'bed') { freeFloorXRef.current = null; prevLocRef.current = 'bed'; onSetOnBedRef.current(true); }
        else { if (onBedRef.current) { prevLocRef.current = 'floor'; onSetOnBedRef.current(false); } freeFloorXRef.current = posXRef.current; }
        onDropLandingRef.current?.(action === 'bed');
        if (posYRef.current > 0.005) { isDroppingRef.current = true; dropTargetRef.current = null; dropVelRef.current = 0; maxDropHeightRef.current = Math.max(maxDropHeightRef.current, posYRef.current); }
      } else { onTap(p.part, p.pawName, p.curX, p.curY); }
    };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    return () => { isDraggingPetRef.current = false; isPickedUpRef.current = false; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
  }, [camera, gl, isDraggingPetRef, isPickedUpRef, mapPointerToPlane, onTap, scene]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (toiletRef.current !== 'idle' || bathRef.current) return;
    if (!wardrobeRef.current) isDraggingPetRef.current = true;
    const { part, pawName } = resolveFreyaHitPart(e.object, e.point, rootRef?.current ?? null);
    pressRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, curX: e.clientX, curY: e.clientY, part, pawName, pickedUp: false };
  }, [isDraggingPetRef, rootRef]);

  const stepPhysics = (dt: number) => {
    const pk = PET_LAYOUT_CONFIG.pickup, bed = PET_LAYOUT_CONFIG.bedroomProps.bed;
    const p = pressRef.current, held = Boolean(p?.pickedUp);
    if (prevRoomRef.current !== roomRef.current) {
      prevRoomRef.current = roomRef.current; freeFloorXRef.current = null; prevLocRef.current = 'floor';
      dropTargetRef.current = null; isDroppingRef.current = false; dropVelRef.current = 0;
    }
    const inToiletRoom = roomRef.current === 'toilet', inBedroom = roomRef.current === 'bedroom';
    const curLoc = resolveRoomLoc(roomRef.current, onBedRef.current, wardrobeRef.current, bathRef.current, toiletRef.current);

    if ((inToiletRoom || inBedroom) && curLoc !== prevLocRef.current) {
      prevLocRef.current = curLoc;
      const target = resolveLocPose(curLoc, inToiletRoom, sleepRef.current);
      posXRef.current = target.x; posZRef.current = target.z; yawRef.current = target.yaw;
      posYRef.current = target.y + BATHROOM_CONFIG.bathDrop.heightOffset;
      dropTargetRef.current = target; dropVelRef.current = 0; isDroppingRef.current = true;
      maxDropHeightRef.current = BATHROOM_CONFIG.bathDrop.heightOffset; landRef.current.active = false; smoothTiltRef.current = 0;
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
      maxDropHeightRef.current = Math.max(maxDropHeightRef.current, Math.max(0, posYRef.current - baseY));
    } else if (isDroppingRef.current) {
      maxDropHeightRef.current = Math.max(maxDropHeightRef.current, Math.max(0, posYRef.current - baseY));
      const dtgt = dropTargetRef.current;
      dropVelRef.current -= (dtgt ? BATHROOM_CONFIG.bathDrop.gravity : pk.dropGravity) * dt;
      posYRef.current += dropVelRef.current * dt;
      if (dtgt) { posXRef.current = dtgt.x; posZRef.current = dtgt.z; yawRef.current = dtgt.yaw; }
      else if (onBedTarget) { posXRef.current += (bed.position[0] - posXRef.current) * moveK; posZRef.current += (bed.position[2] - posZRef.current) * moveK; }
      if (posYRef.current <= baseY) {
        const fallHeight = Math.max(0, maxDropHeightRef.current);
        posYRef.current = baseY; isDroppingRef.current = false; dropTargetRef.current = null; dropVelRef.current = 0; maxDropHeightRef.current = 0;
        triggerLandingCushion(landRef.current, fallHeight);
        playSound('land', soundMutedRef.current);
      }
    } else {
      const rest = resolveLocPose(curLoc, inToiletRoom, sleepRef.current);
      const tx = curLoc === 'floor' ? (freeFloorXRef.current ?? rest.x) : rest.x;
      posXRef.current += (tx - posXRef.current) * moveK; posYRef.current += (rest.y - posYRef.current) * moveK;
      posZRef.current += (rest.z - posZRef.current) * moveK; yawRef.current += (rest.yaw - yawRef.current) * moveK;
    }

    smoothTiltRef.current += (targetTilt - smoothTiltRef.current) * (1 - Math.exp(-12 * dt));
    const landDip = stepLandingCushion(landRef.current, dt);
    return { held, dropping: isDroppingRef.current, x: posXRef.current, y: posYRef.current, z: posZRef.current, baseY, yaw: yawRef.current, tiltZ: smoothTiltRef.current, landDip };
  };

  return { handlePointerDown, stepPhysics };
}
