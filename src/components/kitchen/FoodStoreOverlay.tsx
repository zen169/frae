import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { FOOD_ITEMS, FOOD_STORE_CATEGORIES, FOOD_STORE_SHELF_COUNT } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodItem } from '../../types/game';
import { PesoCoin } from '../hud/PesoCoin';
import { FoodStoreCart } from './FoodStoreCart';
import { FoodStoreShelf } from './FoodStoreShelf';

interface FlyingFood {
  id: number;
  emoji: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

interface FoodStoreOverlayProps {
  coins: number;
  foodInventory: Record<string, number>;
  onBuyFood: (foodId: string) => boolean;
  onClose: () => void;
}

const SHELVES = Array.from({ length: FOOD_STORE_SHELF_COUNT }, (_, idx) => idx);

/**
 * Full-screen Talking-Tom-inspired shelf Food Store opened by clicking `Fridge3D`.
 * Warm golden-amber pantry backdrop, 3 wooden shelves, cart drop animation, & category arrows.
 */
export function FoodStoreOverlay({ coins, foodInventory, onBuyFood, onClose }: FoodStoreOverlayProps) {
  const [catIdx, setCatIdx] = useState(0);
  const [flying, setFlying] = useState<FlyingFood[]>([]);
  const [cartBounce, setCartBounce] = useState(false);
  const [balanceShake, setBalanceShake] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const cartTargetRef = useRef<HTMLDivElement>(null);
  const nextFlyIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => () => { timersRef.current.forEach((id) => window.clearTimeout(id)); }, []);

  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const activeCat = FOOD_STORE_CATEGORIES[catIdx] ?? FOOD_STORE_CATEGORIES[0];

  const cycleCategory = (dir: -1 | 1) => {
    setCatIdx((prev) => (prev + dir + FOOD_STORE_CATEGORIES.length) % FOOD_STORE_CATEGORIES.length);
  };

  const handleTapFood = (food: FoodItem, e: React.MouseEvent<HTMLButtonElement>) => {
    if (!onBuyFood(food.id)) {
      setBalanceShake(false);
      window.requestAnimationFrame(() => setBalanceShake(true));
      timersRef.current.push(window.setTimeout(() => setBalanceShake(false), 360));
      return;
    }

    const rootRect = overlayRef.current?.getBoundingClientRect();
    const btnRect = e.currentTarget.getBoundingClientRect();
    const cartRect = cartTargetRef.current?.getBoundingClientRect();
    if (!rootRect || !cartRect) return;

    const id = nextFlyIdRef.current++;
    const startX = btnRect.left + btnRect.width / 2 - rootRect.left;
    const startY = btnRect.top + btnRect.height * 0.34 - rootRect.top;
    const endX = cartRect.left + cartRect.width / 2 - rootRect.left;
    const endY = cartRect.top + cartRect.height * 0.42 - rootRect.top;
    setFlying((prev) => [...prev, { id, emoji: food.emoji, startX, startY, dx: endX - startX, dy: endY - startY }]);

    timersRef.current.push(window.setTimeout(() => {
      setFlying((prev) => prev.filter((item) => item.id !== id));
      setCartBounce(false);
      window.requestAnimationFrame(() => setCartBounce(true));
      timersRef.current.push(window.setTimeout(() => setCartBounce(false), 280));
    }, 480));
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Food Store"
      className="absolute inset-0 z-40 flex flex-col justify-between overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #E89A16 0%, #D4850B 48%, #B96D06 80%, #CF8212 80%, #B36704 100%)' }}
    >
      {/* Top Bar: Centered Peso balance pill + glossy ✕ Close on top-right */}
      <div className="safe-top relative flex items-center justify-center px-3 pb-1">
        <div
          className={`flex items-center ${balanceShake ? 'balance-shake' : ''}`}
          aria-label={`Balance: ${coins.toLocaleString()} pesos`}
        >
          <div
            className="flex h-[34px] min-w-[104px] items-center justify-center rounded-full pl-4 pr-8"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.34), 0 4px 10px rgba(74,40,4,0.35)'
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
          className="glossy-circle absolute right-3 top-[max(12px,env(safe-area-inset-top))] flex h-[42px] w-[42px] items-center justify-center hover:brightness-105"
          style={{ background: 'linear-gradient(180deg, #6A4D3D 0%, #4A3428 60%, #332219 100%)' }}
        >
          <span className="glossy-sheen" />
          <X className="game-icon-shadow relative z-10 h-5 w-5" style={{ color: cozy.cream }} strokeWidth={3} />
        </button>
      </div>

      {/* Middle: 3 Cozy 3D-styled wooden shelves */}
      <div className="flex flex-1 flex-col justify-evenly py-2">
        {SHELVES.map((shelfIdx) => (
          <FoodStoreShelf
            key={`${activeCat.id}-${shelfIdx}`}
            foods={FOOD_ITEMS.filter((f) => f.category === activeCat.id && f.shelf === shelfIdx)}
            coins={coins}
            foodInventory={foodInventory}
            onTapFood={handleTapFood}
          />
        ))}
      </div>

      {/* Bottom: Cart illustration + chunky category pill + glossy < / > arrows */}
      <div className="safe-bottom relative flex flex-col items-center px-3 pb-3 pt-1">
        <div ref={cartTargetRef} className="-mb-5">
          <FoodStoreCart bouncing={cartBounce} />
        </div>

        <div className="relative z-10 flex w-full max-w-[390px] items-center justify-between gap-2.5">
          <button
            type="button"
            aria-label="Previous food category"
            onClick={() => cycleCategory(-1)}
            className="glossy-circle flex h-[50px] w-[50px] shrink-0 items-center justify-center hover:brightness-105"
            style={{ background: g.settingsBg }}
          >
            <span className="glossy-sheen" />
            <ChevronLeft className="game-icon-shadow relative z-10 h-7 w-7" style={{ color: cozy.cream }} strokeWidth={3} />
          </button>

          <div
            className="flex h-[54px] flex-1 items-center justify-center rounded-[22px] border-[3px] px-3 text-center shadow-[0_6px_14px_rgba(74,40,4,0.34),inset_0_-3px_0_rgba(196,154,112,0.5)]"
            style={{ background: 'linear-gradient(180deg, #FFFDF7 0%, #F8EBD4 100%)', borderColor: '#B87A35', color: cozy.cocoaDeep }}
          >
            <span className="truncate text-[17px] font-extrabold tracking-wide">{activeCat.label}</span>
          </div>

          <button
            type="button"
            aria-label="Next food category"
            onClick={() => cycleCategory(1)}
            className="glossy-circle flex h-[50px] w-[50px] shrink-0 items-center justify-center hover:brightness-105"
            style={{ background: g.settingsBg }}
          >
            <span className="glossy-sheen" />
            <ChevronRight className="game-icon-shadow relative z-10 h-7 w-7" style={{ color: cozy.cream }} strokeWidth={3} />
          </button>
        </div>
      </div>

      {/* Transient flying food emojis arcing down into the shopping cart */}
      {flying.map((item) => (
        <span
          key={item.id}
          aria-hidden="true"
          className="food-fly-to-cart pointer-events-none absolute left-0 top-0 z-50 text-[46px] leading-none drop-shadow-xl"
          style={{
            left: `${item.startX}px`,
            top: `${item.startY}px`,
            '--dx': `${item.dx}px`,
            '--dy': `${item.dy}px`
          } as React.CSSProperties}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
