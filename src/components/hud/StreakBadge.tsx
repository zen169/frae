import { Check } from 'lucide-react';
import { COUPLE_CONFIG } from '../../config/coupleConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { StreakState } from '../../types/game';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { GameIcon } from '../shared/GameIcon';

interface StreakBadgeProps {
  streak: StreakState;
  onPress?: () => void;
}

function DailyCheck({ label, done }: { label: string; done: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-[1px] text-[9px] font-extrabold leading-tight"
      style={{
        backgroundColor: done ? '#DCF5E8' : '#F3E8DC',
        color: done ? '#287A56' : '#9B7B62'
      }}
      title={`${label}: ${done ? 'Done today' : 'Still needed today'}`}
    >
      {done ? (
        <Check className="h-2.5 w-2.5 stroke-[3]" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-55" />
      )}
      <span>{label}</span>
    </span>
  );
}

/** Compact HUD streak pill showing flame count plus tiny Feed & Pet daily checks. */
export function StreakBadge({ streak, onPress }: StreakBadgeProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <button
      type="button"
      onClick={onPress}
      className="pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-0.5 shadow-sm backdrop-blur-md transition active:scale-95"
      style={{
        backgroundColor: hud.surface,
        borderColor: hud.border,
        color: hud.textPrimary
      }}
      title={`${streak.count}-day streak \u2022 ${streak.revivesLeft}/${COUPLE_CONFIG.revivesPerMonth} revives left`}
    >
      <GameIcon src={GAME_ICONS.streakFlame} size={13} />
      <span className="text-[11px] font-extrabold leading-none">{streak.count}</span>
      <DailyCheck label="Feed" done={streak.fedToday} />
      <DailyCheck label="Pet" done={streak.pettedToday} />
    </button>
  );
}

