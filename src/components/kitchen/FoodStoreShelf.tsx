import { useId } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodItem } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';

type DisplayKind = 'bowl' | 'plate' | 'crate' | 'pedestal';

const DISPLAY_BY_FOOD: Record<string, DisplayKind> = {
  salmon: 'plate',
  steak: 'plate',
  fried_chicken: 'bowl',
  shrimp: 'plate',
  meatball: 'bowl',
  banana: 'crate',
  strawberry: 'bowl',
  watermelon: 'plate',
  blueberry: 'bowl',
  carrot: 'crate',
  bone: 'crate',
  star_biscuit: 'pedestal',
  pretzel: 'plate',
  heart_biscuit: 'pedestal',
  doggy_donut: 'pedestal'
};

const FALLBACK_DISPLAYS: readonly DisplayKind[] = ['bowl', 'plate', 'crate'];
const TAG_TILTS = [-2.2, 2.1, -1.7] as const;

export interface FoodStoreShelfProps {
  foods: FoodItem[];
  shelfIndex: 0 | 1;
  topPx: number;
  lipGapPx: number;
  level: number;
  coins: number;
  foodInventory: Record<string, number>;
  onTapFood: (food: FoodItem, iconEl: HTMLElement | null) => void;
}

function getDisplayKind(foodId: string, idx: number): DisplayKind {
  return DISPLAY_BY_FOOD[foodId] ?? FALLBACK_DISPLAYS[idx % FALLBACK_DISPLAYS.length];
}

