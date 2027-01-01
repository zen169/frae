import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import type { FoodItem } from '../../types/game';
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

interface KitchenCeramicPlateProps {
  food: FoodItem;
  displayQty: number;
  isFoodHidden: boolean;
  refillPopSeq: number;
  stepPulse: PlateStepPulse;
  catchPulse: PlateCatchPulse | null;
  registerPlateRef: (foodId: string, el: HTMLButtonElement | null) => void;
  onStartDrag: (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => void;
}

/**
 * Single cozy 3D-shaded ceramic plate holding an owned Kitchen food item.
 * Separates outer `layout`/exit transitions from middle plate inertia/catch shake
 * and inner food wobble/unshrink refill bounce for zero-cut 60fps tactile physics.
 */
export function KitchenCeramicPlate({
  food, displayQty, isFoodHidden, refillPopSeq, stepPulse, catchPulse, registerPlateRef, onStartDrag
}: KitchenCeramicPlateProps) {
  const tcfg = FEEDING_CONFIG.tray;
  const uid = useId().replace(/:/g, '');
  const plateControls = useAnimationControls();
  const foodControls = useAnimationControls();
  const shadowControls = useAnimationControls();
  const lastRefillSeqRef = useRef(refillPopSeq);
  const lastStepSeqRef = useRef(stepPulse.seq);
  const lastCatchSeqRef = useRef(catchPulse?.seq ?? 0);

  // Keep food hidden on frame 0 of grab / return / mouth flight, or instantly visible on catch.
  useLayoutEffect(() => {
    if (isFoodHidden) {
      foodControls.stop();
      foodControls.set({ opacity: 0, scale: 0, x: 0, y: 0, rotate: 0 });
    } else if (refillPopSeq === lastRefillSeqRef.current) {
      foodControls.set({ opacity: 1, scale: 1 });
    }
  }, [foodControls, isFoodHidden, refillPopSeq]);

  // Refill pop-bounce (`scale: 0 -> 1`) strictly once per refill event after shrink-to-mouth.
  useEffect(() => {
    if (refillPopSeq <= lastRefillSeqRef.current || isFoodHidden) return;
    lastRefillSeqRef.current = refillPopSeq;
    foodControls.set({ opacity: 1, scale: 0, x: 0, y: 4, rotate: -6 });
    void foodControls.start({
      opacity: 1,
      scale: 1,
      x: 0,
      y: 0,
      rotate: 0,
      transition: { type: 'spring', stiffness: 430, damping: 17, mass: 0.72 }
    });
    void plateControls.start({
      y: [0, 2.5, -0.8, 0],
      transition: { duration: 0.28, ease: 'easeOut' }
    });
  }, [foodControls, isFoodHidden, plateControls, refillPopSeq]);

  // Subtle inertia wobble once per carousel step left or right.
  useEffect(() => {
    if (stepPulse.seq <= lastStepSeqRef.current) return;
    lastStepSeqRef.current = stepPulse.seq;
    const d = stepPulse.dir;
    void plateControls.start({
      rotate: [0, -d * 3.8, d * 1.8, -d * 0.6, 0],
      x: [0, -d * 4.5, d * 1.8, 0],
      transition: { duration: 0.36, ease: 'easeOut' }
    });
    if (!isFoodHidden) {
      void foodControls.start({
        rotate: [0, -d * 6.5, d * 3.1, -d * 0.9, 0],
        x: [0, -d * 5.2, d * 2.1, 0],
        transition: { duration: 0.42, ease: 'easeOut' }
      });
    }
  }, [foodControls, isFoodHidden, plateControls, stepPulse.dir, stepPulse.seq]);

  // Tactile catch impact shake once per outside-mouth landing on both plate and caught food.
  useEffect(() => {
    if (!catchPulse || catchPulse.foodId !== food.id || catchPulse.seq <= lastCatchSeqRef.current) return;
    lastCatchSeqRef.current = catchPulse.seq;
    const s = catchPulse.dirSign;
    foodControls.set({ opacity: 1, scale: 1 });
    void plateControls.start({
      y: [0, 5.5, -2.2, 0.9, 0],
      scaleX: [1, 1.075, 0.965, 1.015, 1],
      scaleY: [1, 0.905, 1.045, 0.99, 1],
      rotate: [0, -3.6 * s, 2.1 * s, -0.7 * s, 0],
      transition: { duration: 0.38, ease: 'easeOut' }
    });
    void foodControls.start({
      y: [0, 4.5, -4.2, 1.2, 0],
      scaleX: [1, 1.13, 0.94, 1.03, 1],
      scaleY: [1, 0.86, 1.09, 0.97, 1],
      rotate: [0, -5.8 * s, 3.2 * s, -1.1 * s, 0],
      transition: { duration: 0.42, ease: 'easeOut' }
    });
    void shadowControls.start({
      scaleX: [1, 1.08, 0.97, 1],
      opacity: [0.95, 1, 0.88, 0.95],
      transition: { duration: 0.38, ease: 'easeOut' }
    });
  }, [catchPulse, food.id, foodControls, plateControls, shadowControls]);

  const plateGradId = `kplate-${uid}`;
  const wellGradId = `kwell-${uid}`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.55 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.32, y: 12, transition: { duration: 0.24, ease: 'easeIn' } }}
      transition={{ layout: { type: 'spring', stiffness: 330, damping: 27, mass: 0.88 }, duration: 0.28 }}
      className="relative shrink-0"
      style={{ width: `${tcfg.plateWidthPx}px`, height: `${tcfg.plateHeightPx}px` }}
    >
      <button
        ref={(el) => registerPlateRef(food.id, el)}
        data-plate-btn="true"
        type="button"
        onPointerDown={(e) => onStartDrag(food, e)}
        aria-label={`${food.name} (${displayQty} left)`}
        className="relative flex h-full w-full cursor-grab touch-none select-none flex-col items-center justify-end bg-transparent p-0 focus:outline-none active:cursor-grabbing"
      >
        {/* Soft ground shadow anchored underneath the ceramic plate */}
        <motion.span
          aria-hidden="true"
          animate={shadowControls}
          className="pointer-events-none absolute bottom-[0px] left-1/2 h-[10px] w-[66px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(56,26,8,0.46) 0%, rgba(56,26,8,0) 76%)' }}
        />

        {/* Middle layer: ceramic plate + caught impact shake / carousel inertia wobble */}
        <motion.div
          animate={plateControls}
          className="relative flex h-full w-full flex-col items-center justify-end"
          style={{ transformOrigin: '50% 84%' }}
        >
          {/* 3D-shaded cozy ceramic plate */}
          <svg
            viewBox="0 0 82 32"
            className="pointer-events-none absolute bottom-[3px] left-1/2 z-0 h-[28px] w-[74px] -translate-x-1/2 drop-shadow-[0_2px_2px_rgba(62,30,6,0.28)]"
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
            {/* Rounded underside foot bevel */}
            <path d="M18 24 Q41 31 64 24 L61 28 Q41 32 21 28 Z" fill="#9E7C5C" opacity="0.88" />
            <ellipse cx="41" cy="17" rx="39" ry="12" fill={`url(#${plateGradId})`} stroke="#8F6B4B" strokeWidth="1.5" />
            {/* Cozy dusty-terracotta accent ring */}
            <ellipse cx="41" cy="15.2" rx="33.5" ry="9.4" fill="none" stroke="#D98365" strokeWidth="1.35" opacity="0.86" />
            {/* Recessed inner ceramic well */}
            <ellipse cx="41" cy="15.2" rx="27.5" ry="7.4" fill={`url(#${wellGradId})`} stroke="#CBB195" strokeWidth="0.9" />
            {/* Crisp glossy rim specular highlight */}
            <path d="M12 12 Q41 5 70 12" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.82" />
          </svg>

          {/* Unscaled anchor slot guarantees accurate getBoundingClientRect() even while food is hidden (scale: 0) */}
          <span
            data-plate-icon-slot="true"
            className="pointer-events-none relative z-10 mb-[11px] flex items-center justify-center"
            style={{ width: `${tcfg.foodIconSizePx}px`, height: `${tcfg.foodIconSizePx}px` }}
          >
            <motion.div
              animate={foodControls}
              className="pointer-events-none flex h-full w-full items-center justify-center"
              style={{ transformOrigin: '50% 82%' }}
            >
              <GameIcon
                src={food.iconPath}
                size={tcfg.foodIconSizePx}
                className="pointer-events-none drop-shadow-[0_5px_5px_rgba(58,28,8,0.3)]"
              />
            </motion.div>
          </span>

          {/* Crisp corner xN badge (hides cleanly when holding the final copy of a food) */}
          <motion.span
            initial={false}
            animate={{ scale: displayQty > 0 ? 1 : 0, opacity: displayQty > 0 ? 1 : 0 }}
            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
            className="pointer-events-none absolute right-[1px] top-[9px] z-20 rounded-full border border-[#FFF7E8]/90 px-1.5 py-[2px] text-[10px] font-extrabold leading-none tabular-nums text-white shadow-[0_2px_4px_rgba(48,22,4,0.42)]"
            style={{ backgroundColor: '#5B3D2C' }}
          >
            x{Math.max(1, displayQty)}
          </motion.span>
        </motion.div>
      </button>
    </motion.div>
  );
}
