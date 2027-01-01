import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodItem } from '../../types/game';
import { getFoodDishKind, type StoreShelfSlotRef } from '../../utils/kitchenTray3D';

const TAG_TILTS = [-2.2, 2.1, -1.7] as const;

export interface FoodStoreShelfProps {
  stallKey: string;
  foods: FoodItem[];
  shelfIndex: 0 | 1;
  topPx: number;
  lipGapPx: number;
  level: number;
  coins: number;
  foodInventory: Record<string, number>;
  storeSlotsRef: React.MutableRefObject<Map<string, StoreShelfSlotRef>>;
  onSlotTopologyChange: () => void;
  onTapFood: (food: FoodItem, slotEl: HTMLElement | null) => void;
}

/**
 * Pure 3D-backed Food Store shelf row (ZERO 2D food icons or 2D dish SVGs!):
 * renders only transparent click hitboxes aligned with `FoodStoreCanvas3D`'s 3D dishes/foods,
 * soft shelf contact shadows, subtle `xN` owned badges, and tilted taped paper price tags.
 */
export function FoodStoreShelf({
  stallKey,
  foods,
  shelfIndex,
  topPx,
  lipGapPx,
  level,
  coins,
  foodInventory,
  storeSlotsRef,
  onSlotTopologyChange,
  onTapFood
}: FoodStoreShelfProps) {
  const cozy = THEME_CONFIG.cozyPalette;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-start justify-evenly px-3"
      style={{ top: `${topPx - 92}px` }}
    >
      {foods.map((food, idx) => {
        const qty = foodInventory[food.id] ?? 0;
        const reqLv = getFoodRequiredLevel(food.id);
        const isLocked = level < reqLv;
        const canAfford = !isLocked && coins >= food.price;
        const tiltDeg = TAG_TILTS[(idx + shelfIndex) % TAG_TILTS.length];
        const slotKey = `${stallKey}-${shelfIndex}-${food.id}`;
        const dishKind = getFoodDishKind(food.id, idx + shelfIndex);

        return (
          <StoreShelfHitSlot
            key={food.id}
            slotKey={slotKey}
            food={food}
            dishKind={dishKind}
            qty={qty}
            reqLv={reqLv}
            isLocked={isLocked}
            canAfford={canAfford}
            tiltDeg={tiltDeg}
            lipGapPx={lipGapPx}
            cocoaDeep={cozy.cocoaDeep}
            storeSlotsRef={storeSlotsRef}
            onSlotTopologyChange={onSlotTopologyChange}
            onTapFood={onTapFood}
          />
        );
      })}
    </div>
  );
}

interface StoreShelfHitSlotProps {
  slotKey: string;
  food: FoodItem;
  dishKind: ReturnType<typeof getFoodDishKind>;
  qty: number;
  reqLv: number;
  isLocked: boolean;
  canAfford: boolean;
  tiltDeg: number;
  lipGapPx: number;
  cocoaDeep: string;
  storeSlotsRef: React.MutableRefObject<Map<string, StoreShelfSlotRef>>;
  onSlotTopologyChange: () => void;
  onTapFood: (food: FoodItem, slotEl: HTMLElement | null) => void;
}

