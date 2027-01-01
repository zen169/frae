import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { FOOD_STORE_CATEGORIES } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodCategory, FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import { playSound } from '../../utils/sound';
import { PesoCoin } from '../hud/PesoCoin';
import { GameIcon } from '../shared/GameIcon';
import {
  FoodStoreCart,
  getBasketSlotTargetOffset,
  type BasketHopEvent,
  type BasketImpactEvent,
  type BasketItem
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

/** Seamless edge-to-edge two-page stall slide + warm streak + bigger basket hop (`540ms`). */
const SLIDE_DURATION_SEC = 0.46;
const FLASH_TOTAL_MS = 460;
const SWAP_LOCK_MS = 550;
const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;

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

interface ActiveSlide {
  fromIdx: number;
  toIdx: number;
  dir: -1 | 1;
  seq: number;
}

interface FoodStoreOverlayProps {
  level: number;
  coins: number;
  foodInventory: Record<string, number>;
  soundMuted: boolean;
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

/** Full-screen wooden market-stall Food Store opened by clicking `Fridge3D`. */
export function FoodStoreOverlay({ level, coins, foodInventory, soundMuted, onBuyFood, onClose }: FoodStoreOverlayProps) {
  const [catIdx, setCatIdx] = useState(0);
  const [slide, setSlide] = useState<ActiveSlide | null>(null);
  const [isSwapping, setIsSwapping] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 430, h: 860 });
  const [flying, setFlying] = useState<FlyingFood[]>([]);
  const [basketItems, setBasketItems] = useState<BasketItem[]>([]);
  const [basketImpact, setBasketImpact] = useState<BasketImpactEvent | null>(null);
  const [basketHop, setBasketHop] = useState<BasketHopEvent | null>(null);
  const [balanceShake, setBalanceShake] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);
  const isSwappingRef = useRef(false);
  const swapTimerRef = useRef<number | null>(null);
  const foodTimersRef = useRef<number[]>([]);

  const clearSwapTimer = useCallback(() => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearSwapTimer();
    foodTimersRef.current.forEach((id) => window.clearTimeout(id));
    foodTimersRef.current = [];
    isSwappingRef.current = false;
  }, [clearSwapTimer]);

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

  // Exact cover-fitted geometry so shelves & price tags stay locked on every screen ratio.
  const scale = Math.max(stageSize.w / STORE_BG_W, stageSize.h / STORE_BG_H);
  const bgW = STORE_BG_W * scale;
  const bgH = STORE_BG_H * scale;
  const bgLeft = (stageSize.w - bgW) / 2;
  const bgTop = (stageSize.h - bgH) / 2;

  const g = THEME_CONFIG.gameHud;
  const rt = THEME_CONFIG.roomTransition;
  const cozy = THEME_CONFIG.cozyPalette;

  // Both stalls slide continuously in the same direction (dir=1: both right->left; dir=-1: both left->right).
  const cycleCategory = (dir: -1 | 1) => {
    if (isSwappingRef.current || FOOD_STORE_CATEGORIES.length < 2) return;
    isSwappingRef.current = true;
    setIsSwapping(true);
    clearSwapTimer();

    const fromIdx = catIdx;
    const toIdx = (catIdx + dir + FOOD_STORE_CATEGORIES.length) % FOOD_STORE_CATEGORIES.length;
    const seq = nextIdRef.current++;

    playSound('card_flip', soundMuted);
    setSlide({ fromIdx, toIdx, dir, seq });
    setBasketHop({ id: seq, dir });

    swapTimerRef.current = window.setTimeout(() => {
      swapTimerRef.current = null;
      setCatIdx(toIdx);
      setSlide(null);
      isSwappingRef.current = false;
      setIsSwapping(false);
    }, SWAP_LOCK_MS);
  };

  const handleTapFood = (food: FoodItem, iconEl: HTMLElement | null) => {
    if (level < getFoodRequiredLevel(food.id)) return;
    if (!onBuyFood(food.id)) {
      setBalanceShake(false);
      window.requestAnimationFrame(() => setBalanceShake(true));
      foodTimersRef.current.push(window.setTimeout(() => setBalanceShake(false), 360));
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

    foodTimersRef.current.push(window.setTimeout(() => {
      setFlying((prev) => prev.filter((item) => item.id !== id));
      setBasketItems((prev) => [...prev.slice(-(MAX_BASKET_ITEMS - 1)), { id, iconPath: food.iconPath, slotIdx }]);
      if (!isSwappingRef.current) setBasketImpact({ id, dir: spinDir });
    }, Math.round(FALL_DURATION_SEC * 1000)));
  };

  const renderStallPanel = (idx: number, initialX: string | false, targetX: string) => {
    const cat = FOOD_STORE_CATEGORIES[idx] ?? FOOD_STORE_CATEGORIES[0];
    const [topFoods, bottomFoods] = splitIntoTwoShelves(cat.id);
    return (
      <motion.div
        key={`stall-${idx}`}
        initial={initialX === false ? false : { x: initialX }}
        animate={{ x: targetX }}
        transition={{ duration: SLIDE_DURATION_SEC, ease: SLIDE_EASE }}
        className="absolute inset-0 z-10 overflow-hidden shadow-[0_0_24px_rgba(58,28,8,0.42)]"
        style={{ willChange: 'transform' }}
      >
        <img
          src={STORE_BG_SRC}
          alt=""
          draggable={false}
          className="pointer-events-none absolute select-none"
          style={{ left: `${bgLeft}px`, top: `${bgTop}px`, width: `${bgW}px`, height: `${bgH}px`, maxWidth: 'none' }}
        />
        <FoodStoreShelf
          foods={topFoods}
          shelfIndex={0}
          topPx={bgTop + bgH * SHELF_TOP_RATIO}
          lipGapPx={Math.round(bgH * SHELF_TOP_LIP_GAP)}
          level={level}
          coins={coins}
          foodInventory={foodInventory}
          onTapFood={handleTapFood}
        />
        <FoodStoreShelf
          foods={bottomFoods}
          shelfIndex={1}
          topPx={bgTop + bgH * SHELF_BOTTOM_RATIO}
          lipGapPx={Math.round(bgH * SHELF_BOTTOM_LIP_GAP)}
          level={level}
          coins={coins}
          foodInventory={foodInventory}
          onTapFood={handleTapFood}
        />
      </motion.div>
    );
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Food Store"
      className="absolute inset-0 z-40 overflow-hidden"
      style={{ backgroundColor: '#B57B48' }}
    >
      {/* Welded two-page stall carousel: both pages move strictly in the same direction (never reverses) */}
      <div className="absolute inset-0 z-10 overflow-hidden">
        {slide
          ? [
              renderStallPanel(slide.fromIdx, '0%', slide.dir === 1 ? '-100%' : '100%'),
              renderStallPanel(slide.toIdx, slide.dir === 1 ? '100%' : '-100%', '0%')
            ]
          : [renderStallPanel(catIdx, false, '0%')]}
      </div>

      {/* Subtle warm directional streak sweeping in the exact same direction as the stall slide */}
      {slide && (
        <div
          key={slide.seq}
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-[35%] inset-y-0 z-[15] ${slide.dir === 1 ? 'room-whip-left' : 'room-whip-right'}`}
          style={{
            ['--whip-ms' as string]: `${FLASH_TOTAL_MS}ms`,
            opacity: 0.42,
            background: `linear-gradient(90deg, transparent 0%, ${rt.dayVeil} 24%, ${rt.streakColorDay} 50%, ${rt.dayVeil} 76%, transparent 100%)`,
            filter: 'blur(8px)',
            willChange: 'transform, opacity'
          }}
        >
          <div className="absolute inset-x-0 top-[22%] h-[13%]" style={{ background: `linear-gradient(90deg, transparent 0%, ${rt.streakColorDay} 50%, transparent 100%)`, opacity: 0.48 }} />
          <div className="absolute inset-x-0 top-[53%] h-[10%]" style={{ background: `linear-gradient(90deg, transparent 0%, ${rt.streakColorDay} 46%, transparent 100%)`, opacity: 0.4 }} />
        </div>
      )}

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
          disabled={isSwapping}
          aria-label="Previous market stall"
          onClick={() => cycleCategory(-1)}
          className="glossy-circle pointer-events-auto mb-[16px] flex h-[50px] w-[50px] shrink-0 items-center justify-center hover:brightness-105"
          style={{ background: g.settingsBg }}
        >
          <span className="glossy-sheen" />
          <ChevronLeft className="game-icon-shadow relative z-10 h-7 w-7" style={{ color: cozy.cream }} strokeWidth={3} />
        </button>

        <div ref={cartRef} className="flex items-end justify-center">
          <FoodStoreCart items={basketItems} impact={basketImpact} hop={basketHop} />
        </div>

        <button
          type="button"
          disabled={isSwapping}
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
