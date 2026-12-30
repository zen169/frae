import { useEffect, useRef } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import type { GrantedLevelReward } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { describeRewardBadges, type RewardBadge } from '../../utils/levelRewardFormat';
import { playSound } from '../../utils/sound';

interface LevelUpModalProps {
  rewards: readonly GrantedLevelReward[];
  soundMuted: boolean;
  onClose: () => void;
}

const TONE_STYLE: Record<RewardBadge['tone'], { bg: string; border: string; text: string }> = {
  coin: { bg: '#FFF3CC', border: '#E8C15D', text: '#875C10' },
  game: { bg: '#DCF5E8', border: '#83CCA6', text: '#226C4D' },
  pose: { bg: '#EAE4FF', border: '#BFAFF2', text: '#513F92' },
  food: { bg: '#FFE8D4', border: '#EDBA8B', text: '#9A4D1F' },
  gift: { bg: '#FFE2EC', border: '#EFA3BD', text: '#9A3156' }
};

/** Joyful celebratory modal triggered automatically whenever Freya crosses into new level(s). */
export function LevelUpModal({ rewards, soundMuted, onClose }: LevelUpModalProps) {
  const hud = THEME_CONFIG.hud;
  const g = THEME_CONFIG.gameHud;
  const highestLevel = rewards[rewards.length - 1]?.reward.level ?? 1;
  const totalCoins = rewards.reduce((sum, r) => sum + r.totalCoinsForLevel, 0);
  const triggerKey = rewards.map((r) => r.reward.level).join(',');
  const lastPlayedRef = useRef('');

  useEffect(() => {
    if (!triggerKey || lastPlayedRef.current === triggerKey) return;
    lastPlayedRef.current = triggerKey;
    playSound('levelup', soundMuted);
  }, [triggerKey, soundMuted]);

  return (
    <div className="absolute inset-0 z-[55] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label={`Level ${highestLevel} reached`}
        className="flex max-h-[84%] w-full max-w-[346px] flex-col overflow-hidden rounded-[28px] border-2 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: '#EFC27B', color: hud.textPrimary }}
      >
        <div
          className="relative flex flex-col items-center px-4 pb-4 pt-5 text-center"
          style={{ background: 'linear-gradient(180deg, #FFF1CE 0%, #FFE4B5 100%)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level up"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/75 transition active:scale-90"
            style={{ color: hud.textPrimary }}
          >
            <X className="h-4 w-4" />
          </button>

          <div
            className="glossy-circle mb-2 flex h-[64px] w-[64px] items-center justify-center"
            style={{ background: g.levelBg }}
          >
            <span className="glossy-sheen" />
            <span className="game-icon-shadow relative z-10 text-[28px] font-bold leading-none text-[#FFF6E5]">
              {highestLevel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#9A6818]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{rewards.length > 1 ? `Levels Up! (+${rewards.length})` : 'Level Up!'}</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <h2 className="mt-0.5 text-xl font-extrabold text-[#4A3428]">
            You reached Lv. {highestLevel}!
          </h2>
          {totalCoins > 0 && (
            <p className="mt-1 rounded-full border border-[#E5B85A] bg-white/80 px-3 py-0.5 text-xs font-extrabold text-[#8B5E12]">
              Total Earned: +₱{totalCoins.toLocaleString()}
            </p>
          )}
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          {rewards.map((entry) => {
            const badges = describeRewardBadges(entry.reward, entry.totalCoinsForLevel);
            return (
              <section
                key={entry.reward.level}
                className="rounded-2xl border p-3"
                style={{ backgroundColor: '#FFF6EB', borderColor: 'rgba(218,179,141,0.55)' }}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg leading-none" aria-hidden="true">{entry.reward.emoji}</span>
                    <span className="text-sm font-extrabold">Lv. {entry.reward.level} · {entry.reward.title}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {badges.map((b) => {
                    const s = TONE_STYLE[b.tone];
                    return (
                      <span
                        key={b.key}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: s.bg, borderColor: s.border, color: s.text }}
                      >
                        <span aria-hidden="true">{b.emoji}</span>
                        <span>{b.label}</span>
                      </span>
                    );
                  })}
                </div>
                {entry.giftItem && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: hud.textSecondary }}>
                    <Gift className="h-3.5 w-3.5 shrink-0 text-[#C45579]" />
                    <span>
                      {entry.giftAlreadyOwned
                        ? `Already owned ${entry.giftItem.name} — converted to +₱${entry.duplicateBonusCoins}!`
                        : `${entry.giftItem.name} added free to your Wardrobe / Decor!`}
                    </span>
                  </p>
                )}
              </section>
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
            Yay! Collect Rewards
          </button>
        </div>
      </div>
    </div>
  );
}
