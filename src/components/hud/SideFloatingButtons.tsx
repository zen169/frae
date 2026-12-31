import { useEffect, useRef, useState } from 'react';
import { FileText, Heart } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { AffectionType, FreyaPose, PoseCommand } from '../../types/game';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { GameIcon } from '../shared/GameIcon';
import { PoseCommandButton } from './PoseCommandButton';

interface SideFloatingButtonsProps {
  level: number;
  hasUnreadNote: boolean;
  commandedPose: FreyaPose | null;
  onOpenNote: () => void;
  onSendAffection: (type: AffectionType) => void;
  onCommandPose: (cmd: PoseCommand) => void;
}

const LONG_PRESS_MS = 380;

const AFFECTION_OPTIONS: readonly { type: AffectionType; label: string; iconPath: string; bg: string }[] = [
  { type: 'kiss', label: 'Kiss', iconPath: GAME_ICONS.kiss, bg: 'linear-gradient(180deg, #F8A5B8 0%, #E56A87 58%, #BC4462 100%)' },
  { type: 'hug', label: 'Hug', iconPath: GAME_ICONS.hug, bg: 'linear-gradient(180deg, #F8CA86 0%, #E89D4A 58%, #BD6F24 100%)' }
];

/**
 * Floating side controls positioned above the bottom nav (never overlapping Freya):
 * - Bottom-left: Sticky Note
 * - Bottom-right stack: Chat Bubble Pose Commands button cleanly above the Heart button
 *   (Kiss & Hug pop to the left on hover / long-press so menus never collide).
 */
export function SideFloatingButtons({
  level,
  hasUnreadNote,
  commandedPose,
  onOpenNote,
  onSendAffection,
  onCommandPose
}: SideFloatingButtonsProps) {
  const [showAffectionMenu, setShowAffectionMenu] = useState(false);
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
  const closeMenu = () => { setShowAffectionMenu(false); setPinnedByTouch(false); };
  const handleSend = (type: AffectionType) => { closeMenu(); onSendAffection(type); };

  const handleHeartPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') return;
    longPressedRef.current = false;
    clearHoldTimer();
    holdStartRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      longPressedRef.current = true;
      setShowAffectionMenu(true);
      setPinnedByTouch(true);
      navigator.vibrate?.(18);
    }, LONG_PRESS_MS);
  };

  const handleHeartPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!holdStartRef.current) return;
    if (Math.hypot(e.clientX - holdStartRef.current.x, e.clientY - holdStartRef.current.y) > 12) clearHoldTimer();
  };

  const handleHeartClick = () => {
    if (longPressedRef.current) { longPressedRef.current = false; return; }
    handleSend('kiss');
  };

  return (
    <>
      {showAffectionMenu && pinnedByTouch && (
        <div className="absolute inset-0 z-10" aria-hidden="true" onClick={closeMenu} />
      )}

      {/* Bottom-Left: Sticky Note */}
      <div className="safe-bottom pointer-events-auto absolute bottom-[86px] left-3 z-20 flex flex-col items-center">
        <button
          type="button"
          onClick={onOpenNote}
          aria-label="Open sticky note"
          className="relative flex h-[48px] w-[48px] items-center justify-center"
        >
          <span className="glossy-circle flex h-full w-full items-center justify-center hover:brightness-105" style={{ background: g.noteBg }}>
            <span className="glossy-sheen" />
            <FileText className="relative z-10 h-[22px] w-[22px]" style={{ color: g.noteIcon }} strokeWidth={2.4} />
          </span>
          {hasUnreadNote && <span className="absolute right-0 top-0 z-20 h-[12px] w-[12px] rounded-full border border-white/85 shadow-sm" style={{ backgroundColor: g.unreadDot }} />}
        </button>
      </div>

      {/* Bottom-Right Stack: Chat Bubble Pose Commands cleanly above Heart */}
      <div className="safe-bottom pointer-events-auto absolute bottom-[86px] right-3 z-20 flex flex-col items-center gap-2.5">
        <PoseCommandButton
          level={level}
          commandedPose={commandedPose}
          onCommandPose={onCommandPose}
          onMenuOpenChange={(isOpen) => { if (isOpen) closeMenu(); }}
        />

        <div
          className="relative flex flex-col items-center"
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setShowAffectionMenu(true); setPinnedByTouch(false); } }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeMenu(); }}
        >
          {/* Pops horizontally left so it never collides with Chat Bubble above Heart */}
          <div
            role="menu"
            aria-label="Choose affection"
            aria-hidden={!showAffectionMenu}
            className={`absolute bottom-0 right-full flex flex-row-reverse items-center gap-2 pr-2.5 transition-all duration-200 ease-out ${
              showAffectionMenu
                ? 'pointer-events-auto translate-x-0 scale-100 opacity-100'
                : 'pointer-events-none translate-x-3 scale-75 opacity-0'
            }`}
          >
            {AFFECTION_OPTIONS.map((opt, idx) => (
              <button
                key={opt.type}
                type="button"
                role="menuitem"
                tabIndex={showAffectionMenu ? 0 : -1}
                aria-label={`Send ${opt.label}`}
                onClick={() => handleSend(opt.type)}
                className="flex flex-col items-center gap-1 transition-transform duration-200 hover:scale-105"
                style={{ transitionDelay: showAffectionMenu ? `${idx * 40}ms` : '0ms' }}
              >
                <span className="glossy-circle flex h-[44px] w-[44px] items-center justify-center hover:brightness-105" style={{ background: opt.bg }}>
                  <span className="glossy-sheen" />
                  <GameIcon src={opt.iconPath} size={24} className="game-icon-shadow relative z-10" />
                </span>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none shadow-sm backdrop-blur-sm"
                  style={{
                    backgroundColor: 'rgba(255, 249, 238, 0.94)',
                    borderColor: THEME_CONFIG.hud.border,
                    color: cozy.cocoa
                  }}
                >
                  {opt.label}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Send affection"
            aria-expanded={showAffectionMenu}
            onPointerDown={handleHeartPointerDown}
            onPointerMove={handleHeartPointerMove}
            onPointerUp={clearHoldTimer}
            onPointerCancel={clearHoldTimer}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleHeartClick}
            className="glossy-circle flex h-[48px] w-[48px] items-center justify-center hover:brightness-105"
            style={{ background: g.affectionBg }}
          >
            <span className="glossy-sheen" />
            <Heart className="game-icon-shadow relative z-10 h-[24px] w-[24px]" style={{ fill: cozy.cream, color: cozy.cream }} />
          </button>
        </div>
      </div>
    </>
  );
}
