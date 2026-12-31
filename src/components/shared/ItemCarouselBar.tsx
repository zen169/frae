import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ShopItem } from '../../types/game';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { AnyGameIcon } from './AnyGameIcon';

interface ItemCarouselBarProps {
  currentItem: ShopItem | null;
  emptyLabel?: string;
  emptyIcon?: string;
  slotLabel?: string;
  isOwned: boolean;
  isEquipped: boolean;
  canAfford: boolean;
  ownedActionLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onAction: () => void;
}

/**
 * Unified glossy bottom `<  Item Name | Equipped / Equip or Wear / Locked ₱ Price  >` selector bar
 * shared by Wardrobe Mode (`WardrobeOverlay`) and Decorate Mode (`DecorateOverlay`).
 */
export function ItemCarouselBar({
  currentItem,
  emptyLabel = 'None',
  emptyIcon = GAME_ICONS.sparkle,
  slotLabel,
  isOwned,
  isEquipped,
  canAfford,
  ownedActionLabel,
  onPrev,
  onNext,
  onAction
}: ItemCarouselBarProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  return (
    <div
      className="mx-auto flex max-w-[390px] items-center justify-between gap-2 rounded-[26px] border px-2.5 py-2.5 shadow-2xl backdrop-blur-md"
      style={{ backgroundColor: 'rgba(255, 249, 238, 0.94)', borderColor: hud.border, color: cozy.cocoa }}
    >
      <button
        type="button"
        aria-label="Previous item"
        onClick={onPrev}
        className="glossy-circle flex h-[44px] w-[44px] shrink-0 items-center justify-center"
        style={{ background: g.settingsBg }}
      >
        <span className="glossy-sheen" />
        <ChevronLeft className="game-icon-shadow relative z-10 h-6 w-6" style={{ color: cozy.cream }} strokeWidth={2.8} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
        {slotLabel && (
          <span
            className="text-[9px] font-extrabold uppercase tracking-wider leading-none"
            style={{ color: hud.textSecondary }}
          >
            {slotLabel}
          </span>
        )}
        <div className="flex max-w-full items-center gap-1.5 truncate text-sm font-extrabold leading-tight">
          <AnyGameIcon icon={currentItem ? currentItem.iconPath : emptyIcon} size={20} color={cozy.cocoa} />
          <span className="truncate">{currentItem ? currentItem.name : emptyLabel}</span>
        </div>
        <button
          type="button"
          disabled={isEquipped || (!isOwned && !canAfford)}
          onClick={onAction}
          className="inline-flex min-w-[112px] items-center justify-center gap-1 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-sm transition active:scale-95 disabled:opacity-75"
          style={{
            background: isEquipped ? '#DCF5E7' : isOwned ? g.settingsBg : canAfford ? g.shopBg : '#EAE0D4',
            color: isEquipped ? '#22694A' : isOwned || canAfford ? cozy.cream : hud.textSecondary
          }}
        >
          {isEquipped ? (
            <><span>Equipped</span><Check className="h-3.5 w-3.5" strokeWidth={3} /></>
          ) : isOwned ? (
            <span>{ownedActionLabel}</span>
          ) : (
            <><Lock className="h-3 w-3" strokeWidth={2.8} /><span>₱{currentItem!.price.toLocaleString()}</span></>
          )}
        </button>
      </div>

      <button
        type="button"
        aria-label="Next item"
        onClick={onNext}
        className="glossy-circle flex h-[44px] w-[44px] shrink-0 items-center justify-center"
        style={{ background: g.settingsBg }}
      >
        <span className="glossy-sheen" />
        <ChevronRight className="game-icon-shadow relative z-10 h-6 w-6" style={{ color: cozy.cream }} strokeWidth={2.8} />
      </button>
    </div>
  );
}
