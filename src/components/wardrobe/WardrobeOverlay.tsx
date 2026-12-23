import { ArrowLeft, Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { SHOP_ITEMS } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { WARDROBE_CONFIG } from '../../config/wardrobeConfig';
import type { EquippedWardrobe, ShopItem, WardrobeSlot } from '../../types/game';
import { PesoCoin } from '../hud/PesoCoin';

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
 * - Bottom `<` Item Name + Equipped / Wear / 🔒 ₱ Price `>` live-preview selector bar
 */
export function WardrobeOverlay({
  coins, ownedItems, equippedWardrobe, activeCategory, previewItemId,
  onSelectCategory, onChangePreview, onEquipOrBuy, onClose
}: WardrobeOverlayProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  const slotItems = SHOP_ITEMS.filter((i) => i.category === 'clothing' && i.slot === activeCategory);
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
          <span className="game-icon-shadow relative z-10 text-[24px] leading-none" aria-hidden="true">{cat.emoji}</span>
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

      {/* Bottom Item Selector Bar: <  Item Name + Action Pill  > */}
      <div className="safe-bottom pointer-events-auto px-3 pb-3">
        <div
          className="mx-auto flex max-w-[390px] items-center justify-between gap-2 rounded-[26px] border px-2.5 py-2.5 shadow-2xl backdrop-blur-md"
          style={{ backgroundColor: 'rgba(255, 249, 238, 0.94)', borderColor: hud.border, color: cozy.cocoa }}
        >
          <button type="button" aria-label="Previous item" onClick={() => cycle(-1)} className="glossy-circle flex h-[44px] w-[44px] shrink-0 items-center justify-center" style={{ background: g.settingsBg }}>
            <span className="glossy-sheen" />
            <ChevronLeft className="game-icon-shadow relative z-10 h-6 w-6" style={{ color: cozy.cream }} strokeWidth={2.8} />
          </button>

          <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
            <div className="flex max-w-full items-center gap-1.5 truncate text-sm font-extrabold">
              <span aria-hidden="true">{curItem ? curItem.emoji : '\u2728'}</span>
              <span className="truncate">{curItem ? curItem.name : 'None'}</span>
            </div>
            <button
              type="button" disabled={isEquipped || (!isOwned && !canAfford)} onClick={() => onEquipOrBuy(curItem, activeCategory)}
              className="inline-flex min-w-[112px] items-center justify-center gap-1 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-sm transition active:scale-95 disabled:opacity-75"
              style={{ background: isEquipped ? '#DCF5E7' : isOwned ? g.settingsBg : canAfford ? g.shopBg : '#EAE0D4', color: isEquipped ? '#22694A' : isOwned || canAfford ? cozy.cream : hud.textSecondary }}
            >
              {isEquipped ? <><span>Equipped</span><Check className="h-3.5 w-3.5" strokeWidth={3} /></>
                : isOwned ? <span>Wear</span>
                : <><Lock className="h-3 w-3" strokeWidth={2.8} /><span>₱{curItem!.price.toLocaleString()}</span></>}
            </button>
          </div>

          <button type="button" aria-label="Next item" onClick={() => cycle(1)} className="glossy-circle flex h-[44px] w-[44px] shrink-0 items-center justify-center" style={{ background: g.settingsBg }}>
            <span className="glossy-sheen" />
            <ChevronRight className="game-icon-shadow relative z-10 h-6 w-6" style={{ color: cozy.cream }} strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </div>
  );
}
