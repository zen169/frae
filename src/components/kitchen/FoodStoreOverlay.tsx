import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { FOOD_STORE_CATEGORIES } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodCategory, FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import type { StoreShelfSlotRef } from '../../utils/kitchenTray3D';
import { playSound } from '../../utils/sound';
import { PesoCoin } from '../hud/PesoCoin';
import {
  FoodStoreCanvas3D,
  getBasket3DSlotTargetOffset,
  type StoreBasket3DItem,
  type StoreFlying3D
} from './FoodStoreCanvas3D';
import { FoodStoreCartLayer, type BasketHopEvent, type BasketImpactEvent } from './FoodStoreCart';
import { FoodStoreShelf } from './FoodStoreShelf';

const MAX_BASKET_ITEMS = 10;
const FALL_DURATION_MS = 540;
const SLIDE_DURATION_SEC = 0.46;
const FLASH_TOTAL_MS = 460;
const SWAP_LOCK_MS = 550;
const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;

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

/**
 * Full-screen 100% 3D wooden market-stall Food Store (ONE transparent `<Canvas>`, unmounted on close).
 * Layers: stall background (`z-10`) -> basket back wall (`z-[12]`) -> `FoodStoreCanvas3D` (`z-[15]`)
 * -> basket front slats/handle + shelf hitboxes/badges/price tags (`z-20`).
 */
