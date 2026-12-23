import { useCallback, useEffect, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../config/petLayoutConfig';
import type { FreyaNodeName, TouchPart } from '../types/game';
import { playSound } from '../utils/sound';

interface PressState {
  pointerId: number;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  part: TouchPart;
  pawName: FreyaNodeName | null;
  pickedUp: boolean;
}

const HEAD_NAMES = new Set(['Head', 'HeadMesh', 'Snout', 'Tongue', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R']);
const PAW_NAMES = new Set(['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']);
const Z_PLANE = new Plane(new Vector3(0, 0, 1), 0);
const RAY = new Raycaster();
const NDC = new Vector2();
const HIT = new Vector3();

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
  isDraggingPetRef: React.MutableRefObject<boolean>;
  soundMuted: boolean;
  onTap: (part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => void;
}

/**
 * Handles tap-vs-pickup detection (8px threshold), z=0 plane dragging clamped to pickup bounds,
 * gravity drop with squishy bounce state, and locks background camera orbit while interacting.
 */
export function useFreyaDrag({ isDraggingPetRef, soundMuted, onTap }: UseFreyaDragParams) {
  const { camera, gl } = useThree();
  const pressRef = useRef<PressState | null>(null);
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  const posXRef = useRef(PET_LAYOUT_CONFIG.root.position[0]);
  const posYRef = useRef(PET_LAYOUT_CONFIG.root.position[1]);
  const grabOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const dropVelRef = useRef(0);
  const isDroppingRef = useRef(false);
  const bounceRef = useRef({ active: false, t: 0 });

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
      p.curX = e.clientX;
      p.curY = e.clientY;
      if (!p.pickedUp && Math.hypot(p.curX - p.startX, p.curY - p.startY) > PET_LAYOUT_CONFIG.pickup.dragThresholdPx) {
        p.pickedUp = true;
        isDroppingRef.current = false;
        dropVelRef.current = 0;
        const hit = mapPointerToPlane(p.curX, p.curY);
        grabOffsetRef.current = hit
          ? { dx: hit.x - posXRef.current, dy: clamp(hit.y - posYRef.current, 0.25, 0.95) }
          : { dx: 0, dy: PET_LAYOUT_CONFIG.pickup.grabOffsetY };
        playSound('pickup', soundMutedRef.current);
      }
    };
    const onUp = (e: PointerEvent) => {
      const p = pressRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      pressRef.current = null;
      isDraggingPetRef.current = false;
      grabOffsetRef.current = null;
      if (p.pickedUp) {
        isDroppingRef.current = true;
        dropVelRef.current = 0;
      } else {
        onTap(p.part, p.pawName, p.curX, p.curY);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDraggingPetRef, mapPointerToPlane, onTap]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isDraggingPetRef.current = true;
    const { part, pawName } = resolveHitPart(e.object);
    pressRef.current = {
      pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
      curX: e.clientX, curY: e.clientY, part, pawName, pickedUp: false
    };
  }, [isDraggingPetRef]);

  /** Step pickup drag follow, gravity drop, and squishy landing bounce; returns { held, dropping, x, y, tiltZ, squash }. */
  const stepPhysics = (dt: number) => {
    const pk = PET_LAYOUT_CONFIG.pickup;
    const p = pressRef.current;
    const held = Boolean(p?.pickedUp);
    let tiltZ = 0;

    if (held && p) {
      const hit = mapPointerToPlane(p.curX, p.curY);
      if (hit) {
        const off = grabOffsetRef.current ?? { dx: 0, dy: pk.grabOffsetY };
        const tx = clamp(hit.x - off.dx, pk.minX, pk.maxX);
        const ty = clamp(hit.y - off.dy, pk.minY, pk.maxY);
        const k = 1 - Math.exp(-pk.followLerp * dt);
        tiltZ = clamp(-(tx - posXRef.current) * 0.48, -pk.maxTiltRad, pk.maxTiltRad);
        posXRef.current += (tx - posXRef.current) * k;
        posYRef.current += (ty - posYRef.current) * k;
      }
    } else if (isDroppingRef.current) {
      dropVelRef.current -= pk.dropGravity * dt;
      posYRef.current += dropVelRef.current * dt;
      if (posYRef.current <= 0) {
        posYRef.current = 0;
        isDroppingRef.current = false;
        dropVelRef.current = 0;
        bounceRef.current = { active: true, t: 0 };
        playSound('land', soundMutedRef.current);
      }
    }

    let squash = 0;
    if (bounceRef.current.active) {
      bounceRef.current.t += dt;
      const u = bounceRef.current.t / 0.36;
      if (u >= 1) bounceRef.current.active = false;
      else squash = Math.sin(u * Math.PI * 2.5) * Math.exp(-u * 6.5) * 0.16;
    }

    return { held, dropping: isDroppingRef.current, x: posXRef.current, y: posYRef.current, tiltZ, squash };
  };

  return { handlePointerDown, stepPhysics };
}

