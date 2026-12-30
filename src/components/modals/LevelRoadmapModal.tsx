import { Check, Lock, Trophy, X } from 'lucide-react';
import { getRoadmapLevels } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { describeRewardBadges, type RewardBadge } from '../../utils/levelRewardFormat';

interface LevelRoadmapModalProps {
  level: number;
  xp: number;
  xpNeeded: number;
  xpProgress: number;
  onClose: () => void;
}

const TONE_STYLE: Record<RewardBadge['tone'], { bg: string; text: string }> = {
  coin: { bg: '#FFF3CC', text: '#875C10' },
  game: { bg: '#DCF5E8', text: '#226C4D' },
  pose: { bg: '#EAE4FF', text: '#513F92' },
  food: { bg: '#FFE8D4', text: '#9A4D1F' },
  gift: { bg: '#FFE2EC', text: '#9A3156' }
};

/** Scrollable progression roadmap opened by tapping the Top-Left Level Circle in `TopHud`. */
export function LevelRoadmapModal({ level, xp, xpNeeded, xpProgress, onClose }: LevelRoadmapModalProps) {
  const hud = THEME_CONFIG.hud;
  const g = THEME_CONFIG.gameHud;
  const milestones = getRoadmapLevels(level);
  const clampedPct = Math.round(Math.max(0, Math.min(1, xpProgress)) * 100);

  return (
    <div className="absolute inset-0 z-[55] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Level rewards roadmap"
        className="flex max-h-[84%] w-full max-w-[350px] flex-col overflow-hidden rounded-[28px] border shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="border-b px-4 py-3.5" style={{ borderColor: hud.border, backgroundColor: '#FFF6E8' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className="glossy-circle flex h-10 w-10 shrink-0 items-center justify-center"
                style={{ background: g.levelBg }}
              >
                <span className="glossy-sheen" />
                <Trophy className="game-icon-shadow relative z-10 h-5 w-5 text-[#FFF6E5]" />
              </div>
              <div className="leading-tight">
                <h2 className="text-base font-extrabold">Level Rewards</h2>
                <p className="text-[11px] font-semibold" style={{ color: hud.textSecondary }}>
                  Current: Lv. {level} · {xp}/{xpNeeded} XP ({clampedPct}%)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close level rewards"
              className="flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90"
              style={{ backgroundColor: hud.xpTrack }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: hud.xpTrack }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${clampedPct}%`, backgroundColor: hud.xpFill }}
            />
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {milestones.map((reward) => {
            const isClaimed = reward.level <= level;
            const isNext = reward.level === level + 1;
            const badges = describeRewardBadges(reward);
            return (
              <div
                key={reward.level}
                className="flex items-start gap-2.5 rounded-2xl border p-2.5"
                style={{
                  backgroundColor: isClaimed ? '#F2FAF4' : isNext ? '#FFF3E0' : '#FAF5EE',
                  borderColor: isClaimed ? '#A7DFB9' : isNext ? '#EBB163' : 'rgba(218,179,141,0.45)',
                  opacity: isClaimed || isNext ? 1 : 0.88
                }}
              >
                <div
                  className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-full text-[11px] font-extrabold leading-none"
                  style={{
                    backgroundColor: isClaimed ? '#4FA66E' : isNext ? '#E69B45' : '#D9C8B4',
                    color: '#FFFFFF'
                  }}
                >
                  <span>{reward.level}</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="text-sm leading-none" aria-hidden="true">{reward.emoji}</span>
                      <span className="truncate text-[13px] font-extrabold">{reward.title}</span>
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                      style={{
                        backgroundColor: isClaimed ? '#DCF5E4' : isNext ? '#FFE3B8' : '#ECE2D6',
                        color: isClaimed ? '#246B3E' : isNext ? '#8E5710' : '#7D6652'
                      }}
                    >
                      {isClaimed ? (
                        <><Check className="h-3 w-3" strokeWidth={3} /> Claimed</>
                      ) : isNext ? (
                        <>Next</>
                      ) : (
                        <><Lock className="h-2.5 w-2.5" strokeWidth={2.8} /> Lv.{reward.level}</>
                      )}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {badges.map((b) => (
                      <span
                        key={b.key}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: TONE_STYLE[b.tone].bg, color: TONE_STYLE[b.tone].text }}
                      >
                        <span aria-hidden="true">{b.emoji}</span>
                        <span>{b.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t px-4 py-3" style={{ borderColor: hud.border }}>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(180deg, #F4B358 0%, #DF892B 100%)' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

