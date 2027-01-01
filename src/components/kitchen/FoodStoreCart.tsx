import { useEffect } from 'react';
import { motion, useAnimationControls } from 'framer-motion';

export interface BasketImpactEvent {
  id: number;
  dir: -1 | 1;
}

export interface BasketHopEvent {
  id: number;
  dir: -1 | 1;
}

interface FoodStoreCartShadowProps {
  impact: BasketImpactEvent | null;
  hop: BasketHopEvent | null;
}

const HOP_DURATION_SEC = 0.54;
const HOP_TIMES = [0, 0.12, 0.42, 0.72, 0.88, 1];
const HOP_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Grounded floor contact shadow & layout anchor for the TRUE 3D `basket_shop.glb`
 * rendered inside `FoodStoreCanvas3D` (zero 2D basket SVGs!).
 * Shrinks dynamically while the 3D basket hops (`540ms`) and pulses softly on item impact.
 */
export function FoodStoreCartShadow({ impact, hop }: FoodStoreCartShadowProps) {
  const shadowControls = useAnimationControls();

  useEffect(() => () => { shadowControls.stop(); }, [shadowControls]);

  useEffect(() => {
    if (!impact) return;
    shadowControls.stop();
    void shadowControls.start({
      scaleX: [1, 1.09, 0.97, 1],
      scaleY: [1, 1.12, 0.96, 1],
      opacity: [1, 1, 0.92, 1],
      transition: { duration: 0.34, times: [0, 0.28, 0.65, 1], ease: HOP_EASE }
    });
  }, [impact, shadowControls]);

  useEffect(() => {
    if (!hop) return;
    shadowControls.stop();
    void shadowControls.start({
      scaleX: [1, 1.06, 0.62, 1.12, 0.94, 1],
      scaleY: [1, 1.08, 0.54, 1.16, 0.92, 1],
      opacity: [1, 1, 0.34, 1, 0.88, 1],
      transition: { duration: HOP_DURATION_SEC, times: HOP_TIMES, ease: HOP_EASE }
    });
  }, [hop, shadowControls]);

  return (
    <div className="pointer-events-none relative mx-auto h-[126px] w-[206px] shrink-0 select-none" aria-hidden="true">
      <motion.span
        animate={shadowControls}
        style={{
          transformOrigin: '50% 50%',
          background: 'radial-gradient(ellipse at center, rgba(60, 28, 4, 0.52) 0%, rgba(60, 28, 4, 0) 76%)'
        }}
        className="absolute bottom-[4px] left-1/2 z-0 h-[18px] w-[178px] -ml-[89px] rounded-[50%]"
      />
    </div>
  );
}
