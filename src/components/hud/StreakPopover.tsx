import { Check } from 'lucide-react';
import { COUPLE_CONFIG } from '../../config/coupleConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { StreakState } from '../../types/game';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { GameIcon } from '../shared/GameIcon';

interface StreakPopoverProps {
  streak: StreakState;
  onClose: () => void;
}

/** Neat compact popover anchored beside the TopHud Streak button. */
export function StreakPopover({ streak, onClose }: StreakPopoverProps) {
  return (
    <div
      role="dialog"
      aria-label="Daily streak details"
      className="absolute right-[50px] top-0 z-30 w-[180px] rounded-2xl border p-2.5 text-left shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(255, 249, 238, 0.96)',
        borderColor: THEME_CONFIG.hud.border,
        color: THEME_CONFIG.hud.textPrimary
      }}
    >
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="inline-flex items-center gap-1">
          <GameIcon src={GAME_ICONS.streakFlame} size={15} />
          <span>{streak.count}-day streak</span>
        </span>
        <button type="button" onClick={onClose} className="text-[10px] opacity-60 hover:opacity-100">
          Close
        </button>
      </div>
      <div className="mt-2 flex gap-1.5">
        {([['Feed', streak.fedToday], ['Pet', streak.pettedToday]] as const).map(([lbl, done]) => (
          <span
            key={lbl}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full py-0.5 text-[10px] font-semibold"
            style={{ backgroundColor: done ? '#DCF5E8' : '#F3E8DC', color: done ? '#1F7A52' : '#8A6347' }}
          >
            {done && <Check className="h-3 w-3 stroke-[3]" />}
            {lbl}
          </span>
        ))}
      </div>
      <p className="mt-1.5 text-[10px] font-semibold" style={{ color: THEME_CONFIG.hud.textSecondary }}>
        Revives: {streak.revivesLeft}/{COUPLE_CONFIG.revivesPerMonth} left this month
      </p>
    </div>
  );
}

