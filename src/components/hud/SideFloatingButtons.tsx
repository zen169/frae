import { useState } from 'react';
import { FileText, Gamepad2, Heart } from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { AffectionType } from '../../types/game';

interface SideFloatingButtonsProps {
  hasUnreadNote: boolean;
  onOpenMiniGame: () => void;
  onOpenNote: () => void;
  onSendAffection: (type: AffectionType) => void;
}

/**
 * Clean floating side controls positioned above the bottom nav (never overlapping Freya):
 * - Bottom-left: Mini-Game (purple) + Sticky Note (gold-yellow w/ unread dot)
 * - Bottom-right: Affection (pink heart) opening a compact Kiss / Hug popout
 */
export function SideFloatingButtons({
  hasUnreadNote,
  onOpenMiniGame,
  onOpenNote,
  onSendAffection
}: SideFloatingButtonsProps) {
  const [showAffectionMenu, setShowAffectionMenu] = useState(false);
  const g = THEME_CONFIG.gameHud;

  const handleSend = (type: AffectionType) => {
    setShowAffectionMenu(false);
    onSendAffection(type);
  };

  return (
    <>
      {/* Transparent tap-away backdrop while Kiss/Hug popout is open */}
      {showAffectionMenu && (
        <div
          className="absolute inset-0 z-10"
          aria-hidden="true"
          onClick={() => setShowAffectionMenu(false)}
        />
      )}

      {/* Bottom-Left Stack: Mini-Game + Sticky Note */}
      <div className="safe-bottom pointer-events-auto absolute bottom-[86px] left-3 z-20 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMiniGame}
          aria-label="Play mini-game"
          className="glossy-circle flex h-[48px] w-[48px] items-center justify-center hover:brightness-105"
          style={{ background: g.miniGameBg }}
        >
          <span className="glossy-sheen" />
          <Gamepad2 className="game-icon-shadow relative z-10 h-[24px] w-[24px] text-white" strokeWidth={2.3} />
        </button>

        <button
          type="button"
          onClick={onOpenNote}
          aria-label="Open sticky note"
          className="relative flex h-[48px] w-[48px] items-center justify-center"
        >
          <span
            className="glossy-circle flex h-full w-full items-center justify-center hover:brightness-105"
            style={{ background: g.noteBg }}
          >
            <span className="glossy-sheen" />
            <FileText
              className="relative z-10 h-[22px] w-[22px]"
              style={{ color: g.noteIcon }}
              strokeWidth={2.4}
            />
          </span>
          {hasUnreadNote && (
            <span
              className="absolute right-0 top-0 z-20 h-[12px] w-[12px] rounded-full border border-white/80 shadow-sm"
              style={{ backgroundColor: g.unreadDot }}
            />
          )}
        </button>
      </div>

      {/* Bottom-Right: Pink Affection Heart + compact Kiss / Hug popout */}
      <div className="safe-bottom pointer-events-auto absolute bottom-[86px] right-3 z-20 flex items-center">
        {showAffectionMenu && (
          <div
            role="menu"
            aria-label="Choose affection"
            className="mr-2 flex items-center gap-1 rounded-full border p-1 shadow-xl backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(255, 251, 246, 0.96)',
              borderColor: THEME_CONFIG.hud.border
            }}
          >
            {(['kiss', 'hug'] as const).map((type) => {
              const meta = GAME_CONFIG.affectionMeta[type];
              return (
                <button
                  key={type}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSend(type)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition active:scale-90"
                  style={{
                    backgroundColor: type === 'kiss' ? '#FFE4EC' : '#FFEAD5',
                    color: type === 'kiss' ? '#B83E67' : '#A85D22'
                  }}
                >
                  <span className="text-sm leading-none" aria-hidden="true">{meta.emoji}</span>
                  <span>{type === 'kiss' ? 'Kiss' : 'Hug'}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          aria-label="Send affection"
          aria-expanded={showAffectionMenu}
          onClick={() => setShowAffectionMenu((v) => !v)}
          className="glossy-circle flex h-[48px] w-[48px] items-center justify-center hover:brightness-105"
          style={{ background: g.affectionBg }}
        >
          <span className="glossy-sheen" />
          <Heart className="game-icon-shadow relative z-10 h-[24px] w-[24px] fill-white text-white" />
        </button>
      </div>
    </>
  );
}

