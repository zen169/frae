import { useState } from 'react';
import { Bell, Flame, Settings } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { StreakState } from '../../types/game';
import { PesoCoin } from './PesoCoin';
import { StreakPopover } from './StreakPopover';

interface TopHudProps {
  level: number;
  xpProgress: number;
  coins: number;
  streak: StreakState;
  hasUnreadLog: boolean;
  onOpenLog: () => void;
  onOpenSettings: () => void;
  onPressStreak: () => void;
}

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Minimal casual-game Top HUD matching the reference: Level ring, centered ₱ pill, right icon stack. */
export function TopHud({
  level, xpProgress, coins, streak, hasUnreadLog,
  onOpenLog, onOpenSettings, onPressStreak
}: TopHudProps) {
  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const g = THEME_CONFIG.gameHud;
  const clampedXp = Math.max(0, Math.min(1, xpProgress));
  const dashOffset = RING_CIRCUMFERENCE * (1 - clampedXp);

  return (
    <header className="safe-top pointer-events-none absolute inset-x-0 top-0 z-20 px-3">
      <div className="relative flex min-h-[60px] items-start justify-between">
        {/* Top-Left: Glossy purple Level badge wrapped tightly by crisp green SVG XP ring */}
        <div
          className="pointer-events-auto relative flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full"
          style={{ filter: 'drop-shadow(0 5px 10px rgba(42, 24, 16, 0.28))' }}
          aria-label={`Level ${level}, ${Math.round(clampedXp * 100)}% XP`}
        >
          <svg viewBox="0 0 60 60" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="30" cy="30" r={RING_RADIUS} fill="rgba(34, 24, 48, 0.52)" stroke={g.xpTrack} strokeWidth="6" />
            <circle
              cx="30" cy="30" r={RING_RADIUS} fill="none" stroke={g.xpFill} strokeWidth="6"
              strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="glossy-circle relative flex h-[44px] w-[44px] items-center justify-center" style={{ background: g.levelBg }}>
            <span className="glossy-sheen" />
            <span className="game-icon-shadow relative z-10 text-[20px] font-bold leading-none text-white">{level}</span>
          </div>
        </div>

        {/* Top-Center: Perfectly centered dark balance pill with oversized overlapping gold ₱ coin */}
        <div
          className="pointer-events-auto absolute left-1/2 top-[11px] flex -translate-x-1/2 items-center"
          aria-label={`Balance: ${coins.toLocaleString()} pesos`}
        >
          <div
            className="flex h-[32px] min-w-[92px] items-center justify-center rounded-full pl-3.5 pr-7"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.38), 0 4px 10px rgba(42,24,16,0.28)'
            }}
          >
            <span className="whitespace-nowrap text-[16px] font-bold leading-none tracking-wide text-white tabular-nums">
              {coins.toLocaleString()}
            </span>
          </div>
          <PesoCoin size="lg" className="-ml-5" />
        </div>

        {/* Top-Right: Vertical stack — Streak, Activity Log, Settings */}
        <div className="pointer-events-auto relative flex flex-col items-center gap-2 pt-0.5">
          <button
            type="button"
            aria-label={`Streak ${streak.count} days`}
            onClick={() => { setShowStreakPopover((v) => !v); onPressStreak(); }}
            className="relative flex h-[42px] w-[42px] items-center justify-center"
          >
            <span className="glossy-circle flex h-full w-full items-center justify-center" style={{ background: g.streakBg }}>
              <span className="glossy-sheen" />
              <Flame className="game-icon-shadow relative z-10 h-[22px] w-[22px] fill-white text-white" />
            </span>
            <span className="absolute -right-1 -top-1 z-20 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-black/40 bg-[#2C201A] px-1 text-[10px] font-bold leading-none text-white shadow">
              {streak.count}
            </span>
          </button>

          {showStreakPopover && <StreakPopover streak={streak} onClose={() => setShowStreakPopover(false)} />}

          <button
            type="button"
            aria-label="Open activity log"
            onClick={() => { setShowStreakPopover(false); onOpenLog(); }}
            className="relative flex h-[42px] w-[42px] items-center justify-center"
          >
            <span className="glossy-circle flex h-full w-full items-center justify-center" style={{ background: g.bellBg }}>
              <span className="glossy-sheen" />
              <Bell className="game-icon-shadow relative z-10 h-[21px] w-[21px] fill-white text-white" />
            </span>
            {hasUnreadLog && (
              <span
                className="absolute right-0 top-0 z-20 h-[11px] w-[11px] rounded-full border border-white/80 shadow-sm"
                style={{ backgroundColor: g.unreadDot }}
              />
            )}
          </button>

          <button
            type="button"
            aria-label="Open settings"
            onClick={() => { setShowStreakPopover(false); onOpenSettings(); }}
            className="glossy-circle flex h-[42px] w-[42px] items-center justify-center"
            style={{ background: g.settingsBg }}
          >
            <span className="glossy-sheen" />
            <Settings className="game-icon-shadow relative z-10 h-[22px] w-[22px] text-white" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </header>
  );
}
