import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { FOOD_STORE_CATEGORIES } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodCategory, FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import { PesoCoin } from '../hud/PesoCoin';
import { GameIcon } from '../shared/GameIcon';
import {
  FoodStoreCart,
  getBasketSlotTargetOffset,
  type BasketImpactEvent,
  type BasketItem,
  type BasketRollEvent
} from './FoodStoreCart';
import { FoodStoreShelf } from './FoodStoreShelf';

const STORE_BG_SRC = '/assets/store_bg.png';
const STORE_BG_W = 756;
const STORE_BG_H = 1344;
/** Measured exact shelf ledge & front-lip ratios from `public/assets/store_bg.png` (`756×1344`). */
const SHELF_TOP_RATIO = 0.369;
const SHELF_TOP_LIP_GAP = 0.025;
const SHELF_BOTTOM_RATIO = 0.602;
const SHELF_BOTTOM_LIP_GAP = 0.03;
const MAX_BASKET_ITEMS = 10;
const FALL_DURATION_SEC = 0.54;

interface FlyingFood {
  id: number;
  iconPath: string;
  startX: number;
  startY: number;
  midX: number;
  peakY: number;
  endX: number;
  endY: number;
  spinDir: -1 | 1;
}

interface FoodStoreOverlayProps {
  level: number;
  coins: number;
  foodInventory: Record<string, number>;
  onBuyFood: (foodId: string) => boolean;
  onClose: () => void;
}

function splitIntoTwoShelves(category: FoodCategory): [FoodItem[], FoodItem[]] {
  const sorted = FOOD_ITEMS
    .filter((f) => f.category === category)
    .sort((a, b) => a.shelf - b.shelf);
  const topCount = Math.ceil(sorted.length / 2);
  return [sorted.slice(0, topCount), sorted.slice(topCount)];
}

const stallVariants = {
  enter: (dir: number) => ({ x: `${dir * 100}%` }),
  center: { x: '0%' },
  exit: (dir: number) => ({ x: `${dir * -100}%` })
};

