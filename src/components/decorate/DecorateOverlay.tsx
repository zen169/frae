import { ArrowLeft } from 'lucide-react';
import { DECORATE_CONFIG } from '../../config/decorateConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom, ShopItem } from '../../types/game';
import { getDecorItemsForSlot, isDefaultDecorSelection } from '../../utils/catalogLoaders';
import { PesoCoin } from '../hud/PesoCoin';
import { ItemCarouselBar } from '../shared/ItemCarouselBar';

interface DecorateOverlayProps {
  activeRoom: ActiveRoom;
  coins: number;
  ownedItems: string[];
  equippedDecorByRoom: EquippedDecorByRoom;
  selectedSlot: string | null;
  previewItemId: string | null;
  onChangePreview: (itemId: string | null) => void;
  onEquipOrBuy: (item: ShopItem | null, slot: string) => void;
  onClose: () => void;
}

/**
 * 3D Furniture, Wallpaper & Floor Decorate Mode overlay:
 * - Reads all options dynamically from `furnitureCatalog.json` + `surfacesCatalog.json`
 * - Shows each slot's real JSON default item name & emoji (no generic blank default)
 */
export function DecorateOverlay({
  activeRoom,
  coins,
  ownedItems,
  equippedDecorByRoom,
  selectedSlot,
  previewItemId,
  onChangePreview,
  onEquipOrBuy,
  onClose
}: DecorateOverlayProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;
  const roomMeta = DECORATE_CONFIG.rooms[activeRoom];
  const activeHotspot = selectedSlot ? roomMeta.hotspots.find((h) => h.slot === selectedSlot) ?? null : null;

  const options: ShopItem[] = selectedSlot ? getDecorItemsForSlot(activeRoom, selectedSlot) : [];
  const defaultIdx = Math.max(0, options.findIndex((o) => o.isDefault));
  const curIdx = selectedSlot
    ? previewItemId === null
      ? defaultIdx
      : Math.max(0, options.findIndex((o) => o.id === previewItemId))
    : 0;
  const curItem = options[curIdx] ?? null;
  const equippedId = selectedSlot ? equippedDecorByRoom[activeRoom]?.[selectedSlot] ?? null : null;
  const isDefault = Boolean(
    curItem && selectedSlot && (curItem.isDefault || isDefaultDecorSelection(activeRoom, selectedSlot, curItem.id))
  );
  const isOwned = curItem === null || isDefault || ownedItems.includes(curItem.id);
  const isEquipped = curItem ? (isDefault ? equippedId === null : equippedId === curItem.id) : false;
  const canAfford = curItem === null || isDefault || coins >= curItem.price;

  const cycle = (dir: -1 | 1) => {
    if (options.length === 0) return;
    const nextIdx = (curIdx + dir + options.length) % options.length;
    const nextItem = options[nextIdx];
    onChangePreview(nextItem && !nextItem.isDefault ? nextItem.id : null);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between">
      {/* Top bar: Done + Room Decor title + ₱ Balance */}
      <div className="safe-top flex items-center justify-between gap-2 px-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Done decorating"
          className="pointer-events-auto flex h-[40px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-bold shadow-lg transition active:scale-95"
          style={{ background: g.noteBg, borderColor: hud.border, color: cozy.cocoa }}
        >
          <ArrowLeft className="h-[16px] w-[16px]" strokeWidth={2.6} />
          <span>Done</span>
        </button>

        <div
          className="flex h-[34px] min-w-0 items-center justify-center rounded-full border px-3 shadow-md backdrop-blur-md"
          style={{ backgroundColor: 'rgba(255, 249, 238, 0.92)', borderColor: hud.border, color: cozy.cocoa }}
        >
          <span className="truncate text-[12px] font-extrabold leading-none">{roomMeta.title}</span>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center" aria-label={`Balance: ${coins.toLocaleString()} pesos`}>
          <div
            className="flex h-[30px] min-w-[76px] items-center justify-center rounded-full pl-3 pr-6"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.34), 0 4px 10px rgba(74,52,40,0.28)'
            }}
          >
            <span className="whitespace-nowrap text-[14px] font-bold leading-none tabular-nums" style={{ color: cozy.cream }}>
              {coins.toLocaleString()}
            </span>
          </div>
          <PesoCoin size="md" className="-ml-5" />
        </div>
      </div>

      {/* Bottom: shared carousel when a pin is selected */}
      {selectedSlot && options.length > 0 && (
        <div className="safe-bottom pointer-events-auto px-3 pb-3">
          <ItemCarouselBar
            currentItem={curItem}
            emptyLabel="Default"
            slotLabel={activeHotspot?.label}
            isOwned={isOwned}
            isEquipped={isEquipped}
            canAfford={canAfford}
            ownedActionLabel="Equip"
            onPrev={() => cycle(-1)}
            onNext={() => cycle(1)}
            onAction={() => onEquipOrBuy(curItem, selectedSlot)}
          />
        </div>
      )}
    </div>
  );
}
