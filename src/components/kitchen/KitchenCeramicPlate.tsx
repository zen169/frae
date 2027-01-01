import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import type { FoodItem } from '../../types/game';
import type { KitchenPlateSlotRef } from '../../utils/kitchenTray3D';
import { GameIcon } from '../shared/GameIcon';

export interface PlateStepPulse {
  dir: 1 | -1;
  seq: number;
}

export interface PlateCatchPulse {
  foodId: string;
  dirSign: 1 | -1;
  seq: number;
}

interface CeramicPlateGraphicProps {
  food: FoodItem;
  displayQty: number;
  foodControls?: ReturnType<typeof useAnimationControls>;
  shadowControls?: ReturnType<typeof useAnimationControls>;
  foodAnimDivRef?: React.RefObject<HTMLDivElement>;
  hide2DPlate?: boolean;
  hide2DFood?: boolean;
  showBadge?: boolean;
}

/** Shared bold 3D-shaded ceramic plate + ground shadow + resting food graphic. */
export function CeramicPlateGraphic({
  food, displayQty, foodControls, shadowControls, foodAnimDivRef,
  hide2DPlate = false, hide2DFood = false, showBadge = true
}: CeramicPlateGraphicProps) {
  const tcfg = FEEDING_CONFIG.tray;
  const uid = useId().replace(/:/g, '');
  const plateGradId = `kplate-${uid}`;
  const wellGradId = `kwell-${uid}`;

  return (
    <>
      <motion.span
        aria-hidden="true"
        animate={shadowControls}
        className="pointer-events-none absolute bottom-[0px] left-1/2 h-[12px] w-[82px] -translate-x-1/2 rounded-[50%]"
        style={{ background: 'radial-gradient(ellipse at center, rgba(56,26,8,0.48) 0%, rgba(56,26,8,0) 76%)' }}
      />

      <svg
        viewBox="0 0 96 36"
        className={`pointer-events-none absolute bottom-[3px] left-1/2 z-0 h-[35px] w-[92px] -translate-x-1/2 drop-shadow-[0_3px_3px_rgba(62,30,6,0.3)] ${
          hide2DPlate ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={plateGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#D3B99C" />
            <stop offset="28%" stopColor="#FFFDF8" />
            <stop offset="72%" stopColor="#F5E7D4" />
            <stop offset="100%" stopColor="#BFA07E" />
          </linearGradient>
          <radialGradient id={wellGradId} cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#FAF1E3" />
            <stop offset="100%" stopColor="#DFC7AA" />
          </radialGradient>
        </defs>
        <path d="M21 27 Q48 35 75 27 L71 32 Q48 36 25 32 Z" fill="#9A7656" opacity="0.9" />
        <ellipse cx="48" cy="19" rx="46" ry="13.8" fill={`url(#${plateGradId})`} stroke="#8C6746" strokeWidth="1.6" />
        <ellipse cx="48" cy="17" rx="39.5" ry="10.8" fill="none" stroke="#D98365" strokeWidth="1.5" opacity="0.88" />
        <ellipse cx="48" cy="17" rx="32.5" ry="8.6" fill={`url(#${wellGradId})`} stroke="#CBB195" strokeWidth="1" />
        <path d="M14 13.5 Q48 5.5 82 13.5" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" opacity="0.86" />
      </svg>

      {/* Unscaled anchor slot guarantees accurate getBoundingClientRect() even while food is hidden */}
      <span
        data-plate-icon-slot="true"
        className="pointer-events-none relative z-10 mb-[14px] flex items-center justify-center"
        style={{ width: `${tcfg.foodIconSizePx}px`, height: `${tcfg.foodIconSizePx}px` }}
      >
        <motion.div
          ref={foodAnimDivRef}
          animate={foodControls}
          className="pointer-events-none flex h-full w-full items-center justify-center"
          style={{ transformOrigin: '50% 82%' }}
        >
          <GameIcon
            src={food.iconPath}
            size={tcfg.foodIconSizePx}
            className={`pointer-events-none drop-shadow-[0_6px_6px_rgba(58,28,8,0.32)] ${
              hide2DFood ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </motion.div>
      </span>

      {showBadge && (
        <motion.span
          initial={false}
          animate={{ scale: displayQty > 0 ? 1 : 0, opacity: displayQty > 0 ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          className="pointer-events-none absolute right-[0px] top-[6px] z-20 rounded-full border border-[#FFF7E8]/90 px-[7px] py-[2.5px] text-[11px] font-extrabold leading-none tabular-nums text-white shadow-[0_2px_5px_rgba(48,22,4,0.44)]"
          style={{ backgroundColor: '#5B3D2C' }}
        >
          x{Math.max(1, displayQty)}
        </motion.span>
      )}
    </>
  );
}

interface KitchenCeramicPlateProps {
  slotKey: string;
  food: FoodItem;
  displayQty: number;
  isFoodHidden: boolean;
  isRefOwner: boolean;
  isInteractive: boolean;
  hide2DPlate?: boolean;
  hide2DFood?: boolean;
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
 * Interactive cozy 3D-shaded ceramic plate slot for both static centered mode (`1-3` foods)
 * and infinite circular looping mode (`>3` foods, with off-screen edge shrink/grow).
 */
export function KitchenCeramicPlate({
  slotKey, food, displayQty, isFoodHidden, isRefOwner, isInteractive,
  hide2DPlate = false, hide2DFood = false,
  refillPopSeq, stepPulse, catchPulse, loopPose, traySlotsRef, onTraySlotTopologyChange, registerPlateRef, onStartDrag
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
        <CeramicPlateGraphic
          food={food}
          displayQty={displayQty}
          foodControls={foodControls}
          shadowControls={shadowControls}
          foodAnimDivRef={foodAnimDivRef}
          hide2DPlate={hide2DPlate}
          hide2DFood={hide2DFood}
        />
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