export function FoodStoreOverlay({ level, coins, foodInventory, soundMuted, onBuyFood, onClose }: FoodStoreOverlayProps) {
  const [catIdx, setCatIdx] = useState(0);
  const [slide, setSlide] = useState<ActiveSlide | null>(null);
  const [isSwapping, setIsSwapping] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 430, h: 860 });
  const [flying, setFlying] = useState<StoreFlying3D[]>([]);
  const [basketItems, setBasketItems] = useState<StoreBasket3DItem[]>([]);
  const [basketImpact, setBasketImpact] = useState<BasketImpactEvent | null>(null);
  const [basketHop, setBasketHop] = useState<BasketHopEvent | null>(null);
  const [balanceShake, setBalanceShake] = useState(false);
  const [slotVersion, setSlotVersion] = useState(0);

  const overlayRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const basketBounceElRef = useRef<HTMLDivElement>(null);
  const storeSlotsRef = useRef<Map<string, StoreShelfSlotRef>>(new Map());
  const nextIdRef = useRef(1);
  const isSwappingRef = useRef(false);
  const swapTimerRef = useRef<number | null>(null);
  const foodTimersRef = useRef<number[]>([]);

  const bumpSlotVersion = useCallback(() => setSlotVersion((v) => v + 1), []);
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

  const g = THEME_CONFIG.gameHud;
  const rt = THEME_CONFIG.roomTransition;
  const cozy = THEME_CONFIG.cozyPalette;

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

  const handleTapFood = (food: FoodItem, slotEl: HTMLElement | null) => {
    if (level < getFoodRequiredLevel(food.id)) return;
    if (!onBuyFood(food.id)) {
      setBalanceShake(false);
      window.requestAnimationFrame(() => setBalanceShake(true));
      foodTimersRef.current.push(window.setTimeout(() => setBalanceShake(false), 360));
      return;
    }

    const rootRect = overlayRef.current?.getBoundingClientRect();
    const cartRect = cartRef.current?.getBoundingClientRect();
    const slotRect = slotEl?.getBoundingClientRect();
    if (!rootRect || !cartRect || !slotRect) return;

    const id = nextIdRef.current++;
    const slotIdx = id % MAX_BASKET_ITEMS;
    const targetOffset = getBasket3DSlotTargetOffset(slotIdx);

    const startX = slotRect.left + slotRect.width * 0.5 - rootRect.left;
    const startY = slotRect.top + slotRect.height * 0.42 - rootRect.top;
    const endX = cartRect.left + cartRect.width * targetOffset.xRatio - rootRect.left;
    const endY = cartRect.top + cartRect.height * Math.max(0.32, Math.min(0.42, targetOffset.yRatio)) - rootRect.top;
    const spinDir: -1 | 1 = startX < endX ? 1 : -1;

    setFlying((prev) => [
      ...prev,
      {
        id,
        foodId: food.id,
        glbPath: food.glbPath ?? null,
        glbScale: food.glbScale ?? 1,
        startX,
        startY,
        midX: startX + (endX - startX) * 0.36,
        peakY: Math.min(startY, endY) - 52,
        endX,
        endY,
        spinDir,
        startedAt: performance.now(),
        durationMs: FALL_DURATION_MS
      }
    ]);

    foodTimersRef.current.push(window.setTimeout(() => {
      setFlying((prev) => prev.filter((item) => item.id !== id));
      setBasketItems((prev) => [
        ...prev.slice(-(MAX_BASKET_ITEMS - 1)),
        { id, foodId: food.id, glbPath: food.glbPath ?? null, glbScale: food.glbScale ?? 1, slotIdx, addedAt: performance.now() }
      ]);
      if (!isSwappingRef.current) setBasketImpact({ id, dir: spinDir });
    }, FALL_DURATION_MS));
  };

  const renderBgLayer = (idx: number, initialX: string | false, targetX: string) => {
    const cat = FOOD_STORE_CATEGORIES[idx] ?? FOOD_STORE_CATEGORIES[0];
    const scale = Math.max(stageSize.w / cat.bgWidth, stageSize.h / cat.bgHeight);
    const bgW = cat.bgWidth * scale;
    const bgH = cat.bgHeight * scale;
    const bgLeft = (stageSize.w - bgW) / 2;
    const bgTop = (stageSize.h - bgH) / 2;
    return (
      <motion.div
        key={`bg-${idx}`}
        initial={initialX === false ? false : { x: initialX }}
        animate={{ x: targetX }}
        transition={{ duration: SLIDE_DURATION_SEC, ease: SLIDE_EASE }}
        className="pointer-events-none absolute inset-0 overflow-hidden shadow-[0_0_24px_rgba(58,28,8,0.42)]"
        style={{ willChange: 'transform' }}
      >
        <img
          src={cat.bgSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute select-none"
          style={{ left: `${bgLeft}px`, top: `${bgTop}px`, width: `${bgW}px`, height: `${bgH}px`, maxWidth: 'none' }}
        />
      </motion.div>
    );
  };

  const renderShelfControlsLayer = (idx: number, initialX: string | false, targetX: string) => {
    const cat = FOOD_STORE_CATEGORIES[idx] ?? FOOD_STORE_CATEGORIES[0];
    const [topFoods, bottomFoods] = splitIntoTwoShelves(cat.id);
    const scale = Math.max(stageSize.w / cat.bgWidth, stageSize.h / cat.bgHeight);
    const bgH = cat.bgHeight * scale;
    const bgTop = (stageSize.h - bgH) / 2;
    const stallKey = `stall-${idx}`;
    return (
      <motion.div
        key={stallKey}
        initial={initialX === false ? false : { x: initialX }}
        animate={{ x: targetX }}
        transition={{ duration: SLIDE_DURATION_SEC, ease: SLIDE_EASE }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ willChange: 'transform' }}
      >
        <FoodStoreShelf
          stallKey={stallKey}
          foods={topFoods}
          shelfIndex={0}
          topPx={bgTop + bgH * cat.shelfTopRatio}
          lipGapPx={Math.round(bgH * cat.shelfTopLipGap)}
          level={level}
          coins={coins}
          foodInventory={foodInventory}
          storeSlotsRef={storeSlotsRef}
          onSlotTopologyChange={bumpSlotVersion}
          onTapFood={handleTapFood}
        />
        <FoodStoreShelf
          stallKey={stallKey}
          foods={bottomFoods}
          shelfIndex={1}
          topPx={bgTop + bgH * cat.shelfBottomRatio}
          lipGapPx={Math.round(bgH * cat.shelfBottomLipGap)}
          level={level}
          coins={coins}
          foodInventory={foodInventory}
          storeSlotsRef={storeSlotsRef}
          onSlotTopologyChange={bumpSlotVersion}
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
      {/* Layer z-10: painted market stall background images */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {slide
          ? [
              renderBgLayer(slide.fromIdx, '0%', slide.dir === 1 ? '-100%' : '100%'),
              renderBgLayer(slide.toIdx, slide.dir === 1 ? '100%' : '-100%', '0%')
            ]
          : [renderBgLayer(catIdx, false, '0%')]}
      </div>

      {/* Layer z-[12]: basket back wall BEHIND 3D piled items */}
      <div className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-[12] flex items-end justify-center px-4 pb-2">
        <div ref={cartRef} className="flex items-end justify-center">
          <FoodStoreCartLayer layer="back" impact={basketImpact} hop={basketHop} bounceElRef={basketBounceElRef} />
        </div>
      </div>

      {/* Layer z-[15]: ONE single transparent 3D Canvas (dishes + foods + falling arcs + basket pile) */}
      <FoodStoreCanvas3D
        overlayRef={overlayRef}
        storeSlotsRef={storeSlotsRef}
        slotVersion={slotVersion}
        flyingItems={flying}
        basketItems={basketItems}
        basketRef={cartRef}
        basketBounceElRef={basketBounceElRef}
      />

      {/* Layer z-[18]: warm directional streak sweeping with the stall slide */}
      {slide && (
        <div
          key={slide.seq}
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-[35%] inset-y-0 z-[18] ${slide.dir === 1 ? 'room-whip-left' : 'room-whip-right'}`}
          style={{
            ['--whip-ms' as string]: `${FLASH_TOTAL_MS}ms`,
            opacity: 0.36,
            background: `linear-gradient(90deg, transparent 0%, ${rt.dayVeil} 24%, ${rt.streakColorDay} 50%, ${rt.dayVeil} 76%, transparent 100%)`,
            filter: 'blur(8px)',
            willChange: 'transform, opacity'
          }}
        />
      )}

      {/* Layer z-20: transparent shelf click hitboxes, xN badges & taped paper price tags */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {slide
          ? [
              renderShelfControlsLayer(slide.fromIdx, '0%', slide.dir === 1 ? '-100%' : '100%'),
              renderShelfControlsLayer(slide.toIdx, slide.dir === 1 ? '100%' : '-100%', '0%')
            ]
          : [renderShelfControlsLayer(catIdx, false, '0%')]}
      </div>

      {/* Layer z-20: glossy < / > arrows flanking basket FRONT slats & handle */}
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

        <FoodStoreCartLayer layer="front" impact={basketImpact} hop={basketHop} />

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

      {/* Top HUD bar: centered ₱ balance & top-right close button */}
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
    </div>
  );
}
