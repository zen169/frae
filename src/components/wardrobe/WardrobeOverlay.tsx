import { ArrowLeft } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';
import type { EquippedWardrobe, ShopItem, WardrobeSlot } from '../../types/game';
import { getOutfitsForSlot, outfitToShopItem } from '../../utils/outfitCatalog';
import { PesoCoin } from '../hud/PesoCoin';
import { GameIcon } from '../shared/GameIcon';
import { ItemCarouselBar } from '../shared/ItemCarouselBar';

interface WardrobeOverlayProps {
  coins: number;
  ownedItems: string[];
  equippedWardrobe: EquippedWardrobe;
  activeCategory: WardrobeSlot;
  previewItemId: string | null;
  onSelectCategory: (slot: WardrobeSlot) => void;
  onChangePreview: (itemId: string | null) => void;
  onEquipOrBuy: (item: ShopItem | null, slot: WardrobeSlot) => void;
  onClose: () => void;
}

/**
 * Talking-Tom-inspired 3D Wardrobe dressing UI:
 * - Clean top Back/Done button + ₱ pill (normal HUD stays hidden)
 * - 4 glossy circular category buttons around Freya (2 left, 2 right)
 * - Shared bottom `ItemCarouselBar` with live 3D preview
 */
export function WardrobeOverlay({
  coins, ownedItems, equippedWardrobe, activeCategory, previewItemId,
  onSelectCategory, onChangePreview, onEquipOrBuy, onClose
}: WardrobeOverlayProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  const slotItems = getOutfitsForSlot(activeCategory).map(outfitToShopItem);
  const options: (ShopItem | null)[] = [null, ...slotItems];
  const curIdx = Math.max(0, options.findIndex((o) => (o?.id ?? null) === previewItemId));
  const curItem = options[curIdx] ?? null;
  const equippedId = equippedWardrobe[activeCategory] ?? null;
  const isOwned = curItem === null || ownedItems.includes(curItem.id);
  const isEquipped = (curItem?.id ?? null) === equippedId;
  const canAfford = curItem === null || coins >= curItem.price;

  const cycle = (dir: -1 | 1) => {
    const nextIdx = (curIdx + dir + options.length) % options.length;
    onChangePreview(options[nextIdx]?.id ?? null);
  };

  const leftCats = WARDROBE_CONFIG.categories.filter((c) => c.side === 'left');
  const rightCats = WARDROBE_CONFIG.categories.filter((c) => c.side === 'right');

  const renderCategory = (cat: (typeof WARDROBE_CONFIG.categories)[number]) => {
    const active = activeCategory === cat.id;
    return (
      <button key={cat.id} type="button" aria-label={cat.label} aria-pressed={active} onClick={() => onSelectCategory(cat.id)} className="flex flex-col items-center gap-1">
        <span
          className="glossy-circle flex h-[54px] w-[54px] items-center justify-center transition-transform hover:brightness-105"
          style={{ background: `linear-gradient(180deg, #FFFDF5 0%, ${cat.tint} 100%)`, boxShadow: active ? g.activeGlow : undefined, transform: active ? 'scale(1.08)' : 'scale(1)' }}
        >
          <span className="glossy-sheen" />
          <GameIcon src={cat.iconPath} size={30} className="game-icon-shadow relative z-10" />
        </span>
        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm" style={{ backgroundColor: active ? cozy.cocoa : 'rgba(255, 249, 238, 0.92)', color: active ? cozy.cream : cozy.cocoa }}>
          {cat.label}
        </span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between">
      {/* Top bar: Done/Back + ₱ Balance */}
      <div className="safe-top flex items-center justify-between px-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Done dressing"
          className="pointer-events-auto flex h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold shadow-lg transition active:scale-95"
          style={{ background: g.noteBg, borderColor: hud.border, color: cozy.cocoa }}
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.6} />
          <span>Done</span>
        </button>

        <div className="pointer-events-auto flex items-center" aria-label={`Balance: ${coins.toLocaleString()} pesos`}>
          <div
            className="flex h-[32px] min-w-[92px] items-center justify-center rounded-full pl-3.5 pr-7"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.34), 0 4px 10px rgba(74,52,40,0.28)'
            }}
          >
            <span className="whitespace-nowrap text-[16px] font-bold leading-none tabular-nums" style={{ color: cozy.cream }}>
              {coins.toLocaleString()}
            </span>
          </div>
          <PesoCoin size="lg" className="-ml-5" />
        </div>
      </div>

      {/* Middle 4 floating circular category buttons (2 left, 2 right) framing Freya */}
      <div className="flex items-center justify-between px-3.5">
        <div className="pointer-events-auto flex flex-col gap-5">{leftCats.map(renderCategory)}</div>
        <div className="pointer-events-auto flex flex-col gap-5">{rightCats.map(renderCategory)}</div>
      </div>

      {/* Shared Bottom Item Selector Bar */}
      <div className="safe-bottom pointer-events-auto px-3 pb-3">
        <ItemCarouselBar
          currentItem={curItem}
          emptyLabel="None"
          isOwned={isOwned}
          isEquipped={isEquipped}
          canAfford={canAfford}
          ownedActionLabel="Wear"
          onPrev={() => cycle(-1)}
          onNext={() => cycle(1)}
          onAction={() => onEquipOrBuy(curItem, activeCategory)}
        />
      </div>
    </div>
  );
}
