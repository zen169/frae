import {
  Droplets,
  Gamepad2,
  Heart,
  Moon,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon
} from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActionBarItem, ActionId } from '../../types/game';

const ACTION_ICONS: Record<ActionId, LucideIcon> = {
  feed: UtensilsCrossed,
  pet: Heart,
  bath: Droplets,
  sleep: Moon,
  shop: ShoppingBag,
  play: Gamepad2
};

interface ActionBarProps {
  activeAction?: ActionId | null;
  onSelectAction: (item: ActionBarItem) => void;
}

export function ActionBar({ activeAction, onSelectAction }: ActionBarProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <nav
      aria-label="Pet actions"
      className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 px-2.5"
    >
      <div
        className="pointer-events-auto grid grid-cols-6 gap-1.5 rounded-3xl border p-2 shadow-lg backdrop-blur-md"
        style={{ backgroundColor: hud.surface, borderColor: hud.border }}
      >
        {GAME_CONFIG.actionBarItems.map((item) => {
          const Icon = ACTION_ICONS[item.id];
          const isActive = activeAction === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectAction(item)}
              className="flex flex-col items-center gap-1 rounded-2xl py-1.5 transition hover:brightness-95 active:scale-90"
              style={{
                color: hud.textPrimary,
                backgroundColor: isActive ? 'rgba(255, 255, 255, 0.72)' : 'transparent'
              }}
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm ${isActive ? 'ring-2 ring-amber-400' : ''}`}
                style={{ backgroundColor: item.accentBg, color: item.accentText }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.4} />
              </span>
              <span className="text-[10px] font-extrabold leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

