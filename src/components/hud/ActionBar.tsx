import { useEffect, useRef, useState } from 'react';
import { Gamepad2, Lock, Moon } from 'lucide-react';
import { getGameUnlockLevel, isGameUnlocked } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { useStatFeedback } from '../../hooks/useStatFeedback';
import type { ActiveRoom, PetNeeds, SyncStatus } from '../../types/game';
import { LiquidNavButton } from './LiquidNavButton';
import { ArmchairIcon, ForkSpoonIcon, HappyFaceIcon, ToiletIcon } from './NavIcons';

interface ActionBarProps {
  level: number;
  activeRoom: ActiveRoom;
  isDecorateOpen: boolean;
  needs: PetNeeds;
  syncStatus?: SyncStatus;
  onOpenDecorate: () => void;
  onOpenArcade: () => void;
  onSelectRoom: (room: ActiveRoom) => void;
}

const LONG_PRESS_MS = 380;

/**
 * Floating 5-button bottom navigation (Furniture Decorate + 4 semantic liquid-fill rooms).
 * Main House reveals the Arcade button above it on PC hover (seamless bridge) or touch long-press (~380ms).
 */
export function ActionBar({
  level, activeRoom, isDecorateOpen, needs, syncStatus = 'local', onOpenDecorate, onOpenArcade, onSelectRoom
}: ActionBarProps) {
  const gameUnlockLv = getGameUnlockLevel();
  const gameUnlocked = isGameUnlocked(level);
  const feedback = useStatFeedback(needs, syncStatus);
  const [showArcadeBtn, setShowArcadeBtn] = useState(false);
  const [pinnedByTouch, setPinnedByTouch] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) { window.clearTimeout(holdTimerRef.current); holdTimerRef.current = null; }
    holdStartRef.current = null;
  };
  useEffect(() => clearHoldTimer, []);
  const closeMenu = () => { setShowArcadeBtn(false); setPinnedByTouch(false); };
  const handleHousePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    longPressedRef.current = false; clearHoldTimer();
    holdStartRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null; longPressedRef.current = true;
      setShowArcadeBtn(true); setPinnedByTouch(true); navigator.vibrate?.(18);
    }, LONG_PRESS_MS);
  };
  const handleHousePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdStartRef.current) return;
    if (Math.hypot(e.clientX - holdStartRef.current.x, e.clientY - holdStartRef.current.y) > 12) clearHoldTimer();
  };
  const handleRoomSelect = (room: ActiveRoom) => { feedback.notifyRoomTap(room, activeRoom === room && !isDecorateOpen); closeMenu(); onSelectRoom(room); };
  const handleHouseClick = () => { if (longPressedRef.current) { longPressedRef.current = false; return; } handleRoomSelect('house'); };

  return (
    <>
      {showArcadeBtn && pinnedByTouch && (
        <div className="absolute inset-0 z-10" aria-hidden="true" onClick={closeMenu} />
      )}
      <nav
        aria-label="Room and care navigation"
        className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-3 sm:px-4"
      >
        <div className="pointer-events-auto flex w-full items-center justify-between">
          <LiquidNavButton
            label="Furniture"
            solidBackground={g.shopBg}
            isActive={isDecorateOpen}
            onClick={() => { closeMenu(); onOpenDecorate(); }}
            icon={<ArmchairIcon color={g.shopIcon} />}
          />

          {/* Seamless hover wrapper + touch long-press reveal for Arcade Hub */}
          <div
            className="relative flex flex-col items-center"
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setShowArcadeBtn(true); setPinnedByTouch(false); } }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeMenu(); }}
          >
            {/* Invisible pb-2.5 bridge keeps hover alive moving cursor upward */}
            <div
              className={`absolute bottom-full left-1/2 z-30 -translate-x-1/2 pb-2.5 transition-all duration-200 ease-out ${
                showArcadeBtn ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-75 opacity-0'
              }`}
              aria-hidden={!showArcadeBtn}
            >
              <button
                type="button" disabled={!gameUnlocked} tabIndex={showArcadeBtn && gameUnlocked ? 0 : -1}
                aria-label={gameUnlocked ? 'Open Arcade Games' : `Arcade Games locked until level ${gameUnlockLv}`}
                onClick={() => { if (!gameUnlocked) return; closeMenu(); onOpenArcade(); }}
                className={`glossy-circle relative flex h-[50px] w-[50px] flex-col items-center justify-center ${
                  gameUnlocked ? 'hover:brightness-105' : 'cursor-not-allowed opacity-90'
                }`}
                style={{ background: gameUnlocked ? g.miniGameBg : 'linear-gradient(180deg, #B8A99A 0%, #8E7D6E 65%, #6A5B4E 100%)' }}
              >
                <span className="glossy-sheen" />
                {gameUnlocked ? (
                  <Gamepad2 className="game-icon-shadow relative z-10 h-[25px] w-[25px]" style={{ color: cozy.cream }} strokeWidth={2.3} />
                ) : (
                  <div className="relative z-10 flex flex-col items-center leading-none" style={{ color: cozy.cream }}>
                    <Lock className="game-icon-shadow h-[15px] w-[15px]" strokeWidth={2.6} />
                    <span className="mt-0.5 text-[9px] font-extrabold">Lv.{gameUnlockLv}</span>
                  </div>
                )}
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
                label="Main House"
                value={feedback.displayPercent.house}
                showPercent={feedback.showPercent.house && !showArcadeBtn}
                isGlittering={feedback.isGlittering.house}
                isActive={activeRoom === 'house' && !isDecorateOpen}
                onClick={handleHouseClick}
                icon={<HappyFaceIcon faceColor={cozy.cream} strokeColor={g.happyIconStroke} />}
              />
            </div>
          </div>

          <LiquidNavButton
            label="Kitchen" value={feedback.displayPercent.kitchen}
            showPercent={feedback.showPercent.kitchen} isGlittering={feedback.isGlittering.kitchen}
            isActive={activeRoom === 'kitchen' && !isDecorateOpen}
            onClick={() => handleRoomSelect('kitchen')}
            icon={<ForkSpoonIcon color={cozy.cream} />}
          />

          <LiquidNavButton
            label="Toilet" value={feedback.displayPercent.toilet}
            showPercent={feedback.showPercent.toilet} isGlittering={feedback.isGlittering.toilet}
            isActive={activeRoom === 'toilet' && !isDecorateOpen}
            onClick={() => handleRoomSelect('toilet')}
            icon={<ToiletIcon color={cozy.cream} />}
          />

          <LiquidNavButton
            label="Bedroom" value={feedback.displayPercent.bedroom}
            showPercent={feedback.showPercent.bedroom} isGlittering={feedback.isGlittering.bedroom}
            isActive={activeRoom === 'bedroom' && !isDecorateOpen}
            onClick={() => handleRoomSelect('bedroom')}
            icon={<Moon className="h-[26px] w-[26px]" style={{ fill: cozy.cream, color: cozy.cream }} />}
          />
        </div>
      </nav>
    </>
  );
}
