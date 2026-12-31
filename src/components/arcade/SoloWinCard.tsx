import { Heart, Sparkles, Star } from 'lucide-react';

interface SoloWinCardProps {
  stars?: 1 | 2 | 3;
  headline: string;
  detail?: string;
  coins: number;
  happy: number;
  xp: number;
  primaryLabel: string;
  onPrimary: () => void;
  onExit: () => void;
}

/** Shared celebration reward card for solo arcade puzzles (`Treat Merge`, `Treat Path`, `Unblock Freya`). */
export function SoloWinCard({
  stars, headline, detail, coins, happy, xp, primaryLabel, onPrimary, onExit
}: SoloWinCardProps) {
  return (
    <div className="mt-2.5 w-full max-w-[334px] rounded-2xl border-2 border-[#E8C068] bg-[#FFF5DD] p-2.5 text-center shadow-sm">
      {stars !== undefined && (
        <div className="flex items-center justify-center gap-1">
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`h-5 w-5 ${n <= stars ? 'fill-[#F5B027] text-[#C9830C]' : 'text-[#DEC8A4]'}`} />
          ))}
        </div>
      )}
      <p className="mt-0.5 text-[14px] font-extrabold text-[#4A3428]">{headline}</p>
      {detail && <p className="mt-0.5 text-[11px] font-bold text-[#7A5B43]">{detail}</p>}
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-extrabold">
        <span className="rounded-full bg-[#FFF0B8] px-2.5 py-0.5 text-[#875308]">+{'\u20B1'}{coins}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE3EC] px-2.5 py-0.5 text-[#A43C5D]">
          <Heart className="h-3 w-3 fill-current" /> +{happy}
        </span>
        {xp > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F5EA] px-2.5 py-0.5 text-[#226E4B]">
            <Sparkles className="h-3 w-3" /> +{xp} XP
          </span>
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button" onClick={onPrimary}
          className="rounded-xl py-2 text-[12px] font-extrabold text-white shadow-sm active:scale-[0.97]"
          style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
        >
          {primaryLabel}
        </button>
        <button
          type="button" onClick={onExit}
          className="rounded-xl border border-[#DFC4A6] bg-white py-2 text-[12px] font-extrabold text-[#6E4D33] active:scale-[0.97]"
        >
          Back to Arcade
        </button>
      </div>
    </div>
  );
}