function StoreShelfHitSlot({
  slotKey, food, dishKind, qty, reqLv, isLocked, canAfford, tiltDeg, lipGapPx, cocoaDeep,
  storeSlotsRef, onSlotTopologyChange, onTapFood
}: StoreShelfHitSlotProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    storeSlotsRef.current.set(slotKey, {
      key: slotKey,
      foodId: food.id,
      glbPath: food.glbPath ?? null,
      glbScale: food.glbScale ?? 1,
      dishKind,
      isLocked,
      slotEl: slotRef.current,
      buttonEl: btnRef.current
    });
    onSlotTopologyChange();
    return () => {
      storeSlotsRef.current.delete(slotKey);
      onSlotTopologyChange();
    };
  }, [dishKind, food.glbPath, food.glbScale, food.id, isLocked, onSlotTopologyChange, slotKey, storeSlotsRef]);

  useEffect(() => {
    const s = storeSlotsRef.current.get(slotKey);
    if (!s) return;
    s.isLocked = isLocked;
    s.slotEl = slotRef.current;
    s.buttonEl = btnRef.current;
  });

  return (
    <motion.button
      ref={btnRef}
      type="button"
      disabled={isLocked}
      whileTap={isLocked ? undefined : { scale: 0.92, y: 2 }}
      whileHover={isLocked ? undefined : { y: -2 }}
      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
      onClick={() => {
        if (isLocked) return;
        onTapFood(food, slotRef.current);
      }}
      aria-label={isLocked ? `${food.name} locked until level ${reqLv}` : `Buy ${food.name} for ₱${food.price}`}
      className={`pointer-events-auto relative flex flex-col items-center bg-transparent focus:outline-none ${
        isLocked ? 'cursor-not-allowed' : canAfford ? 'cursor-pointer' : 'cursor-pointer opacity-90'
      }`}
    >
      {/* Transparent 3D dish/food anchor + soft shelf contact shadow + xN badge */}
      <div
        ref={slotRef}
        data-store-slot="true"
        className="relative flex h-[92px] w-[96px] flex-col items-center justify-end"
      >
        <span
          aria-hidden="true"
          className="absolute bottom-[-3px] left-1/2 h-[9px] w-[78px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(64,30,6,0.44) 0%, rgba(64,30,6,0) 76%)' }}
        />
        {qty > 0 && !isLocked && (
          <span
            className="absolute right-[2px] top-[4px] z-30 rounded-full border border-[#FFF7E8]/90 px-1.5 py-[2px] text-[10px] font-extrabold leading-none tabular-nums text-white shadow-[0_2px_4px_rgba(48,22,4,0.4)]"
            style={{ backgroundColor: '#5B3D2C' }}
          >
            x{qty}
          </span>
        )}
      </div>

      {/* Tilted taped real paper price tag hanging below the painted wooden shelf lip */}
      <div
        className="relative flex flex-col items-center"
        style={{ marginTop: `${Math.max(12, lipGapPx)}px` }}
      >
        <div
          className="relative flex min-w-[68px] items-center justify-center rounded-[5px] border-[1.5px] px-2.5 py-[4px]"
          style={{
            transform: `rotate(${tiltDeg}deg)`,
            background: isLocked
              ? 'linear-gradient(180deg, #EFE6D9 0%, #DFD1BD 100%)'
              : canAfford
                ? 'linear-gradient(180deg, #FFFDF7 0%, #F5E6CD 100%)'
                : 'linear-gradient(180deg, #F6EADB 0%, #E7D4BC 100%)',
            borderColor: isLocked ? '#9B856E' : '#B58454',
            color: isLocked ? '#67503E' : canAfford ? cocoaDeep : '#846249',
            boxShadow:
              '0 4px 7px rgba(50, 24, 6, 0.36), inset 0 -2px 0 rgba(168, 126, 82, 0.25), inset 0 1px 0 rgba(255,255,255,0.9)'
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[7px] left-[7px] h-[11px] w-[10px] rounded-[1px] border border-white/60"
            style={{
              transform: 'rotate(-8deg)',
              background: 'linear-gradient(180deg, rgba(255,252,240,0.82) 0%, rgba(238,225,198,0.68) 100%)',
              boxShadow: '0 1px 2px rgba(60,30,8,0.2)'
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[7px] right-[7px] h-[11px] w-[10px] rounded-[1px] border border-white/60"
            style={{
              transform: 'rotate(7deg)',
              background: 'linear-gradient(180deg, rgba(255,252,240,0.82) 0%, rgba(238,225,198,0.68) 100%)',
              boxShadow: '0 1px 2px rgba(60,30,8,0.2)'
            }}
          />
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-[14px] font-extrabold leading-none tabular-nums">
            {isLocked ? (
              <>
                <Lock className="h-3 w-3 shrink-0" strokeWidth={2.8} />
                <span>Lv.{reqLv}</span>
              </>
            ) : (
              `₱${food.price.toLocaleString()}`
            )}
          </span>
        </div>
      </div>
    </motion.button>
  );
}
