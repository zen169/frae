import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { FREYA_POSES_CONFIG } from '../../config/freyaPosesConfig';
import { getCommandRequiredLevel } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FreyaPose, PoseCommand } from '../../types/game';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { AnyGameIcon } from '../shared/AnyGameIcon';

interface PoseCommandButtonProps {
  level: number;
  commandedPose: FreyaPose | null;
  onCommandPose: (cmd: PoseCommand) => void;
  onMenuOpenChange?: (open: boolean) => void;
}

/**
 * Glossy circular Chat Bubble button stacked cleanly above the bottom-right Heart button.
 * Tapping pops out a compact floating pill menu with Stand, Sit, Lay, Sleep, Happy / Spin, & Auto.
 */
export function PoseCommandButton({
  level,
  commandedPose,
  onCommandPose,
  onMenuOpenChange
}: PoseCommandButtonProps) {
  const [open, setOpen] = useState(false);
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;

  const setMenuOpen = (next: boolean) => {
    setOpen(next);
    onMenuOpenChange?.(next);
  };

  const handlePick = (cmd: PoseCommand) => {
    if (level < getCommandRequiredLevel(cmd)) return;
    setMenuOpen(false);
    onCommandPose(cmd);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-10"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="relative z-20">
        {/* Compact pill command stack popping cleanly to the left so it never collides with Heart */}
        <div
          role="menu"
          aria-label="Freya pose commands"
          aria-hidden={!open}
          className={`absolute bottom-0 right-full flex flex-col items-end gap-1.5 pr-2.5 transition-all duration-200 ${
            open
              ? 'pointer-events-auto translate-x-0 scale-100 opacity-100'
              : 'pointer-events-none translate-x-3 scale-90 opacity-0'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          {FREYA_POSES_CONFIG.poseCommands.map((opt, idx) => {
            const reqLv = getCommandRequiredLevel(opt.id);
            const isLocked = level < reqLv;
            const isSelected = !isLocked && (opt.id === 'auto' ? commandedPose === null : commandedPose === opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                disabled={isLocked}
                tabIndex={open && !isLocked ? 0 : -1}
                aria-label={isLocked ? `${opt.label} locked until level ${reqLv}` : opt.label}
                onClick={() => handlePick(opt.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-bold shadow-md backdrop-blur-md transition-transform duration-150 ${
                  isLocked ? 'cursor-not-allowed opacity-75' : 'hover:scale-105 active:scale-95'
                }`}
                style={{
                  transitionDelay: open ? `${idx * 24}ms` : '0ms',
                  background: isSelected ? g.levelBg : isLocked ? 'rgba(239, 229, 217, 0.94)' : 'rgba(255, 249, 238, 0.95)',
                  borderColor: isSelected ? cozy.cream : THEME_CONFIG.hud.border,
                  color: isSelected ? cozy.creamLight : isLocked ? '#8A735E' : cozy.cocoa,
                  boxShadow: isSelected
                    ? `0 0 0 2px ${cozy.cream}C8, 0 6px 14px rgba(74, 52, 40, 0.25)`
                    : '0 4px 10px rgba(74, 52, 40, 0.16)'
                }}
              >
                <AnyGameIcon
                  icon={isLocked ? GAME_ICONS.lock : opt.iconPath}
                  size={15}
                  color={isSelected ? cozy.creamLight : isLocked ? '#8A735E' : cozy.cocoa}
                />
                <span>{opt.label}</span>
                {isLocked && (
                  <span className="rounded-full bg-[#DFCFC0] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#6C5440]">
                    Lv.{reqLv}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Pose commands"
          aria-expanded={open}
          onClick={() => setMenuOpen(!open)}
          className="relative flex h-[48px] w-[48px] items-center justify-center"
        >
          <span
            className="glossy-circle flex h-full w-full items-center justify-center hover:brightness-105"
            style={{
              background: g.chatBg,
              boxShadow: open ? g.activeGlow : undefined
            }}
          >
            <span className="glossy-sheen" />
            <MessageCircle
              className="game-icon-shadow relative z-10 h-[23px] w-[23px]"
              style={{ color: cozy.cream, fill: 'rgba(255, 246, 229, 0.22)' }}
              strokeWidth={2.35}
            />
          </span>
          {commandedPose && (
            <span
              className="absolute -right-0.5 -top-0.5 z-20 h-[12px] w-[12px] rounded-full border border-white/90 shadow-sm"
              style={{ backgroundColor: cozy.rose }}
            />
          )}
        </button>
      </div>
    </>
  );
}

