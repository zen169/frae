import { useState, type RefObject } from 'react';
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
  unclaimedRewardCount: number;
  levelBadgeRef?: RefObject<HTMLButtonElement>;
  hideLevelBadge?: boolean;
  onOpenLevelRoadmap: () => void;
  onOpenLog: () => void;
  onOpenSettings: () => void;
  onPressStreak: () => void;
}

const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Cozy unified Top HUD: 80px Level ring, centered cocoa ₱ pill, right warm icon stack. */
export function TopHud({
  level, xpProgress, coins, streak, hasUnreadLog, unclaimedRewardCount,
  levelBadgeRef, hideLevelBadge = false,
  onOpenLevelRoadmap, onOpenLog, onOpenSettings, onPressStreak
}: TopHudProps) {
  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const clampedXp = Math.max(0, Math.min(1, xpProgress));
  const dashOffset = RING_CIRCUMFERENCE * (1 - clampedXp);

  return (
    <header className="safe-top pointer-events-none absolute inset-x-0 top-0 z-20 px-3">
      <div className="relative flex min-h-[82px] items-start justify-between">
        {/* Top-Left: Clickable 80px cozy honey Level badge wrapped by crisp cream XP ring */}
        <button
          ref={levelBadgeRef}
          type="button"
          onClick={() => { setShowStreakPopover(false); onOpenLevelRoadmap(); }}
          className={`relative flex h-[78px] w-[78px] shrink-0 items-center justify-center rounded-full transition-transform duration-150 hover:scale-[1.03] active:scale-95 sm:h-[82px] sm:w-[82px] ${
            hideLevelBadge ? 'pointer-events-none opacity-0' : 'pointer-events-auto'
          }`}
          style={{ filter: 'drop-shadow(0 6px 12px rgba(74, 52, 40, 0.30))' }}
          aria-label={`Level ${level}, ${Math.round(clampedXp * 100)}% XP${unclaimedRewardCount > 0 ? `, ${unclaimedRewardCount} unclaimed reward${unclaimedRewardCount > 1 ? 's' : ''}` : ''}. Open Level Pass`}
        >
          <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="40" cy="40" r={RING_RADIUS} fill="rgba(51, 34, 25, 0.56)" stroke={g.xpTrack} strokeWidth="7.5" />
            <circle
              cx="40" cy="40" r={RING_RADIUS} fill="none" stroke={g.xpFill} strokeWidth="7.5"
              strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="glossy-circle relative flex h-[56px] w-[56px] items-center justify-center sm:h-[59px] sm:w-[59px]" style={{ background: g.levelBg }}>
            <span className="glossy-sheen" />
            <span className="game-icon-shadow relative z-10 text-[28px] font-bold leading-none sm:text-[30px]" style={{ color: cozy.cream }}>{level}</span>
          </div>
          {unclaimedRewardCount > 0 && !hideLevelBadge && (
            <span
              className="hud-unclaimed-badge absolute right-0.5 top-0.5 z-20 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-[#FFF8EE] px-1 text-[11px] font-extrabold leading-none text-white shadow-md"
              style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
              aria-hidden="true"
            >
              {unclaimedRewardCount > 9 ? '9+' : unclaimedRewardCount}
            </span>
          )}
        </button>

        {/* Top-Center: Rich cocoa balance pill with overlapping golden ₱ coin */}
        <div
          className="pointer-events-auto absolute left-1/2 top-[22px] flex -translate-x-1/2 items-center"
          aria-label={`Balance: ${coins.toLocaleString()} pesos`}
        >
          <div
            className="flex h-[32px] min-w-[92px] items-center justify-center rounded-full pl-3.5 pr-7"
            style={{
              background: g.pillBg,
              border: `1.5px solid ${g.pillBorder}`,
              boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.34), 0 4px 10px rgba(74,52,40,0.28)'
            }}
          >
            <span className="whitespace-nowrap text-[16px] font-bold leading-none tracking-wide tabular-nums" style={{ color: cozy.cream }}>
              {coins.toLocaleString()}
            </span>
          </div>
          <PesoCoin size="lg" className="-ml-5" />
        </div>

        {/* Top-Right: Unified honey-caramel stack — Streak, Activity Log, Settings */}
        <div className="pointer-events-auto relative flex flex-col items-center gap-2 pt-0.5">
          <button
            type="button"
            aria-label={`Streak ${streak.count} days`}
            onClick={() => { setShowStreakPopover((v) => !v); onPressStreak(); }}
            className="relative flex h-[42px] w-[42px] items-center justify-center"
          >
            <span className="glossy-circle flex h-full w-full items-center justify-center" style={{ background: g.streakBg }}>
              <span className="glossy-sheen" />
              <Flame className="game-icon-shadow relative z-10 h-[22px] w-[22px]" style={{ fill: cozy.cream, color: cozy.cream }} />
            </span>
            <span
              className="absolute -right-1 -top-1 z-20 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-black/35 px-1 text-[10px] font-bold leading-none shadow"
              style={{ backgroundColor: cozy.cocoa, color: cozy.cream }}
            >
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
              <Bell className="game-icon-shadow relative z-10 h-[21px] w-[21px]" style={{ fill: cozy.cream, color: cozy.cream }} />
            </span>
            {hasUnreadLog && (
              <span
                className="absolute right-0 top-0 z-20 h-[11px] w-[11px] rounded-full border border-white/85 shadow-sm"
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
            <Settings className="game-icon-shadow relative z-10 h-[22px] w-[22px]" style={{ color: cozy.cream }} strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </header>
  );
}
