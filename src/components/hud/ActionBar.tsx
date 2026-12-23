import { useEffect, useRef, useState } from 'react';
import { Gamepad2, Moon, ShoppingCart } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, PetNeeds } from '../../types/game';
import { LiquidNavButton } from './LiquidNavButton';
import { ForkSpoonIcon, HappyFaceIcon, ToiletIcon } from './NavIcons';

interface ActionBarProps {
  activeRoom: ActiveRoom;
  isShopOpen: boolean;
  needs: PetNeeds;
  onOpenShop: () => void;
  onOpenMiniGame: () => void;
  onSelectRoom: (room: ActiveRoom) => void;
}

const LONG_PRESS_MS = 380;

/**
 * Floating 5-button bottom navigation (Shop + 4 semantic liquid-fill rooms).
 * Main House reveals the Mini-Game button above it on PC hover (seamless bridge) or touch long-press (~380ms).
 */
export function ActionBar({
  activeRoom, isShopOpen, needs, onOpenShop, onOpenMiniGame, onSelectRoom
}: ActionBarProps) {
  const [showMiniGame, setShowMiniGame] = useState(false);
  const [pinnedByTouch, setPinnedByTouch] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartRef.current = null;
  };
  useEffect(() => clearHoldTimer, []);

  const closeMenu = () => { setShowMiniGame(false); setPinnedByTouch(false); };

  const handleHousePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    longPressedRef.current = false;
    clearHoldTimer();
    holdStartRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      setShowMiniGame(true);
      setPinnedByTouch(true);
      navigator.vibrate?.(18);
    }, LONG_PRESS_MS);
  };

  const handleHousePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdStartRef.current) return;
    if (Math.hypot(e.clientX - holdStartRef.current.x, e.clientY - holdStartRef.current.y) > 12) clearHoldTimer();
  };

  const handleHouseClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    closeMenu();
    onSelectRoom('house');
  };

  return (
    <>
      {showMiniGame && pinnedByTouch && (
        <div className="absolute inset-0 z-10" aria-hidden="true" onClick={closeMenu} />
      )}
      <nav
        aria-label="Room and care navigation"
        className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-3 sm:px-4"
      >
        <div className="pointer-events-auto flex w-full items-center justify-between">
          <LiquidNavButton
            label="Shop"
            solidBackground={g.shopBg}
            isActive={isShopOpen}
            onClick={() => { closeMenu(); onOpenShop(); }}
            icon={<ShoppingCart className="h-[27px] w-[27px]" style={{ color: g.shopIcon, fill: g.shopIcon }} strokeWidth={1.8} />}
          />

          {/* Seamless hover wrapper + touch long-press reveal for Mini-Game */}
          <div
            className="relative flex flex-col items-center"
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setShowMiniGame(true); setPinnedByTouch(false); } }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeMenu(); }}
          >
            {/* Invisible pb-2.5 bridge keeps hover alive moving cursor upward */}
            <div
              className={`absolute bottom-full left-1/2 -translate-x-1/2 pb-2.5 transition-all duration-200 ease-out ${
                showMiniGame ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-75 opacity-0'
              }`}
              aria-hidden={!showMiniGame}
            >
              <button
                type="button"
                tabIndex={showMiniGame ? 0 : -1}
                aria-label="Play mini-game"
                onClick={() => { closeMenu(); onOpenMiniGame(); }}
                className="glossy-circle flex h-[50px] w-[50px] items-center justify-center hover:brightness-105"
                style={{ background: g.miniGameBg }}
              >
                <span className="glossy-sheen" />
                <Gamepad2 className="game-icon-shadow relative z-10 h-[25px] w-[25px]" style={{ color: cozy.cream }} strokeWidth={2.3} />
              </button>
            </div>

            <div
              onPointerDown={handleHousePointerDown}
              onPointerMove={handleHousePointerMove}
              onPointerUp={clearHoldTimer}
              onPointerCancel={clearHoldTimer}
              onContextMenu={(e) => e.preventDefault()}
            >
              <LiquidNavButton
                label="Main House (hold or hover for Mini-Game)"
                value={needs.happiness}
                isActive={activeRoom === 'house' && !isShopOpen}
                onClick={handleHouseClick}
                icon={<HappyFaceIcon faceColor={cozy.cream} strokeColor={g.happyIconStroke} />}
              />
            </div>
          </div>

          <LiquidNavButton
            label="Kitchen"
            value={needs.hunger}
            isActive={activeRoom === 'kitchen' && !isShopOpen}
            onClick={() => { closeMenu(); onSelectRoom('kitchen'); }}
            icon={<ForkSpoonIcon color={cozy.cream} />}
          />

          <LiquidNavButton
            label="Toilet"
            value={needs.hygiene}
            isActive={activeRoom === 'toilet' && !isShopOpen}
            onClick={() => { closeMenu(); onSelectRoom('toilet'); }}
            icon={<ToiletIcon color={cozy.cream} />}
          />

          <LiquidNavButton
            label="Bedroom"
            value={needs.energy}
            isActive={activeRoom === 'bedroom' && !isShopOpen}
            onClick={() => { closeMenu(); onSelectRoom('bedroom'); }}
            icon={<Moon className="h-[26px] w-[26px]" style={{ fill: cozy.cream, color: cozy.cream }} />}
          />
        </div>
      </nav>
    </>
  );
}
