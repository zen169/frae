import type { CSSProperties, Ref } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import type { LevelReward } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { getRewardCardMeta } from '../../utils/levelRewardFormat';
import { AnyGameIcon } from '../shared/AnyGameIcon';

interface LevelPassRowProps {
  reward: LevelReward;
  currentLevel: number;
  isClaimed: boolean;
  isFirst: boolean;
  isLast: boolean;
  burstKey?: number;
  rowRef?: Ref<HTMLDivElement>;
  onClaim: (level: number) => void;
}

const CONFETTI_SPECS = [
  { cx: -62, cy: -36, color: '#F5B841', size: 7 }, { cx: 64, cy: -32, color: '#5ED184', size: 8 },
  { cx: -48, cy: 26, color: '#F07D9E', size: 6 }, { cx: 52, cy: 22, color: '#68B2E8', size: 7 },
  { cx: -22, cy: -48, color: '#FFE27A', size: 6 }, { cx: 24, cy: -46, color: '#A78BFA', size: 6 },
  { cx: 0, cy: -52, color: '#45C46F', size: 8 }, { cx: 18, cy: 32, color: '#F4A261', size: 6 }
] as const;

/** Single vertical Level Pass row: spine + level circle + ONE reward card. */
export function LevelPassRow({
  reward, currentLevel, isClaimed, isFirst, isLast, burstKey, rowRef, onClaim
}: LevelPassRowProps) {
  const g = THEME_CONFIG.gameHud;
  const reached = currentLevel >= reward.level;
  const canClaim = reached && !isClaimed;
  const meta = getRewardCardMeta(reward);
  const topFilled = reached;
  const botFilled = currentLevel >= reward.level + 1;

  return (
    <div ref={rowRef} className="relative flex items-stretch gap-2.5">
      <div className="relative flex w-11 shrink-0 flex-col items-center justify-center">
        {!isFirst && (
          <span
            className="absolute bottom-1/2 left-1/2 top-0 w-[5px] -translate-x-1/2"
            style={{ background: topFilled ? 'linear-gradient(180deg, #F4B358, #DF892B)' : '#E7D4BC' }}
          />
        )}
        {!isLast && (
          <span
            className="absolute bottom-0 left-1/2 top-1/2 w-[5px] -translate-x-1/2"
            style={{ background: botFilled ? 'linear-gradient(180deg, #DF892B, #F4B358)' : '#E7D4BC' }}
          />
        )}
        <div
          className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-[13px] font-extrabold leading-none shadow-sm"
          style={{
            background: isClaimed
              ? 'linear-gradient(180deg, #62BC82 0%, #3E915E 100%)'
              : canClaim ? g.levelBg : '#E4D2BC',
            borderColor: canClaim ? '#FFF6E0' : isClaimed ? '#DDF5E5' : '#F6ECE0',
            color: reached ? '#FFFBF2' : '#7E6652',
            boxShadow: canClaim ? '0 0 0 3px rgba(244, 179, 88, 0.48), 0 3px 8px rgba(74,52,40,0.2)' : undefined
          }}
        >
          {reward.level}
        </div>
      </div>

      <div className="relative min-w-0 flex-1 py-1.5">
        <div
          onClick={canClaim ? () => onClaim(reward.level) : undefined}
          className={`overflow-hidden rounded-[18px] border-2 transition-transform ${
            canClaim ? 'cursor-pointer active:scale-[0.985]' : ''
          }`}
          style={{
            backgroundColor: canClaim ? '#FFF6DC' : isClaimed ? '#F4FAF6' : '#F5ECE2',
            borderColor: canClaim ? '#E5A843' : isClaimed ? '#B5DEC4' : 'rgba(196,154,112,0.34)',
            boxShadow: canClaim ? '0 5px 14px rgba(212, 146, 46, 0.22)' : '0 2px 6px rgba(74,52,40,0.06)',
            opacity: reached ? 1 : 0.86
          }}
        >
          {canClaim && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onClaim(reward.level); }}
              className="pass-claim-banner flex w-full items-center justify-center gap-1 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white"
              style={{ background: 'linear-gradient(180deg, #5ED184 0%, #31A357 100%)' }}
            >
              <Sparkles className="h-3 w-3" /> Claim
            </button>
          )}
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[22px] shadow-inner"
              style={{ backgroundColor: reached ? meta.iconBg : '#EAE0D4' }}
              aria-hidden="true"
            >
              <AnyGameIcon icon={reward.iconPath} size={26} color={reached ? meta.pillText : '#7E6652'} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <span
                className="inline-block rounded-full px-1.5 py-[1px] text-[9px] font-extrabold uppercase tracking-wide"
                style={{ backgroundColor: reached ? meta.pillBg : '#E7DCD0', color: reached ? meta.pillText : '#7E6652' }}
              >
                {meta.kindLabel}
              </span>
              <p className="mt-0.5 truncate text-[13.5px] font-extrabold">{reward.title}</p>
            </div>
            {isClaimed && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#DCF5E4] px-2 py-1 text-[10px] font-extrabold text-[#246E3F]">
                <Check className="h-3 w-3" strokeWidth={3} /> Claimed
              </span>
            )}
            {!reached && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#E9DDD0] px-2 py-1 text-[10px] font-extrabold text-[#7B6450]">
                <Lock className="h-2.5 w-2.5" strokeWidth={2.8} /> Lv.{reward.level}
              </span>
            )}
          </div>
        </div>

        {burstKey && (
          <div key={burstKey} className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
            {CONFETTI_SPECS.map((c, i) => (
              <span
                key={i}
                className="pass-confetti-piece absolute left-1/2 top-1/2 rounded-full"
                style={{
                  width: c.size, height: c.size, backgroundColor: c.color,
                  '--cx': `${c.cx}px`, '--cy': `${c.cy}px`
                } as CSSProperties}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

