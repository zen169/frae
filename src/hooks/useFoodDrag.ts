import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useMotionValue, type AnimationPlaybackControls } from 'framer-motion';
import type { MouthScreenPos } from '../components/pet/FreyaModel';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import type { FoodItem } from '../types/game';
import type { FoodDragVisualRef } from '../utils/kitchenTray3D';

export type FoodDragPhase = 'dragging' | 'returning' | 'feeding' | 'catching';

export interface FoodOriginRect {
  centerX: number;
  centerY: number;
  sizePx: number;
}

export interface ActiveFoodDrag {
  id: number;
  food: FoodItem;
  phase: FoodDragPhase;
  origin: FoodOriginRect;
  pointerId: number;
}

interface UseFoodDragParams {
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  isFoodAboveRef?: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  dragVisualRef?: React.MutableRefObject<FoodDragVisualRef>;
  getPlateIconRect: (foodId: string) => FoodOriginRect | null;
  getFoodQty: (foodId: string) => number;
  onFeed: (foodId: string, clientX: number, clientY: number, mode?: 'mouth' | 'catch') => void;
  onStartFeedFlight: (foodId: string, remainingQty: number) => void;
  onReturnCatch: (foodId: string, dirSign: 1 | -1) => void;
  onCancelRefill: (foodId: string) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const easeOutCubic = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);

/**
 * Zero-cut pointer drag-to-feed hook with stable ref-backed `window` listeners
 * (immune to parent re-renders), MotionValue-driven GPU positioning/scaling, velocity tilt,
 * live mouth-only drop detection, curved gravity return arcs, and shrink-to-mouth flights.
 */
