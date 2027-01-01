import { useEffect, useLayoutEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import type { FoodItem } from '../../types/game';
import type { KitchenPlateSlotRef } from '../../utils/kitchenTray3D';

export interface PlateStepPulse {
  dir: 1 | -1;
  seq: number;
}

export interface PlateCatchPulse {
  foodId: string;
  dirSign: 1 | -1;
  seq: number;
}

interface KitchenCeramicPlateProps {
  slotKey: string;
  food: FoodItem;
  displayQty: number;
  isFoodHidden: boolean;
  isRefOwner: boolean;
  isInteractive: boolean;
  refillPopSeq: number;
  stepPulse: PlateStepPulse;
  catchPulse: PlateCatchPulse | null;
  loopPose?: { x: number; scale: number; opacity: number };
  traySlotsRef?: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  onTraySlotTopologyChange?: () => void;
  registerPlateRef: (foodId: string, el: HTMLButtonElement | null, matchEl?: HTMLButtonElement | null) => void;
  onStartDrag: (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => void;
}

/**
 * Pure 3D-backed Kitchen carousel hit slot (ZERO 2D plate/food SVGs):
 * drives spring animations, soft ground contact shadow, and crisp `xN` badge while
 * `KitchenPlates3D` mirrors the live DOM transforms onto the real 3D clay plates & foods.
 */
export function KitchenCeramicPlate({
  slotKey, food, displayQty, isFoodHidden, isRefOwner, isInteractive,
  refillPopSeq, stepPulse, catchPulse, loopPose, traySlotsRef, onTraySlotTopologyChange,
  registerPlateRef, onStartDrag
}: KitchenCeramicPlateProps) {
  const tcfg = FEEDING_CONFIG.tray;
  const plateControls = useAnimationControls();
  const foodControls = useAnimationControls();
  const shadowControls = useAnimationControls();
  const lastRefillSeqRef = useRef(refillPopSeq);
  const lastStepSeqRef = useRef(stepPulse.seq);
  const lastCatchSeqRef = useRef(catchPulse?.seq ?? 0);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const plateBounceRef = useRef<HTMLDivElement | null>(null);
  const foodAnimDivRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!traySlotsRef) return undefined;
    traySlotsRef.current.set(slotKey, {
      key: slotKey,
      foodId: food.id,
      glbPath: food.glbPath ?? null,
      glbScale: food.glbScale ?? 1,
      plateAnchorEl: btnRef.current,
      plateBounceEl: plateBounceRef.current,
      foodAnimEl: foodAnimDivRef.current,
      badgeEl: badgeRef.current,
      isFoodHidden,
      isVisibleSlot: isInteractive
    });
    onTraySlotTopologyChange?.();
    return () => {
      traySlotsRef.current.delete(slotKey);
      onTraySlotTopologyChange?.();
    };
  }, [food.glbPath, food.glbScale, food.id, onTraySlotTopologyChange, slotKey, traySlotsRef]);

  useEffect(() => {
    const slot = traySlotsRef?.current.get(slotKey);
    if (!slot) return;
    slot.isFoodHidden = isFoodHidden;
    slot.isVisibleSlot = isInteractive;
    slot.plateAnchorEl = btnRef.current;
    slot.plateBounceEl = plateBounceRef.current;
    slot.foodAnimEl = foodAnimDivRef.current;
    slot.badgeEl = badgeRef.current;
  });

  useEffect(() => {
    const el = btnRef.current;
    if (!isRefOwner || !el) return undefined;
    registerPlateRef(food.id, el);
    return () => { registerPlateRef(food.id, null, el); };
  }, [food.id, isRefOwner, registerPlateRef]);

  useLayoutEffect(() => {
    if (isFoodHidden) {
      foodControls.stop();
      foodControls.set({ opacity: 0, scale: 0, x: 0, y: 0, rotate: 0 });
    } else if (refillPopSeq === lastRefillSeqRef.current) {
      foodControls.set({ opacity: 1, scale: 1 });
    }
  }, [foodControls, isFoodHidden, refillPopSeq]);

  useEffect(() => {
    if (refillPopSeq <= lastRefillSeqRef.current || isFoodHidden) return;
    lastRefillSeqRef.current = refillPopSeq;
    foodControls.set({ opacity: 1, scale: 0, x: 0, y: 5, rotate: -6 });
    void foodControls.start({
      opacity: 1, scale: 1, x: 0, y: 0, rotate: 0,
      transition: { type: 'spring', stiffness: 430, damping: 17, mass: 0.72 }
    });
    void plateControls.start({ y: [0, 3, -1, 0], transition: { duration: 0.28, ease: 'easeOut' } });
  }, [foodControls, isFoodHidden, plateControls, refillPopSeq]);

  useEffect(() => {
    if (stepPulse.seq <= lastStepSeqRef.current) return;
    lastStepSeqRef.current = stepPulse.seq;
    const d = stepPulse.dir;
    void plateControls.start({
      rotate: [0, -d * 4.2, d * 2.0, -d * 0.6, 0],
      x: [0, -d * 5.2, d * 2.0, 0],
      transition: { duration: 0.36, ease: 'easeOut' }
    });
    if (!isFoodHidden) {
      void foodControls.start({
        rotate: [0, -d * 7.0, d * 3.4, -d * 0.9, 0],
        x: [0, -d * 5.8, d * 2.2, 0],
        transition: { duration: 0.42, ease: 'easeOut' }
      });
    }
  }, [foodControls, isFoodHidden, plateControls, stepPulse.dir, stepPulse.seq]);

  useEffect(() => {
    if (!catchPulse || catchPulse.foodId !== food.id || catchPulse.seq <= lastCatchSeqRef.current) return;
    lastCatchSeqRef.current = catchPulse.seq;
    const s = catchPulse.dirSign;
    foodControls.set({ opacity: 1, scale: 1 });
    void plateControls.start({
      y: [0, 6, -2.5, 0.9, 0],
      scaleX: [1, 1.08, 0.96, 1.015, 1],
      scaleY: [1, 0.9, 1.05, 0.99, 1],
      rotate: [0, -3.8 * s, 2.2 * s, -0.7 * s, 0],
      transition: { duration: 0.38, ease: 'easeOut' }
    });
    void foodControls.start({
      y: [0, 5, -4.6, 1.3, 0],
      scaleX: [1, 1.14, 0.94, 1.03, 1],
      scaleY: [1, 0.85, 1.09, 0.97, 1],
      rotate: [0, -6 * s, 3.3 * s, -1.1 * s, 0],
      transition: { duration: 0.42, ease: 'easeOut' }
    });
    void shadowControls.start({
      scaleX: [1, 1.09, 0.96, 1],
      opacity: [0.95, 1, 0.86, 0.95],
      transition: { duration: 0.38, ease: 'easeOut' }
    });
  }, [catchPulse, food.id, foodControls, plateControls, shadowControls]);

  const innerContent = (
    <button
      ref={btnRef}
      data-plate-btn={isInteractive ? 'true' : undefined}
      type="button"
      tabIndex={isInteractive ? 0 : -1}
      onPointerDown={isInteractive ? (e) => onStartDrag(food, e) : undefined}
      aria-label={`${food.name} (${displayQty} left)`}
      className={`relative flex h-full w-full touch-none select-none flex-col items-center justify-end bg-transparent p-0 focus:outline-none ${
        isInteractive ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
      }`}
    >
      <motion.div
        ref={plateBounceRef}
        animate={plateControls}
        className="relative flex h-full w-full flex-col items-center justify-end"
        style={{ transformOrigin: '50% 84%' }}
      >
        <motion.span
          aria-hidden="true"
          animate={shadowControls}
          className="pointer-events-none absolute bottom-[0px] left-1/2 h-[12px] w-[78px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(56,26,8,0.42) 0%, rgba(56,26,8,0) 76%)' }}
        />
        {/* Invisible animation carrier mirrored directly onto the 3D food model */}
        <span
          data-plate-icon-slot="true"
          className="pointer-events-none relative z-10 mb-[14px] flex items-center justify-center"
          style={{ width: `${tcfg.foodIconSizePx}px`, height: `${tcfg.foodIconSizePx}px` }}
        >
          <motion.div
            ref={foodAnimDivRef}
            animate={foodControls}
            className="pointer-events-none h-full w-full"
            style={{ transformOrigin: '50% 82%' }}
          />
        </span>
        <motion.span
          ref={badgeRef}
          initial={false}
          animate={{ scale: displayQty > 0 ? 1 : 0, opacity: displayQty > 0 ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          className="pointer-events-none absolute right-[0px] top-[6px] z-20 rounded-full border border-[#FFF7E8]/90 px-[7px] py-[2.5px] text-[11px] font-extrabold leading-none tabular-nums text-white shadow-[0_2px_5px_rgba(48,22,4,0.44)] will-change-transform"
          style={{ backgroundColor: '#5B3D2C' }}
        >
          x{Math.max(1, displayQty)}
        </motion.span>
      </motion.div>
    </button>
  );

  if (loopPose) {
    return (
      <motion.div
        initial={{ x: loopPose.x, scale: tcfg.edgeScale, opacity: tcfg.edgeOpacity }}
        animate={{ x: loopPose.x, scale: loopPose.scale, opacity: loopPose.opacity }}
        transition={{ type: 'spring', stiffness: 300, damping: 27, mass: 0.86 }}
        className="pointer-events-none absolute bottom-0 left-1/2 will-change-transform"
        style={{
          width: `${tcfg.plateWidthPx}px`,
          height: `${tcfg.plateHeightPx}px`,
          marginLeft: `${-tcfg.plateWidthPx / 2}px`,
          transformOrigin: '50% 72%'
        }}
      >
        {innerContent}
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.55 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.32, y: 14, transition: { duration: 0.24, ease: 'easeIn' } }}
      transition={{ layout: { type: 'spring', stiffness: 325, damping: 27, mass: 0.86 }, duration: 0.28 }}
      className="relative shrink-0"
      style={{ width: `${tcfg.plateWidthPx}px`, height: `${tcfg.plateHeightPx}px` }}
    >
      {innerContent}
    </motion.div>
  );
}