/** Full-screen wooden market-stall Food Store opened by clicking `Fridge3D`. */
export function FoodStoreOverlay({ level, coins, foodInventory, onBuyFood, onClose }: FoodStoreOverlayProps) {
  const [[catIdx, direction], setStall] = useState<[number, 1 | -1]>([0, 1]);
  const [stageSize, setStageSize] = useState({ w: 430, h: 860 });
  const [flying, setFlying] = useState<FlyingFood[]>([]);
  const [basketItems, setBasketItems] = useState<BasketItem[]>([]);
  const [basketImpact, setBasketImpact] = useState<BasketImpactEvent | null>(null);
  const [basketRoll, setBasketRoll] = useState<BasketRollEvent | null>(null);
  const [balanceShake, setBalanceShake] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => () => { timersRef.current.forEach((id) => window.clearTimeout(id)); }, []);

  useLayoutEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) setStageSize({ w: rect.width, h: rect.height });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute exact cover-fitted image geometry so shelves & price tags stay locked on every screen ratio.
  const scale = Math.max(stageSize.w / STORE_BG_W, stageSize.h / STORE_BG_H);
  const bgW = STORE_BG_W * scale;
  const bgH = STORE_BG_H * scale;
  const bgLeft = (stageSize.w - bgW) / 2;
  const bgTop = (stageSize.h - bgH) / 2;

  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const activeCat = FOOD_STORE_CATEGORIES[catIdx] ?? FOOD_STORE_CATEGORIES[0];
  const [topShelfFoods, bottomShelfFoods] = splitIntoTwoShelves(activeCat.id);

  const cycleCategory = (dir: -1 | 1) => {
    setStall(([prev]) => [(prev + dir + FOOD_STORE_CATEGORIES.length) % FOOD_STORE_CATEGORIES.length, dir]);
    setBasketRoll({ id: nextIdRef.current++, dir });
  };

  const handleTapFood = (food: FoodItem, iconEl: HTMLElement | null) => {
    if (level < getFoodRequiredLevel(food.id)) return;
    if (!onBuyFood(food.id)) {
      setBalanceShake(false);
      window.requestAnimationFrame(() => setBalanceShake(true));
      timersRef.current.push(window.setTimeout(() => setBalanceShake(false), 360));
      return;
    }

    const rootRect = overlayRef.current?.getBoundingClientRect();
    const cartRect = cartRef.current?.getBoundingClientRect();
    const iconRect = iconEl?.getBoundingClientRect();
    if (!rootRect || !cartRect || !iconRect) return;

    const id = nextIdRef.current++;
    const slotIdx = id % MAX_BASKET_ITEMS;
    const targetOffset = getBasketSlotTargetOffset(slotIdx);

    const startX = iconRect.left + iconRect.width / 2 - rootRect.left;
    const startY = iconRect.top + iconRect.height / 2 - rootRect.top;
    const endX = cartRect.left + cartRect.width * targetOffset.xRatio - rootRect.left;
    const endY = cartRect.top + cartRect.height * Math.max(0.3, Math.min(0.4, targetOffset.yRatio)) - rootRect.top;
    const spinDir: -1 | 1 = startX < endX ? 1 : -1;

    setFlying((prev) => [
      ...prev,
      {
        id,
        iconPath: food.iconPath,
        startX,
        startY,
        midX: startX + (endX - startX) * 0.36,
        peakY: Math.min(startY, endY) - 48,
        endX,
        endY,
        spinDir
      }
    ]);

    timersRef.current.push(window.setTimeout(() => {
      setFlying((prev) => prev.filter((item) => item.id !== id));
      setBasketItems((prev) => [...prev.slice(-(MAX_BASKET_ITEMS - 1)), { id, iconPath: food.iconPath, slotIdx }]);
      setBasketImpact({ id, dir: spinDir });
    }, Math.round(FALL_DURATION_SEC * 1000)));
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Food Store"
      className="absolute inset-0 z-40 overflow-hidden"
      style={{ backgroundColor: '#B57B48' }}
    >
      {/* Rolling market stalls (background + shelves + bowls + taped price tags slide together smoothly) */}
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={activeCat.id}
          custom={direction}
          variants={stallVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.44, ease: [0.28, 0.08, 0.22, 1] }}
          className="absolute inset-0 overflow-hidden shadow-[0_0_24px_rgba(62,30,8,0.45)]"
        >
          <img
            src={STORE_BG_SRC}
            alt=""
            draggable={false}
            className="pointer-events-none absolute select-none"
            style={{ left: `${bgLeft}px`, top: `${bgTop}px`, width: `${bgW}px`, height: `${bgH}px`, maxWidth: 'none' }}
          />
          <FoodStoreShelf
            foods={topShelfFoods}
            shelfIndex={0}
            topPx={bgTop + bgH * SHELF_TOP_RATIO}
            lipGapPx={Math.round(bgH * SHELF_TOP_LIP_GAP)}
            level={level}
            coins={coins}
            foodInventory={foodInventory}
            onTapFood={handleTapFood}
          />
          <FoodStoreShelf
            foods={bottomShelfFoods}
            shelfIndex={1}
            topPx={bgTop + bgH * SHELF_BOTTOM_RATIO}
            lipGapPx={Math.round(bgH * SHELF_BOTTOM_LIP_GAP)}
            level={level}
            coins={coins}
            foodInventory={foodInventory}
            onTapFood={handleTapFood}
          />
        </motion.div>
      </AnimatePresence>

      {/* Top HUD bar: 3-column grid keeps ₱ balance perfectly centered and ✕ top-right with zero overlap */}
      <div className="safe-top pointer-events-none absolute inset-x-0 top-0 z-30 grid grid-cols-[44px_1fr_44px] items-center px-3">
        <span aria-hidden="true" />
        <div
          className={`pointer-events-auto mx-auto flex items-center ${balanceShake ? 'balance-shake' : ''}`}
          aria-label={`Balance: ${coins.toLocaleString()} pesos`}
        >
          <div
            className="flex h-[34px] min-w-[104px] items-center justify-center rounded-full pl-4 pr-8"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.34), 0 4px 10px rgba(74,40,4,0.38)'
            }}
          >
            <span className="whitespace-nowrap text-[17px] font-bold leading-none tabular-nums" style={{ color: cozy.cream }}>
              {coins.toLocaleString()}
            </span>
          </div>
          <PesoCoin size="lg" className="-ml-5" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close food store"
          className="glossy-circle pointer-events-auto flex h-[42px] w-[42px] items-center justify-center justify-self-end hover:brightness-105"
          style={{ background: 'linear-gradient(180deg, #6A4D3D 0%, #4A3428 60%, #332219 100%)' }}
        >
          <span className="glossy-sheen" />
          <X className="game-icon-shadow relative z-10 h-5 w-5" style={{ color: cozy.cream }} strokeWidth={3} />
        </button>
      </div>

      {/* Minimalist bottom: ONLY glossy < and > arrows cleanly flanking the persistent 3D shopping basket */}
      <div className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-2">
        <button
          type="button"
          aria-label="Previous market stall"
          onClick={() => cycleCategory(-1)}
          className="glossy-circle pointer-events-auto mb-[16px] flex h-[50px] w-[50px] shrink-0 items-center justify-center hover:brightness-105"
          style={{ background: g.settingsBg }}
        >
          <span className="glossy-sheen" />
          <ChevronLeft className="game-icon-shadow relative z-10 h-7 w-7" style={{ color: cozy.cream }} strokeWidth={3} />
        </button>

        <div ref={cartRef} className="flex items-end justify-center">
          <FoodStoreCart items={basketItems} impact={basketImpact} roll={basketRoll} />
        </div>

        <button
          type="button"
          aria-label="Next market stall"
          onClick={() => cycleCategory(1)}
          className="glossy-circle pointer-events-auto mb-[16px] flex h-[50px] w-[50px] shrink-0 items-center justify-center hover:brightness-105"
          style={{ background: g.settingsBg }}
        >
          <span className="glossy-sheen" />
          <ChevronRight className="game-icon-shadow relative z-10 h-7 w-7" style={{ color: cozy.cream }} strokeWidth={3} />
        </button>
      </div>

      {/* Duplicate-and-fall parabolic gravity arcs dropping from shelf bowls into the basket mouth */}
      {flying.map((item) => (
        <motion.span
          key={item.id}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-30 -ml-[26px] -mt-[26px] drop-shadow-[0_10px_12px_rgba(62,28,4,0.4)]"
          initial={{ x: item.startX, y: item.startY, scale: 1.04, rotate: 0, opacity: 1 }}
          animate={{
            x: [item.startX, item.midX, item.endX],
            y: [item.startY, item.peakY, item.endY],
            scale: [1.04, 1.18, 0.78],
            rotate: [0, item.spinDir * -16, item.spinDir * 22]
          }}
          transition={{
            duration: FALL_DURATION_SEC,
            times: [0, 0.34, 1],
            x: { duration: FALL_DURATION_SEC, times: [0, 0.34, 1], ease: ['easeOut', 'linear'] },
            y: { duration: FALL_DURATION_SEC, times: [0, 0.34, 1], ease: ['easeOut', 'easeIn'] },
            scale: { duration: FALL_DURATION_SEC, times: [0, 0.34, 1], ease: ['easeOut', 'easeIn'] },
            rotate: { duration: FALL_DURATION_SEC, times: [0, 0.34, 1], ease: ['easeOut', 'easeIn'] }
          }}
        >
          <GameIcon src={item.iconPath} size={52} />
        </motion.span>
      ))}
    </div>
  );
}
