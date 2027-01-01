import { useEffect } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { GameIcon } from '../shared/GameIcon';

export interface BasketItem {
  id: number;
  iconPath: string;
  slotIdx: number;
}

export interface BasketImpactEvent {
  id: number;
  dir: -1 | 1;
}

export interface BasketHopEvent {
  id: number;
  dir: -1 | 1;
}

interface FoodStoreCartProps {
  items: readonly BasketItem[];
  impact: BasketImpactEvent | null;
  hop: BasketHopEvent | null;
}

/** Deterministic cozy pile slots so up to 10 bought treats nestle organically inside the basket cavity. */
const PILE_SLOTS: readonly { x: number; y: number; rot: number; scale: number; z: number }[] = [
  { x: 54, y: 73, rot: -16, scale: 0.96, z: 1 },
  { x: 112, y: 75, rot: 14, scale: 0.96, z: 1 },
  { x: 83, y: 77, rot: -6, scale: 1.0, z: 2 },
  { x: 140, y: 71, rot: 18, scale: 0.94, z: 1 },
  { x: 64, y: 58, rot: -22, scale: 0.96, z: 3 },
  { x: 126, y: 59, rot: 15, scale: 0.96, z: 3 },
  { x: 96, y: 57, rot: 7, scale: 1.0, z: 4 },
  { x: 46, y: 54, rot: -12, scale: 0.92, z: 2 },
  { x: 145, y: 53, rot: 21, scale: 0.92, z: 2 },
  { x: 81, y: 46, rot: -9, scale: 0.95, z: 5 }
];

const HOP_DURATION_SEC = 0.54;
const HOP_TIMES = [0, 0.12, 0.42, 0.72, 0.88, 1];
const HOP_EASE = [0.22, 1, 0.36, 1] as const;

export function getBasketSlotTargetOffset(slotIdx: number): { xRatio: number; yRatio: number } {
  const slot = PILE_SLOTS[slotIdx % PILE_SLOTS.length];
  return { xRatio: slot.x / 220, yRatio: (slot.y - 12) / 132 };
}

/**
 * 3D-styled slatted terracotta shopping basket resting cleanly over a decoupled floor shadow:
 * static shadow (`z-0`) + animated basket back (`z-10`) -> piled items (`z-20`) -> open front slats (`z-30`).
 */