export function useFoodDrag({
  frameRef, isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef, dragVisualRef,
  getPlateIconRect, getFoodQty, onFeed, onStartFeedFlight, onReturnCatch, onCancelRefill
}: UseFoodDragParams) {
  const [activeDrag, setActiveDrag] = useState<ActiveFoodDrag | null>(null);
  const xMV = useMotionValue(0);
  const yMV = useMotionValue(0);
  const scaleMV = useMotionValue(1);
  const rotateMV = useMotionValue(0);
  const opacityMV = useMotionValue(1);

  // Store changing callbacks/refs in a single ref so `window` listeners never tear down mid-drag.
  const cbRef = useRef({
    frameRef, isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef, dragVisualRef,
    getPlateIconRect, getFoodQty, onFeed, onStartFeedFlight, onReturnCatch, onCancelRefill
  });
  cbRef.current = {
    frameRef, isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef, dragVisualRef,
    getPlateIconRect, getFoodQty, onFeed, onStartFeedFlight, onReturnCatch, onCancelRefill
  };

  const dragRef = useRef<ActiveFoodDrag | null>(null);
  const nextIdRef = useRef(1);
  const hoverZoneRef = useRef<'mouth' | 'above' | null>(null);
  const rafRef = useRef<number | null>(null);
  const scaleAnimRef = useRef<AnimationPlaybackControls | null>(null);

  const posRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const lastTargetXRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const smoothVxRef = useRef(0);

  const stopAnimLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    scaleAnimRef.current?.stop();
    scaleAnimRef.current = null;
  }, []);

  const getMouthTargetPx = useCallback(() => {
    const frame = cbRef.current.frameRef.current;
    if (!frame) return { x: posRef.current.x, y: posRef.current.y, rx: 60, ry: 45 };
    const rect = frame.getBoundingClientRect();
    const mp = cbRef.current.mouthScreenPosRef?.current;
    const useMouth = Boolean(mp && mp.valid);
    return {
      x: rect.left + rect.width * (useMouth ? mp!.x : FEEDING_CONFIG.dropZone.centerXRatio),
      y: rect.top + rect.height * (useMouth ? mp!.y : FEEDING_CONFIG.dropZone.centerYRatio),
      rx: rect.width * (useMouth ? FEEDING_CONFIG.mouthDropZone.radiusXRatio : FEEDING_CONFIG.dropZone.radiusXRatio),
      ry: rect.height * (useMouth ? FEEDING_CONFIG.mouthDropZone.radiusYRatio : FEEDING_CONFIG.dropZone.radiusYRatio)
    };
  }, []);

  const updateHoverAndPointer = useCallback((clientX: number, clientY: number): 'mouth' | 'above' | null => {
    const { frameRef: fRef, foodPointerRef: fpRef, isFoodHoveringRef: hovRef, isFoodAboveRef: aboveRef } = cbRef.current;
    const frame = fRef.current;
    if (!frame) return null;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    fpRef.current = { x: clamp(nx, -1, 1), y: clamp(ny, -1, 1) };

    const m = getMouthTargetPx();
    const dx = (clientX - m.x) / Math.max(1, m.rx);
    const dy = (clientY - m.y) / Math.max(1, m.ry);
    let zone: 'mouth' | 'above' | null = null;
    if (dx * dx + dy * dy <= 1) {
      zone = 'mouth';
    } else {
      const az = FEEDING_CONFIG.aboveDropZone;
      const aboveDistY = m.y - clientY;
      if (
        Math.abs(clientX - m.x) <= rect.width * az.halfWidthRatio &&
        aboveDistY >= rect.height * az.minAboveMouthRatio &&
        aboveDistY <= rect.height * az.maxAboveMouthRatio
      ) {
        zone = 'above';
      }
    }

    if (zone !== hoverZoneRef.current) {
      hoverZoneRef.current = zone;
      hovRef.current = zone === 'mouth';
      if (aboveRef) aboveRef.current = zone === 'above';
      if (dragRef.current?.phase === 'dragging') {
        scaleAnimRef.current?.stop();
        scaleAnimRef.current = animate(
          scaleMV,
          zone ? FEEDING_CONFIG.tray.hoverScale : FEEDING_CONFIG.tray.grabScale,
          { type: 'spring', stiffness: 360, damping: 24, mass: 0.72 }
        );
      }
    }
    return zone;
  }, [getMouthTargetPx, scaleMV]);

  const startDragLoop = useCallback((flightId: number) => {
    const tcfg = FEEDING_CONFIG.tray;
    lastFrameTimeRef.current = performance.now();
    const tick = (now: number) => {
      if (!dragRef.current || dragRef.current.id !== flightId || dragRef.current.phase !== 'dragging') return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      const alpha = 1 - Math.exp(-dt * tcfg.grabPullSpeed);
      posRef.current.x += (targetRef.current.x - posRef.current.x) * alpha;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * alpha;
      xMV.set(posRef.current.x);
      yMV.set(posRef.current.y);

      const instVx = (targetRef.current.x - lastTargetXRef.current) / dt;
      lastTargetXRef.current = targetRef.current.x;
      smoothVxRef.current += (instVx - smoothVxRef.current) * (1 - Math.exp(-dt * 12));
      const rotDeg = clamp(smoothVxRef.current * tcfg.velocityTiltFactor, -tcfg.maxTiltDeg, tcfg.maxTiltDeg);
      rotateMV.set(rotDeg);
      const vis = cbRef.current.dragVisualRef?.current;
      if (vis) {
        vis.active = true;
        vis.phase = 'dragging';
        vis.foodId = dragRef.current.food.id;
        vis.clientX = posRef.current.x;
        vis.clientY = posRef.current.y;
        vis.scale = scaleMV.get();
        vis.rotateDeg = rotDeg;
        vis.opacity = 1;
        vis.flightT = 0;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [rotateMV, xMV, yMV]);

  const launchReturnArc = useCallback((d: ActiveFoodDrag) => {
    const tcfg = FEEDING_CONFIG.tray;
    stopAnimLoop();
    hoverZoneRef.current = null;
    cbRef.current.isFoodHoveringRef.current = false;
    if (cbRef.current.isFoodAboveRef) cbRef.current.isFoodAboveRef.current = false;

    const returningDrag: ActiveFoodDrag = { ...d, phase: 'returning' };
    dragRef.current = returningDrag;
    setActiveDrag(returningDrag);

    const startX = posRef.current.x;
    const startY = posRef.current.y;
    const startScale = scaleMV.get();
    const startRotate = rotateMV.get();
    const initialDest = cbRef.current.getPlateIconRect(d.food.id) ?? d.origin;
    const dist = Math.hypot(initialDest.centerX - startX, initialDest.centerY - startY);
    const durMs = clamp(tcfg.returnMinDurationMs + dist * tcfg.returnMsPerPx, tcfg.returnMinDurationMs, tcfg.returnMaxDurationMs);
    const arcLift = clamp(dist * 0.24, tcfg.returnArcLiftMinPx, tcfg.returnArcLiftMaxPx);
    const bowSide: 1 | -1 = startX >= initialDest.centerX ? 1 : -1;
    const bowX = clamp(Math.abs(startX - initialDest.centerX) * 0.14, 10, 32) * bowSide;
    const startedAt = performance.now();

    const tick = (now: number) => {
      if (!dragRef.current || dragRef.current.id !== returningDrag.id) return;
      const t = Math.min(1, (now - startedAt) / durMs);
      const liveDest = cbRef.current.getPlateIconRect(d.food.id) ?? initialDest;
      const u = t * (0.86 + 0.14 * t);
      const inv = 1 - u;
      const ctrlX = (startX + liveDest.centerX) * 0.5 + bowX;
      const ctrlY = Math.min(startY, liveDest.centerY) - arcLift;
      const x = inv * inv * startX + 2 * inv * u * ctrlX + u * u * liveDest.centerX;
      const y = inv * inv * startY + 2 * inv * u * ctrlY + u * u * liveDest.centerY;

      posRef.current = { x, y };
      xMV.set(x);
      yMV.set(y);
      const sc = startScale + (1 - startScale) * easeOutCubic(t);
      const rd = startRotate * (1 - t) + Math.sin(Math.PI * t) * 7 * bowSide;
      scaleMV.set(sc);
      rotateMV.set(rd);
      opacityMV.set(1);
      const vis = cbRef.current.dragVisualRef?.current;
      if (vis) {
        vis.active = true;
        vis.phase = 'returning';
        vis.foodId = d.food.id;
        vis.clientX = x;
        vis.clientY = y;
        vis.scale = sc;
        vis.rotateDeg = rd;
        vis.opacity = 1;
        vis.flightT = t;
      }

      if (t >= 1) {
        if (vis) { vis.active = false; vis.phase = 'idle'; vis.foodId = null; }
        rafRef.current = null;
        dragRef.current = null;
        setActiveDrag(null);
        cbRef.current.onReturnCatch(d.food.id, bowSide);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [opacityMV, rotateMV, scaleMV, stopAnimLoop, xMV, yMV]);

  const launchFeedShrink = useCallback((d: ActiveFoodDrag) => {
    const tcfg = FEEDING_CONFIG.tray;
    stopAnimLoop();
    hoverZoneRef.current = null;
    cbRef.current.isFoodHoveringRef.current = false;
    if (cbRef.current.isFoodAboveRef) cbRef.current.isFoodAboveRef.current = false;

    const feedingDrag: ActiveFoodDrag = { ...d, phase: 'feeding' };
    dragRef.current = feedingDrag;
    setActiveDrag(feedingDrag);

    const startX = posRef.current.x;
    const startY = posRef.current.y;
    const startScale = scaleMV.get();
    const startRotate = rotateMV.get();
    const initMouth = getMouthTargetPx();
    const spinDir = startX >= initMouth.x ? -1 : 1;
    const remainingQty = Math.max(0, cbRef.current.getFoodQty(d.food.id) - 1);

    cbRef.current.onStartFeedFlight(d.food.id, remainingQty);
    cbRef.current.onFeed(d.food.id, initMouth.x, initMouth.y, 'mouth');

    const durMs = tcfg.feedShrinkSec * 1000;
    const startedAt = performance.now();
    const tick = (now: number) => {
      if (!dragRef.current || dragRef.current.id !== feedingDrag.id) return;
      const t = Math.min(1, (now - startedAt) / durMs);
      const e = t * t * (0.72 + 0.28 * t);
      const liveMouth = getMouthTargetPx();
      const x = startX + (liveMouth.x - startX) * e;
      const y = startY + (liveMouth.y - startY) * e;

      posRef.current = { x, y };
      xMV.set(x);
      yMV.set(y);
      const sc = Math.max(0, startScale * (1 - e));
      const rd = startRotate + e * 18 * spinDir;
      const op = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
      scaleMV.set(sc);
      rotateMV.set(rd);
      opacityMV.set(op);
      const vis = cbRef.current.dragVisualRef?.current;
      if (vis) {
        vis.active = true;
        vis.phase = 'feeding';
        vis.foodId = d.food.id;
        vis.clientX = x;
        vis.clientY = y;
        vis.scale = sc;
        vis.rotateDeg = rd;
        vis.opacity = op;
        vis.flightT = t;
      }

      if (t >= 1) {
        if (vis) { vis.active = false; vis.phase = 'idle'; vis.foodId = null; }
        rafRef.current = null;
        dragRef.current = null;
        setActiveDrag(null);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [getMouthTargetPx, opacityMV, rotateMV, scaleMV, stopAnimLoop, xMV, yMV]);

  const launchCatchDrop = useCallback((d: ActiveFoodDrag) => {
    const jc = FEEDING_CONFIG.jumpCatch;
    stopAnimLoop();
    hoverZoneRef.current = null;
    cbRef.current.isFoodHoveringRef.current = false;
    if (cbRef.current.isFoodAboveRef) cbRef.current.isFoodAboveRef.current = false;

    const catchDrag: ActiveFoodDrag = { ...d, phase: 'catching' };
    dragRef.current = catchDrag;
    setActiveDrag(catchDrag);

    const startX = posRef.current.x;
    const startY = posRef.current.y;
    const startRotate = rotateMV.get();
    const frameRect = cbRef.current.frameRef.current?.getBoundingClientRect();
    const interceptLiftPx = (frameRect?.height ?? 720) * jc.catchInterceptAboveMouthRatio;
    const remainingQty = Math.max(0, cbRef.current.getFoodQty(d.food.id) - 1);

    cbRef.current.onStartFeedFlight(d.food.id, remainingQty);
    cbRef.current.onFeed(d.food.id, startX, startY, 'catch');

    const durMs = jc.foodFallSec * 1000;
    const startedAt = performance.now();
    const tick = (now: number) => {
      if (!dragRef.current || dragRef.current.id !== catchDrag.id) return;
      const t = Math.min(1, (now - startedAt) / durMs);
      const gravE = t * t;
      const liveMouth = getMouthTargetPx();
      const targetY = liveMouth.y - interceptLiftPx;
      const x = startX + (liveMouth.x - startX) * t;
      const y = startY + (targetY - startY) * gravE;
      // Stay crisp & bite-sized as it drops, then snap-shrink cleanly right into Freya's jaws at apex!
      const sc = t < 0.72 ? 1.0 : Math.max(0, 1 - (t - 0.72) / 0.28);
      const rd = startRotate + t * 22;

      posRef.current = { x, y };
      xMV.set(x);
      yMV.set(y);
      scaleMV.set(sc);
      rotateMV.set(rd);
      opacityMV.set(sc);

      const vis = cbRef.current.dragVisualRef?.current;
      if (vis) {
        vis.active = true;
        vis.phase = 'catching';
        vis.foodId = d.food.id;
        vis.clientX = x;
        vis.clientY = y;
        vis.scale = sc;
        vis.rotateDeg = rd;
        vis.opacity = sc;
        vis.flightT = t;
      }

      if (t >= 1) {
        if (vis) { vis.active = false; vis.phase = 'idle'; vis.foodId = null; }
        rafRef.current = null;
        dragRef.current = null;
        setActiveDrag(null);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [getMouthTargetPx, opacityMV, rotateMV, scaleMV, stopAnimLoop, xMV, yMV]);

  // Mount-once window listeners (zero teardown on App/tray re-renders, zero pointer-capture conflicts).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.phase !== 'dragging' || e.pointerId !== d.pointerId) return;
      targetRef.current = { x: e.clientX, y: e.clientY };
      updateHoverAndPointer(e.clientX, e.clientY);
    };
    const onEnd = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.phase !== 'dragging' || e.pointerId !== d.pointerId) return;
      targetRef.current = { x: e.clientX, y: e.clientY };
      const zone = e.type === 'pointerup' ? updateHoverAndPointer(e.clientX, e.clientY) : null;
      if (zone === 'mouth') launchFeedShrink(d);
      else if (zone === 'above') launchCatchDrop(d);
      else launchReturnArc(d);
    };
    const onBlur = () => {
      const d = dragRef.current;
      if (d && d.phase === 'dragging') launchReturnArc(d);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('blur', onBlur);
      stopAnimLoop();
      cbRef.current.isFoodHoveringRef.current = false;
      if (cbRef.current.isFoodAboveRef) cbRef.current.isFoodAboveRef.current = false;
      const vis = cbRef.current.dragVisualRef?.current;
      if (vis) { vis.active = false; vis.phase = 'idle'; vis.foodId = null; }
    };
  }, [launchCatchDrop, launchFeedShrink, launchReturnArc, stopAnimLoop, updateHoverAndPointer]);

  const startDrag = useCallback((food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    stopAnimLoop();
    cbRef.current.onCancelRefill(food.id);

    const iconEl = e.currentTarget.querySelector<HTMLElement>('[data-plate-icon-slot="true"]');
    const rect = (iconEl ?? e.currentTarget).getBoundingClientRect();
    const origin: FoodOriginRect = {
      centerX: rect.left + rect.width * 0.5,
      centerY: rect.top + rect.height * 0.5,
      sizePx: Math.max(24, Math.round(rect.width || FEEDING_CONFIG.tray.foodIconSizePx))
    };

    const id = nextIdRef.current++;
    const d: ActiveFoodDrag = { id, food, phase: 'dragging', origin, pointerId: e.pointerId };
    dragRef.current = d;
    hoverZoneRef.current = null;
    cbRef.current.isFoodHoveringRef.current = false;
    if (cbRef.current.isFoodAboveRef) cbRef.current.isFoodAboveRef.current = false;
    posRef.current = { x: origin.centerX, y: origin.centerY };
    targetRef.current = { x: e.clientX, y: e.clientY };
    lastTargetXRef.current = e.clientX;
    smoothVxRef.current = 0;

    xMV.set(origin.centerX);
    yMV.set(origin.centerY);
    scaleMV.set(1);
    rotateMV.set(0);
    opacityMV.set(1);
    const vis = cbRef.current.dragVisualRef?.current;
    if (vis) {
      vis.active = true;
      vis.phase = 'dragging';
      vis.foodId = food.id;
      vis.clientX = origin.centerX;
      vis.clientY = origin.centerY;
      vis.scale = 1;
      vis.rotateDeg = 0;
      vis.opacity = 1;
      vis.flightT = 0;
      vis.startDepthT = 0;
    }
    setActiveDrag(d);
    updateHoverAndPointer(e.clientX, e.clientY);

    scaleAnimRef.current = animate(
      scaleMV,
      hoverZoneRef.current ? FEEDING_CONFIG.tray.hoverScale : FEEDING_CONFIG.tray.grabScale,
      { type: 'spring', stiffness: 360, damping: 23, mass: 0.72 }
    );
    startDragLoop(id);
  }, [opacityMV, rotateMV, scaleMV, startDragLoop, stopAnimLoop, updateHoverAndPointer, xMV, yMV]);

  return { activeDrag, xMV, yMV, scaleMV, rotateMV, opacityMV, startDrag };
}
