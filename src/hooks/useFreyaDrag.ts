import { useCallback, useEffect, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';
import { WARDROBE_CONFIG } from '../config/wardrobeConfig';
import type { ActiveRoom, FreyaNodeName, ToiletPhase, TouchPart } from '../types/game';
import { triggerBedBounce, type BedBounceState } from '../utils/bedBounce';
import { detectPropDropAction, resolveLocPose, resolveRoomLoc, type DropTarget, type RoomLoc } from '../utils/freyaDropTargets';
import { createLandingCushionState, stepLandingCushion, triggerLandingCushion } from '../utils/freyaLandingAnim';
import { resolveFreyaHitPart } from '../utils/freyaLookAt';
import { playSound } from '../utils/sound';

interface PressState {
  pointerId: number; startX: number; startY: number; curX: number; curY: number;
  lastX: number; lastTime: number; part: TouchPart; pawName: FreyaNodeName | null; pickedUp: boolean; spun: boolean;
}
interface UseFreyaDragParams {
  activeRoom: ActiveRoom; isOnBed: boolean; isSleeping: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  bedBounceRef?: React.MutableRefObject<BedBounceState>;
  rootRef?: React.MutableRefObject<Object3D | null>; soundMuted: boolean;
  onSetOnBed: (onBed: boolean) => void; onDropBathroomTub: () => void; onDropBathroomBooth: () => void; onDropBedroomCabinet: () => void;
  onPickupStart?: () => void; onDropLanding?: (onBedDrop: boolean) => void;
  onTap: (part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => void;
}

const Z_PLANE = new Plane(new Vector3(0, 0, 1), 0), RAY = new Raycaster(), NDC = new Vector2(), HIT = new Vector3();
const STEP_OUT = { held: false, dropping: false, onBed: false, dangleWeight: 0, x: 0, y: 0, z: 0, baseY: 0, yaw: 0, tiltZ: 0, landFlex: { neck: 0, head: 0, tail: 0 } };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Tap-vs-pickup drag physics, Wardrobe 360° inertial spin, room drop-in, floor-safe cushion & prop drops. */
export function useFreyaDrag(props: UseFreyaDragParams) {
  const { activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, rootRef, onTap } = props;
  const { camera, gl, scene } = useThree(), pressRef = useRef<PressState | null>(null);
  const latestRef = useRef(props); latestRef.current = props;

  const initLoc = resolveRoomLoc(activeRoom, isOnBed, isWardrobe, isBath, toiletPhase);
  const initPose = resolveLocPose(initLoc, activeRoom === 'toilet', isSleeping);
  const posXRef = useRef(initPose.x), posYRef = useRef(initPose.y), posZRef = useRef(initPose.z), yawRef = useRef(initPose.yaw);
  const freeFloorXRef = useRef<number | null>(null), prevRoomRef = useRef<ActiveRoom>(activeRoom), prevLocRef = useRef<RoomLoc>(initLoc);
  const dropTargetRef = useRef<DropTarget | null>(null), grabOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const liftElapsedRef = useRef(0), smoothTiltRef = useRef(0), dropVelRef = useRef(0), isDroppingRef = useRef(false);
  const maxDropHeightRef = useRef(0), landRef = useRef(createLandingCushionState());
  const prevWardrobeRef = useRef(isWardrobe), prevSleepingRef = useRef(isSleeping), spinYawRef = useRef(0), spinVelRef = useRef(0);

  useEffect(() => { if (isOnBed || isWardrobe || isBath || toiletPhase !== 'idle') freeFloorXRef.current = null; }, [isOnBed, isWardrobe, isBath, toiletPhase]);

  const mapPointerToPlane = useCallback((clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    NDC.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    RAY.setFromCamera(NDC, camera);
    return RAY.ray.intersectPlane(Z_PLANE, HIT) ? HIT : null;
  }, [camera, gl]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pressRef.current, L = latestRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      p.curX = e.clientX; p.curY = e.clientY;
      if (L.isWardrobe) {
        const sc = WARDROBE_CONFIG.spin, now = performance.now(), dx = e.clientX - p.lastX, dt = Math.max(0.008, (now - p.lastTime) / 1000);
        p.lastX = e.clientX; p.lastTime = now;
        if (Math.abs(p.curX - p.startX) > 4 || p.spun) p.spun = true;
        spinYawRef.current += dx * sc.sensitivity;
        spinVelRef.current = clamp((dx * sc.sensitivity) / dt, -sc.maxVel, sc.maxVel);
        return;
      }
      if (!L.isBath && L.toiletPhase === 'idle' && !p.pickedUp && Math.hypot(p.curX - p.startX, p.curY - p.startY) > PET_LAYOUT_CONFIG.pickup.dragThresholdPx) {
        p.pickedUp = true; isPickedUpRef.current = true; isDroppingRef.current = false; dropTargetRef.current = null; dropVelRef.current = 0; liftElapsedRef.current = 0;
        landRef.current.active = false; maxDropHeightRef.current = 0; L.onPickupStart?.();
        const hit = mapPointerToPlane(p.curX, p.curY);
        grabOffsetRef.current = hit ? { dx: posXRef.current - hit.x, dy: posYRef.current - hit.y } : { dx: 0, dy: 0 };
        playSound('pickup', L.soundMuted);
      }
    };
    const onUp = (e: PointerEvent) => {
      const p = pressRef.current, L = latestRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      pressRef.current = null; isDraggingPetRef.current = false; isPickedUpRef.current = false; grabOffsetRef.current = null;
      if (p.spun) return;
      if (p.pickedUp) {
        const rect = gl.domElement.getBoundingClientRect();
        NDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        RAY.setFromCamera(NDC, camera);
        const action = e.type === 'pointercancel' ? null : detectPropDropAction(L.activeRoom, scene, RAY, posXRef.current, posYRef.current);
        if (action === 'tub' || action === 'booth' || action === 'cabinet') {
          freeFloorXRef.current = null;
          if (action === 'tub') L.onDropBathroomTub(); else if (action === 'booth') L.onDropBathroomBooth(); else L.onDropBedroomCabinet();
          return;
        }
        if (action === 'bed') { freeFloorXRef.current = null; prevLocRef.current = 'bed'; L.onSetOnBed(true); }
        else { if (L.isOnBed) { prevLocRef.current = 'floor'; L.onSetOnBed(false); } freeFloorXRef.current = posXRef.current; }
        L.onDropLanding?.(action === 'bed');
        if (posYRef.current > 0.005) { isDroppingRef.current = true; dropTargetRef.current = null; dropVelRef.current = 0; maxDropHeightRef.current = Math.max(maxDropHeightRef.current, posYRef.current); }
        else if (action === 'bed' && L.bedBounceRef) { triggerBedBounce(L.bedBounceRef.current, PET_LAYOUT_CONFIG.bedroomProps.bedBounce.minFallHeight); }
      } else { onTap(p.part, p.pawName, p.curX, p.curY); }
    };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    return () => { isDraggingPetRef.current = false; isPickedUpRef.current = false; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
  }, [camera, gl, isDraggingPetRef, isPickedUpRef, mapPointerToPlane, onTap, scene]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    const L = latestRef.current; e.stopPropagation();
    if (L.toiletPhase !== 'idle' || L.isBath) return;
    isDraggingPetRef.current = true;
    const { part, pawName } = resolveFreyaHitPart(e.object, e.point, rootRef?.current ?? null);
    pressRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, curX: e.clientX, curY: e.clientY, lastX: e.clientX, lastTime: performance.now(), part, pawName, pickedUp: false, spun: false };
    if (L.isWardrobe) spinVelRef.current = 0;
  }, [isDraggingPetRef, rootRef]);

  const beginTopDrop = (target: DropTarget, heightOffset: number, keepYaw: boolean) => {
    posXRef.current = target.x; posZRef.current = target.z; if (!keepYaw) yawRef.current = target.yaw;
    posYRef.current = target.y + heightOffset; dropTargetRef.current = target; dropVelRef.current = 0;
    isDroppingRef.current = true; maxDropHeightRef.current = heightOffset; landRef.current.active = false; smoothTiltRef.current = 0;
  };

  const stepPhysics = (dt: number) => {
    const L = latestRef.current, pk = PET_LAYOUT_CONFIG.pickup, bed = PET_LAYOUT_CONFIG.bedroomProps.bed;
    const rt = PET_LAYOUT_CONFIG.roomTransition, sc = WARDROBE_CONFIG.spin, p = pressRef.current, held = Boolean(p?.pickedUp);
    const inToiletRoom = L.activeRoom === 'toilet', inBedroom = L.activeRoom === 'bedroom';
    const curLoc = resolveRoomLoc(L.activeRoom, L.isOnBed, L.isWardrobe, L.isBath, L.toiletPhase);
    const exitingWardrobe = prevWardrobeRef.current && !L.isWardrobe;
    if (!prevWardrobeRef.current && L.isWardrobe) { spinYawRef.current = yawRef.current; spinVelRef.current = 0; }
    if (exitingWardrobe) { spinVelRef.current = 0; yawRef.current = wrapAngle(spinYawRef.current); spinYawRef.current = 0; }
    prevWardrobeRef.current = L.isWardrobe;

    if (prevRoomRef.current !== L.activeRoom) {
      prevRoomRef.current = L.activeRoom; freeFloorXRef.current = null; prevLocRef.current = curLoc;
      beginTopDrop(resolveLocPose(curLoc, inToiletRoom, L.isSleeping), rt.dropHeightOffset, false);
      L.onDropLanding?.(curLoc === 'bed');
    } else if ((inToiletRoom || inBedroom) && curLoc !== prevLocRef.current) {
      prevLocRef.current = curLoc;
      beginTopDrop(resolveLocPose(curLoc, inToiletRoom, L.isSleeping), BATHROOM_CONFIG.bathDrop.heightOffset, exitingWardrobe);
    }

    const onBedTarget = L.activeRoom === 'bedroom' && L.isOnBed && !L.isWardrobe;
    if (!prevSleepingRef.current && L.isSleeping && onBedTarget && !isDroppingRef.current && L.bedBounceRef) {
      triggerBedBounce(L.bedBounceRef.current, PET_LAYOUT_CONFIG.bedroomProps.bedBounce.sleepFlopHeight);
    }
    prevSleepingRef.current = L.isSleeping;
    const baseY = dropTargetRef.current ? dropTargetRef.current.y : onBedTarget ? bed.restY + (L.isSleeping ? bed.sleepYOffset : 0) : 0;
    const moveK = 1 - Math.exp(-PET_LAYOUT_CONFIG.bedroomProps.moveLerp * dt);
    let targetTilt = 0;

    if (held && p) {
      liftElapsedRef.current = Math.min(pk.liftEaseSec, liftElapsedRef.current + dt);
      const u = pk.liftEaseSec > 0 ? liftElapsedRef.current / pk.liftEaseSec : 1, hit = mapPointerToPlane(p.curX, p.curY);
      if (hit) {
        const off = grabOffsetRef.current ?? { dx: 0, dy: 0 };
        const tx = clamp(hit.x + off.dx, pk.minX, pk.maxX), ty = clamp(hit.y + off.dy + (1 - Math.pow(1 - u, 3)) * pk.liftHeight, pk.minY, pk.maxY);
        const k = 1 - Math.exp(-pk.followLerp * dt), prevX = posXRef.current;
        posXRef.current += (tx - posXRef.current) * k; posYRef.current += (ty - posYRef.current) * k; posZRef.current += (0 - posZRef.current) * k;
        targetTilt = clamp(-(dt > 0.0001 ? (posXRef.current - prevX) / dt : 0) * pk.tiltVelScale, -pk.maxTiltRad, pk.maxTiltRad);
      }
      maxDropHeightRef.current = Math.max(maxDropHeightRef.current, Math.max(0, posYRef.current - baseY));
    } else if (isDroppingRef.current) {
      maxDropHeightRef.current = Math.max(maxDropHeightRef.current, Math.max(0, posYRef.current - baseY));
      const dtgt = dropTargetRef.current;
      dropVelRef.current -= (dtgt ? rt.dropGravity : pk.dropGravity) * dt;
      posYRef.current += dropVelRef.current * dt;
      if (dtgt) { posXRef.current = dtgt.x; posZRef.current = dtgt.z; }
      else if (onBedTarget) { posXRef.current += (bed.position[0] - posXRef.current) * moveK; posZRef.current += (bed.position[2] - posZRef.current) * moveK; }
      if (posYRef.current <= baseY) {
        const fallHeight = Math.max(0, maxDropHeightRef.current);
        posYRef.current = baseY; isDroppingRef.current = false; dropTargetRef.current = null; dropVelRef.current = 0; maxDropHeightRef.current = 0;
        if (onBedTarget && L.bedBounceRef) triggerBedBounce(L.bedBounceRef.current, fallHeight);
        triggerLandingCushion(landRef.current, fallHeight); playSound('land', L.soundMuted);
      }
    } else {
      const rest = resolveLocPose(curLoc, inToiletRoom, L.isSleeping);
      const tx = curLoc === 'floor' ? (freeFloorXRef.current ?? rest.x) : rest.x;
      posXRef.current += (tx - posXRef.current) * moveK; posYRef.current += (rest.y - posYRef.current) * moveK; posZRef.current += (rest.z - posZRef.current) * moveK;
    }

    if (L.isWardrobe) { if (!p) { spinVelRef.current *= Math.exp(-sc.friction * dt); spinYawRef.current += spinVelRef.current * dt; } yawRef.current = spinYawRef.current; }
    else if (!held) { yawRef.current += (resolveLocPose(curLoc, inToiletRoom, L.isSleeping).yaw - yawRef.current) * (1 - Math.exp(-sc.returnDamping * dt)); }

    smoothTiltRef.current += (targetTilt - smoothTiltRef.current) * (1 - Math.exp(-(held ? 12 : 18) * dt));
    const dangleWeight = held || isDroppingRef.current ? clamp((Math.max(0, posYRef.current - baseY) - pk.dangleStartY) / pk.dangleSpanY, 0, 1) : 0;
    STEP_OUT.held = held; STEP_OUT.dropping = isDroppingRef.current; STEP_OUT.onBed = onBedTarget; STEP_OUT.dangleWeight = dangleWeight; STEP_OUT.x = posXRef.current; STEP_OUT.y = posYRef.current; STEP_OUT.z = posZRef.current; STEP_OUT.baseY = baseY; STEP_OUT.yaw = yawRef.current; STEP_OUT.tiltZ = smoothTiltRef.current * dangleWeight; STEP_OUT.landFlex = stepLandingCushion(landRef.current, dt);
    return STEP_OUT;
  };

  return { handlePointerDown, stepPhysics };
}
