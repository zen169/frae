import { Flame } from 'lucide-react';
import { COUPLE_CONFIG } from '../../config/coupleConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { GAME_ICONS } from '../../utils/iconRegistry';
import { GameIcon } from '../shared/GameIcon';

interface ReviveStreakModalProps {
  brokenCount: number;
  revivesLeft: number;
  onRevive: () => void;
  onStartFresh: () => void;
}

/** TikTok-style prompt offering to restore a broken streak with a monthly revive. */
export function ReviveStreakModal({
  brokenCount,
  revivesLeft,
  onRevive,
  onStartFresh
}: ReviveStreakModalProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Revive daily streak"
        className="w-full max-w-[320px] rounded-[28px] border-2 p-5 text-center shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: '#F6C28B', color: hud.textPrimary }}
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F43] to-[#F07D62] text-white shadow-md">
          <Flame className="h-8 w-8 fill-white/80" />
        </div>

        <h2 className="text-base font-extrabold leading-snug">
          Your {brokenCount}-day streak is about to break!
        </h2>
        <p className="mt-1.5 text-xs font-bold leading-relaxed" style={{ color: hud.textSecondary }}>
          Use 1 of {revivesLeft} monthly revives?
        </p>

        <div className="mx-auto mt-3 inline-flex items-center gap-1 rounded-full bg-[#FFF0DD] px-3 py-1 text-[11px] font-extrabold text-[#B85E1E]">
          <GameIcon src={GAME_ICONS.streakFlame} size={14} />
          <span>
            {revivesLeft}/{COUPLE_CONFIG.revivesPerMonth} revives left this month
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onRevive}
            className="w-full rounded-2xl bg-gradient-to-r from-[#FF944D] to-[#F07D62] py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-95"
          >
            Revive Streak
          </button>
          <button
            type="button"
            onClick={onStartFresh}
            className="w-full rounded-2xl border py-2 text-xs font-extrabold transition active:scale-95"
            style={{ borderColor: hud.border, backgroundColor: '#FFF5EB', color: hud.textSecondary }}
          >
            Start Fresh
          </button>
        </div>
      </div>
    </div>
  );
}