/** 3D-shaded ceramic bowl, plate, wooden crate, or pedestal cradling a food icon cleanly on the stall ledge. */
function FoodDisplay({ food, kind, isLocked }: { food: FoodItem; kind: DisplayKind; isLocked: boolean }) {
  const uid = useId().replace(/:/g, '');
  const lockedCls = isLocked ? 'grayscale-[42%] opacity-75' : '';

  if (kind === 'crate') {
    const gradId = `crate-${uid}`;
    return (
      <div className="relative flex h-[92px] w-[96px] flex-col items-center justify-end">
        {/* Soft contact shadow on painted wood shelf */}
        <span
          aria-hidden="true"
          className="absolute bottom-[-3px] left-1/2 h-[9px] w-[86px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(64,30,6,0.44) 0%, rgba(64,30,6,0) 76%)' }}
        />
        {/* Crate dark wood back & inner wall */}
        <div
          aria-hidden="true"
          className="absolute bottom-[4px] left-1/2 z-0 h-[28px] w-[82px] -translate-x-1/2 rounded-[3px] border border-[#6E4422]"
          style={{ background: 'linear-gradient(180deg, #8F5C30 0%, #68401E 100%)' }}
        />
        {/* Food tucked inside the crate */}
        <span
          data-food-icon="true"
          className={`relative z-10 mb-[15px] flex items-end justify-center drop-shadow-[0_4px_5px_rgba(48,22,4,0.3)] ${lockedCls}`}
          aria-hidden="true"
        >
          <GameIcon src={food.iconPath} size={62} />
        </span>
        {/* Front slatted wooden crate */}
        <svg viewBox="0 0 92 32" className="pointer-events-none absolute bottom-[2px] left-1/2 z-20 h-[29px] w-[84px] -translate-x-1/2 drop-shadow-[0_2px_2px_rgba(52,24,4,0.32)]" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DDA268" />
              <stop offset="55%" stopColor="#BD7E43" />
              <stop offset="100%" stopColor="#8F5727" />
            </linearGradient>
          </defs>
          {/* Corner posts */}
          <rect x="3" y="2" width="7" height="29" rx="1.5" fill="#9A612E" stroke="#5E3616" strokeWidth="1.2" />
          <rect x="82" y="2" width="7" height="29" rx="1.5" fill="#9A612E" stroke="#5E3616" strokeWidth="1.2" />
          {/* Slats with subtle wood grain gaps */}
          <rect x="1" y="2" width="90" height="8" rx="1.5" fill={`url(#${gradId})`} stroke="#5E3616" strokeWidth="1.2" />
          <rect x="1" y="13" width="90" height="8" rx="1.5" fill={`url(#${gradId})`} stroke="#5E3616" strokeWidth="1.2" />
          <rect x="1" y="23" width="90" height="8" rx="1.5" fill={`url(#${gradId})`} stroke="#5E3616" strokeWidth="1.2" />
          <line x1="4" y1="4" x2="88" y2="4" stroke="rgba(255,232,194,0.52)" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="4" y1="15" x2="88" y2="15" stroke="rgba(255,232,194,0.42)" strokeWidth="1" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === 'bowl') {
    const gradId = `bowl-${uid}`;
    return (
      <div className="relative flex h-[92px] w-[96px] flex-col items-center justify-end">
        <span
          aria-hidden="true"
          className="absolute bottom-[-3px] left-1/2 h-[9px] w-[72px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(64,30,6,0.46) 0%, rgba(64,30,6,0) 76%)' }}
        />
        {/* Inner concave back rim */}
        <span
          aria-hidden="true"
          className="absolute bottom-[19px] left-1/2 z-0 h-[14px] w-[74px] -translate-x-1/2 rounded-[50%] border border-[#B99672]"
          style={{ background: 'radial-gradient(ellipse at 50% 60%, #BBA083 0%, #DFCBB2 68%, #FFFBF4 100%)' }}
        />
        {/* Food nested into the bowl */}
        <span
          data-food-icon="true"
          className={`relative z-10 mb-[15px] flex items-end justify-center drop-shadow-[0_4px_4px_rgba(64,32,8,0.28)] ${lockedCls}`}
          aria-hidden="true"
        >
          <GameIcon src={food.iconPath} size={62} />
        </span>
        {/* Front 3D-shaded ceramic bowl body */}
        <svg viewBox="0 0 86 30" className="pointer-events-none absolute bottom-[1px] left-1/2 z-20 h-[27px] w-[78px] -translate-x-1/2 drop-shadow-[0_3px_2px_rgba(62,30,6,0.3)]" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#D6C0A6" />
              <stop offset="28%" stopColor="#FFFDF8" />
              <stop offset="72%" stopColor="#F4E6D3" />
              <stop offset="100%" stopColor="#BFA181" />
            </linearGradient>
          </defs>
          <path d="M18 26 Q43 30 68 26 L65 29 Q43 31 21 29 Z" fill="#A98562" />
          <path d="M5 4 Q43 13 81 4 C80 19 68 27 43 27 C18 27 6 19 5 4 Z" fill={`url(#${gradId})`} stroke="#8F6B4B" strokeWidth="1.4" />
          {/* Cozy terracotta stripe band */}
          <path d="M9 12 Q43 20 77 12 L75 16 Q43 24 11 16 Z" fill="#D98365" opacity="0.88" />
          {/* Glossy front rim highlight */}
          <path d="M7 4 Q43 12 79 4" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" opacity="0.85" />
          <ellipse cx="26" cy="14" rx="8" ry="2.2" fill="rgba(255,255,255,0.45)" transform="rotate(14 26 14)" />
        </svg>
      </div>
    );
  }

  if (kind === 'pedestal') {
    const gradId = `ped-${uid}`;
    return (
      <div className="relative flex h-[92px] w-[96px] flex-col items-center justify-end">
        <span
          aria-hidden="true"
          className="absolute bottom-[-3px] left-1/2 h-[8px] w-[58px] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(64,30,6,0.46) 0%, rgba(64,30,6,0) 76%)' }}
        />
        {/* Cake stand / ceramic pedestal */}
        <svg viewBox="0 0 88 28" className="pointer-events-none absolute bottom-[0px] left-1/2 z-0 h-[26px] w-[82px] -translate-x-1/2 drop-shadow-[0_2px_2px_rgba(62,30,6,0.28)]" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#CBB59B" />
              <stop offset="40%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#BCA183" />
            </linearGradient>
          </defs>
          <ellipse cx="44" cy="24" rx="22" ry="3.6" fill={`url(#${gradId})`} stroke="#8F6E4E" strokeWidth="1.2" />
          <path d="M38 11 L34 23 Q44 25 54 23 L50 11 Z" fill={`url(#${gradId})`} stroke="#8F6E4E" strokeWidth="1.1" />
          <ellipse cx="44" cy="9" rx="39" ry="6.5" fill="#F2E4D1" stroke="#8F6E4E" strokeWidth="1.2" />
          <ellipse cx="44" cy="7.5" rx="38" ry="5.5" fill="#FFFDF8" />
        </svg>
        {/* Food perched cleanly on top of the stand */}
        <span
          data-food-icon="true"
          className={`relative z-10 mb-[18px] flex items-end justify-center drop-shadow-[0_5px_4px_rgba(74,42,14,0.24)] ${lockedCls}`}
          aria-hidden="true"
        >
          <GameIcon src={food.iconPath} size={62} />
        </span>
      </div>
    );
  }

  // `plate`: warm ceramic platter with soft recessed center
  return (
    <div className="relative flex h-[92px] w-[96px] flex-col items-center justify-end">
      <span
        aria-hidden="true"
        className="absolute bottom-[-3px] left-1/2 h-[9px] w-[82px] -translate-x-1/2 rounded-[50%]"
        style={{ background: 'radial-gradient(ellipse at center, rgba(64,30,6,0.46) 0%, rgba(64,30,6,0) 76%)' }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-[1px] left-1/2 z-0 h-[19px] w-[86px] -translate-x-1/2 rounded-[50%] border border-[#9E7C5B]"
        style={{
          background: 'radial-gradient(ellipse at 50% 34%, #FFFFFF 0%, #FAF1E3 64%, #D9C2A5 100%)',
          boxShadow: 'inset 0 -3px 3px rgba(138, 96, 56, 0.28), inset 0 2px 3px rgba(255,255,255,0.9)'
        }}
      />
      <span
        data-food-icon="true"
        className={`relative z-10 mb-[8px] flex items-end justify-center drop-shadow-[0_5px_4px_rgba(70,36,10,0.26)] ${lockedCls}`}
        aria-hidden="true"
      >
        <GameIcon src={food.iconPath} size={64} />
      </span>
    </div>
  );
}

/**
 * Single market-stall shelf row positioned directly over `store_bg.png`:
 * food displays anchor cleanly onto the painted shelf ledge (`topPx`),
 * while tilted taped paper price tags hang just beneath the wooden front lip (`lipGapPx`).
 */
export function FoodStoreShelf({
  foods,
  shelfIndex,
  topPx,
  lipGapPx,
  level,
  coins,
  foodInventory,
  onTapFood
}: FoodStoreShelfProps) {
  const cozy = THEME_CONFIG.cozyPalette;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-10 flex items-start justify-evenly px-3"
      style={{ top: `${topPx - 92}px` }}
    >
      {foods.map((food, idx) => {
        const qty = foodInventory[food.id] ?? 0;
        const reqLv = getFoodRequiredLevel(food.id);
        const isLocked = level < reqLv;
        const canAfford = !isLocked && coins >= food.price;
        const tiltDeg = TAG_TILTS[(idx + shelfIndex) % TAG_TILTS.length];
        const displayKind = getDisplayKind(food.id, idx + shelfIndex);

        return (
          <motion.button
            key={food.id}
            type="button"
            disabled={isLocked}
            whileTap={isLocked ? undefined : { scale: 0.92, y: 2 }}
            whileHover={isLocked ? undefined : { y: -2 }}
            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
            onClick={(e) => {
              if (isLocked) return;
              const iconEl = e.currentTarget.querySelector<HTMLElement>('[data-food-icon="true"]');
              onTapFood(food, iconEl);
            }}
            aria-label={isLocked ? `${food.name} locked until level ${reqLv}` : `Buy ${food.name} for ₱${food.price}`}
            className={`pointer-events-auto relative flex flex-col items-center focus:outline-none ${
              isLocked ? 'cursor-not-allowed' : canAfford ? 'cursor-pointer' : 'cursor-pointer opacity-90'
            }`}
          >
            <div className="relative flex flex-col items-center">
              {qty > 0 && !isLocked && (
                <span
                  className="absolute right-[2px] top-[4px] z-30 rounded-full border border-[#FFF7E8]/90 px-1.5 py-[2px] text-[10px] font-extrabold leading-none text-white shadow-[0_2px_4px_rgba(48,22,4,0.4)]"
                  style={{ backgroundColor: '#5B3D2C' }}
                >
                  x{qty}
                </span>
              )}
              <FoodDisplay food={food} kind={displayKind} isLocked={isLocked} />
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
                  color: isLocked ? '#67503E' : canAfford ? cozy.cocoaDeep : '#846249',
                  boxShadow:
                    '0 4px 7px rgba(50, 24, 6, 0.36), inset 0 -2px 0 rgba(168, 126, 82, 0.25), inset 0 1px 0 rgba(255,255,255,0.9)'
                }}
              >
                {/* Tiny translucent masking tape tabs pinned across top corners */}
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
      })}
    </div>
  );
}
