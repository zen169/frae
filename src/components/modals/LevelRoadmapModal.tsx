import { useEffect, useRef, useState } from 'react';
import { Gift, Trophy, X } from 'lucide-react';
import { getRoadmapLevels, getUnclaimedRewardCount } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { LevelPassRow } from './LevelPassRow';

interface LevelRoadmapModalProps {
  level: number;
  xp: number;
  xpNeeded: number;
  xpProgress: number;
  claimedLevels: readonly number[];
  onClaimLevel: (targetLevel: number) => boolean;
  onClose: () => void;
}

/** Single-track vertical Level Pass modal opened by tapping the Top-Left Level Circle. */
export function LevelRoadmapModal({
  level, xp, xpNeeded, xpProgress, claimedLevels, onClaimLevel, onClose
}: LevelRoadmapModalProps) {
  const hud = THEME_CONFIG.hud;
  const g = THEME_CONFIG.gameHud;
  const milestones = getRoadmapLevels(level);
  const claimedSet = new Set(claimedLevels);
  const unclaimedCount = getUnclaimedRewardCount(level, claimedLevels);
  const clampedPct = Math.round(Math.max(0, Math.min(1, xpProgress)) * 100);
  const [burstLevels, setBurstLevels] = useState<Record<number, number>>({});
  const focusRowRef = useRef<HTMLDivElement>(null);
  const timerIdsRef = useRef<number[]>([]);

  useEffect(() => {
    focusRowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return () => { timerIdsRef.current.forEach((id) => window.clearTimeout(id)); };
  }, []);

  const firstFocusLv =
    milestones.find((m) => m.level <= level && !claimedSet.has(m.level))?.level ??
    milestones.find((m) => m.level === level + 1)?.level ??
    null;

  const handleClaim = (targetLv: number) => {
    if (!onClaimLevel(targetLv)) return;
    setBurstLevels((prev) => ({ ...prev, [targetLv]: Date.now() }));
    const id = window.setTimeout(() => {
      setBurstLevels((prev) => {
        const next = { ...prev };
        delete next[targetLv];
        return next;
      });
    }, 760);
    timerIdsRef.current.push(id);
  };

  return (
    <div className="absolute inset-0 z-[55] flex items-center justify-center bg-black/45 p-3.5 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Freya's Level Pass"
        className="flex max-h-[88%] w-full max-w-[366px] flex-col overflow-hidden rounded-[28px] border-2 shadow-2xl"
        style={{ backgroundColor: '#FFFBF4', borderColor: '#E8C596', color: hud.textPrimary }}
      >
        <div
          className="border-b px-4 pb-3.5 pt-3.5"
          style={{ borderColor: '#E7C89E', background: 'linear-gradient(180deg, #FFF3D4 0%, #FFE4B3 100%)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="glossy-circle flex h-11 w-11 shrink-0 items-center justify-center" style={{ background: g.levelBg }}>
                <span className="glossy-sheen" />
                <Trophy className="game-icon-shadow relative z-10 h-5 w-5 text-[#FFF6E5]" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[17px] font-extrabold text-[#4A3428]">Freya&rsquo;s Level Pass</h2>
                  {unclaimedCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#36A85C] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                      <Gift className="h-2.5 w-2.5" /> {unclaimedCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#7E5B42]">
                  Lv. {level} &bull; {xp}/{xpNeeded} XP ({clampedPct}%)
                </p>
              </div>
            </div>
            <button
              type="button" onClick={onClose} aria-label="Close Level Pass"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[#4A3428] shadow-sm transition active:scale-90"
            >
              <X className="h-4 w-4" strokeWidth={2.6} />
            </button>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E9D1B0] p-[2px]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${clampedPct}%`, background: 'linear-gradient(90deg, #F6C278 0%, #DF892B 100%)' }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {milestones.map((reward, idx) => (
            <LevelPassRow
              key={reward.level}
              reward={reward}
              currentLevel={level}
              isClaimed={claimedSet.has(reward.level)}
              isFirst={idx === 0}
              isLast={idx === milestones.length - 1}
              burstKey={burstLevels[reward.level]}
              rowRef={reward.level === firstFocusLv ? focusRowRef : undefined}
              onClaim={handleClaim}
            />
          ))}
        </div>

        <div className="border-t px-4 py-2.5" style={{ borderColor: '#E8D2B5', backgroundColor: '#FFF7EA' }}>
          <button
            type="button" onClick={onClose}
            className="w-full rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(180deg, #F4B358 0%, #DF892B 100%)' }}
          >
            Back to Freya
          </button>
        </div>
      </div>
    </div>
  );
}
