import { Moon, ShoppingCart } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, PetNeeds } from '../../types/game';
import { LiquidNavButton } from './LiquidNavButton';

interface ActionBarProps {
  activeRoom: ActiveRoom;
  isShopOpen: boolean;
  needs: PetNeeds;
  onOpenShop: () => void;
  onSelectRoom: (room: ActiveRoom) => void;
}

/** Solid smiling face icon matching the casual game reference button. */
function HappyFaceIcon() {
  return (
    <svg viewBox="0 0 28 28" className="h-[29px] w-[29px]" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill="#FFFFFF" />
      <circle cx="10.1" cy="11.4" r="1.75" fill="#1F5F35" />
      <circle cx="17.9" cy="11.4" r="1.75" fill="#1F5F35" />
      <path d="M9.4 16.2 Q14 20.6 18.6 16.2" fill="none" stroke="#1F5F35" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

/** Clean solid fork & spoon silhouette for Kitchen button. */
function ForkSpoonIcon() {
  return (
    <svg viewBox="0 0 28 28" className="h-[28px] w-[28px]" fill="#FFFFFF" aria-hidden="true">
      {/* Fork */}
      <rect x="6.5" y="4" width="1.8" height="7" rx="0.9" />
      <rect x="9.6" y="4" width="1.8" height="7" rx="0.9" />
      <rect x="12.7" y="4" width="1.8" height="7" rx="0.9" />
      <path d="M6.5 9.5 H14.5 V11.4 A3.5 3.5 0 0 1 11.7 14.8 V23 A1.2 1.2 0 0 1 9.3 23 V14.8 A3.5 3.5 0 0 1 6.5 11.4 Z" />
      {/* Spoon */}
      <ellipse cx="19.5" cy="9.2" rx="3.4" ry="5.1" />
      <rect x="18.3" y="13.5" width="2.4" height="10.6" rx="1.2" />
    </svg>
  );
}

/** Crisp solid toilet silhouette for Toilet/Bath hygiene button. */
function ToiletIcon() {
  return (
    <svg viewBox="0 0 28 28" className="h-[28px] w-[28px]" fill="#FFFFFF" aria-hidden="true">
      <rect x="6.5" y="4.5" width="6.2" height="10.2" rx="1.8" />
      <rect x="12.4" y="12.6" width="10.1" height="2.4" rx="1.2" />
      <path d="M12.2 15.6 H21.6 C21.2 19.6 18.6 21.3 15.4 21.3 H12.2 Z" />
      <path d="M10.4 20.6 H16.8 L17.8 24 H8.8 Z" />
    </svg>
  );
}

/**
 * Floating 5-button bottom navigation (NO outer dock box):
 * Shop (solid purple) + House (Happiness), Kitchen (Hunger), Toilet (Hygiene), Bedroom (Energy).
 */
export function ActionBar({
  activeRoom,
  isShopOpen,
  needs,
  onOpenShop,
  onSelectRoom
}: ActionBarProps) {
  const g = THEME_CONFIG.gameHud;

  return (
    <nav
      aria-label="Room and care navigation"
      className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-3 sm:px-4"
    >
      <div className="pointer-events-auto flex w-full items-center justify-between">
        <LiquidNavButton
          label="Shop"
          solidBackground={g.shopBg}
          isActive={isShopOpen}
          onClick={onOpenShop}
          icon={
            <ShoppingCart
              className="h-[27px] w-[27px]"
              color={g.shopIcon}
              fill={g.shopIcon}
              strokeWidth={1.8}
            />
          }
        />

        <LiquidNavButton
          label="Main House"
          value={needs.happiness}
          isActive={activeRoom === 'house' && !isShopOpen}
          onClick={() => onSelectRoom('house')}
          icon={<HappyFaceIcon />}
        />

        <LiquidNavButton
          label="Kitchen"
          value={needs.hunger}
          isActive={activeRoom === 'kitchen' && !isShopOpen}
          onClick={() => onSelectRoom('kitchen')}
          icon={<ForkSpoonIcon />}
        />

        <LiquidNavButton
          label="Toilet"
          value={needs.hygiene}
          isActive={activeRoom === 'toilet' && !isShopOpen}
          onClick={() => onSelectRoom('toilet')}
          icon={<ToiletIcon />}
        />

        <LiquidNavButton
          label="Bedroom"
          value={needs.energy}
          isActive={activeRoom === 'bedroom' && !isShopOpen}
          onClick={() => onSelectRoom('bedroom')}
          icon={<Moon className="h-[26px] w-[26px] fill-white text-white" />}
        />
      </div>
    </nav>
  );
}