export function FoodStoreCart({ items, impact, hop }: FoodStoreCartProps) {
  const basketControls = useAnimationControls();
  const shadowControls = useAnimationControls();
  const pileControls = useAnimationControls();

  // Guarantee zero dangling animations if the Food Store closes mid-hop or mid-bounce.
  useEffect(() => () => {
    basketControls.stop();
    shadowControls.stop();
    pileControls.stop();
  }, [basketControls, pileControls, shadowControls]);

  useEffect(() => {
    if (!impact) return;
    basketControls.stop();
    shadowControls.stop();
    void basketControls.start({
      y: [0, 7, -3.5, 0],
      scaleX: [1, 1.07, 0.98, 1],
      scaleY: [1, 0.9, 1.04, 1],
      rotate: [0, impact.dir * 4.5, impact.dir * -1.8, 0],
      transition: { duration: 0.34, times: [0, 0.28, 0.65, 1], ease: HOP_EASE }
    });
    void shadowControls.start({
      scaleX: [1, 1.08, 0.98, 1],
      scaleY: [1, 1.1, 0.97, 1],
      opacity: [1, 1, 0.95, 1],
      transition: { duration: 0.34, times: [0, 0.28, 0.65, 1], ease: HOP_EASE }
    });
  }, [basketControls, impact, shadowControls]);

  useEffect(() => {
    if (!hop) return;
    basketControls.stop();
    shadowControls.stop();
    pileControls.stop();
    void basketControls.start({
      y: [0, 4, -48, 4, -6, 0],
      scaleX: [1, 1.05, 1.12, 1.1, 0.97, 1],
      scaleY: [1, 0.94, 1.12, 0.87, 1.05, 1],
      rotate: [0, hop.dir * 1.5, hop.dir * -6.5, hop.dir * 2.5, hop.dir * -0.9, 0],
      transition: { duration: HOP_DURATION_SEC, times: HOP_TIMES, ease: HOP_EASE }
    });
    void shadowControls.start({
      scaleX: [1, 1.06, 0.64, 1.12, 0.94, 1],
      scaleY: [1, 1.08, 0.56, 1.16, 0.92, 1],
      opacity: [1, 1, 0.36, 1, 0.88, 1],
      transition: { duration: HOP_DURATION_SEC, times: HOP_TIMES, ease: HOP_EASE }
    });
    void pileControls.start({
      y: [0, 2, -5, 6, -4, 0],
      transition: { duration: HOP_DURATION_SEC, times: HOP_TIMES, ease: HOP_EASE }
    });
  }, [basketControls, hop, pileControls, shadowControls]);

  return (
    <div className="pointer-events-none relative mx-auto h-[122px] w-[204px] shrink-0 select-none" aria-hidden="true">
      {/* Decoupled floor contact shadow: stays grounded on the planks and shrinks while the basket lifts */}
      <motion.span
        animate={shadowControls}
        style={{
          transformOrigin: '50% 50%',
          background: 'radial-gradient(ellipse at center, rgba(60, 28, 4, 0.5) 0%, rgba(60, 28, 4, 0) 76%)'
        }}
        className="absolute bottom-[4px] left-1/2 z-0 h-[16px] w-[178px] -ml-[89px] rounded-[50%]"
      />

      {/* Animated basket assembly */}
      <motion.div
        animate={basketControls}
        style={{ transformOrigin: '50% 90%' }}
        className="relative h-full w-full"
      >
        {/* Layer 1: Basket back interior & dark recessed bottom floor */}
        <svg viewBox="0 0 220 132" className="absolute inset-0 z-10 h-full w-full">
          <defs>
            <linearGradient id="bskBackWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9A3F29" />
              <stop offset="100%" stopColor="#652315" />
            </linearGradient>
            <linearGradient id="bskInnerSide" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7C2E1D" />
              <stop offset="100%" stopColor="#B84B32" />
            </linearGradient>
          </defs>
          <path d="M36 42 L184 42 L176 112 L44 112 Z" fill="url(#bskBackWall)" stroke="#5A1E11" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M24 54 L36 42 L44 112 L34 116 Z" fill="url(#bskInnerSide)" stroke="#5A1E11" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M196 54 L184 42 L176 112 L186 116 Z" fill="#8B3420" stroke="#5A1E11" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="38" y="42" width="144" height="8" rx="2" fill="#C45338" stroke="#5A1E11" strokeWidth="1.4" />
          <line x1="40" y1="45" x2="180" y2="45" stroke="rgba(255,198,170,0.45)" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="42" y="64" width="136" height="7" fill="#7D2F1D" opacity="0.7" />
          <rect x="44" y="84" width="132" height="7" fill="#6F2817" opacity="0.75" />
          <path d="M35 110 L185 110 L178 117 L42 117 Z" fill="#4E1B10" />
        </svg>

        {/* Layer 2: Up to 10 bought treats visibly piled INSIDE the basket cavity (with shared drop-settle bounce) */}
        <motion.div animate={pileControls} className="absolute inset-0 z-20 overflow-visible">
          {items.map((item) => {
            const slot = PILE_SLOTS[item.slotIdx % PILE_SLOTS.length];
            return (
              <motion.span
                key={item.id}
                initial={{ y: -18, scale: slot.scale * 1.16, rotate: slot.rot - 10, opacity: 0.92 }}
                animate={{ y: 0, scale: slot.scale, rotate: slot.rot, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18, mass: 0.7 }}
                className="absolute drop-shadow-[0_3px_4px_rgba(48,18,6,0.45)]"
                style={{
                  left: `${(slot.x / 220) * 100}%`,
                  top: `${(slot.y / 132) * 100}%`,
                  marginLeft: '-22px',
                  marginTop: '-22px',
                  zIndex: slot.z
                }}
              >
                <GameIcon src={item.iconPath} size={44} />
              </motion.span>
            );
          })}
        </motion.div>

        {/* Layer 3: Front open-slat rim, angled 3D sides, base lip & carrying handle (IN FRONT OF piled items) */}
        <svg viewBox="0 0 220 132" className="absolute inset-0 z-30 h-full w-full drop-shadow-[0_8px_10px_rgba(64,28,4,0.34)]">
          <defs>
            <linearGradient id="bskFrontTop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F08666" />
              <stop offset="48%" stopColor="#D86144" />
              <stop offset="100%" stopColor="#B34329" />
            </linearGradient>
            <linearGradient id="bskSlat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E67353" />
              <stop offset="100%" stopColor="#B8452B" />
            </linearGradient>
            <linearGradient id="bskHandle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D4E40" />
              <stop offset="45%" stopColor="#483026" />
              <stop offset="100%" stopColor="#2F1E17" />
            </linearGradient>
          </defs>
          <path d="M24 52 L34 52 L42 117 L34 117 Z" fill="#C44E33" stroke="#5A1E11" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M186 52 L196 52 L186 117 L178 117 Z" fill="#AA3F27" stroke="#5A1E11" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M56 58 L66 58 L69 112 L59 112 Z" fill="url(#bskSlat)" stroke="#5A1E11" strokeWidth="1.2" />
          <path d="M88 58 L98 58 L99 112 L89 112 Z" fill="url(#bskSlat)" stroke="#5A1E11" strokeWidth="1.2" />
          <path d="M122 58 L132 58 L131 112 L121 112 Z" fill="url(#bskSlat)" stroke="#5A1E11" strokeWidth="1.2" />
          <path d="M154 58 L164 58 L161 112 L151 112 Z" fill="url(#bskSlat)" stroke="#5A1E11" strokeWidth="1.2" />
          <path d="M28 79 L192 79 L190 90 L30 90 Z" fill="url(#bskSlat)" stroke="#5A1E11" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="31" y1="81.5" x2="189" y2="81.5" stroke="rgba(255,214,192,0.55)" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M32 108 L188 108 L185 119 Q110 123 35 119 Z" fill="#9A3620" stroke="#5A1E11" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="36" y1="110.5" x2="184" y2="110.5" stroke="rgba(255,198,170,0.42)" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M21 50 L199 50 L195 62 L25 62 Z" fill="url(#bskFrontTop)" stroke="#5A1E11" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M21 50 L36 42" stroke="#F6A286" strokeWidth="3" strokeLinecap="round" />
          <path d="M199 50 L184 42" stroke="#D96A4C" strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="53" x2="195" y2="53" stroke="rgba(255,232,216,0.72)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M110 56 L174 30 Q181 27 183 34 L190 55" fill="none" stroke="url(#bskHandle)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M112 53 L172 28.5" fill="none" stroke="rgba(255,235,220,0.28)" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="110" cy="56" r="4" fill="#3B261D" stroke="#F5C4A0" strokeWidth="0.9" opacity="0.9" />
        </svg>
      </motion.div>
    </div>
  );
}
