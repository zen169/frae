import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';
import { PesoCoin } from '../hud/PesoCoin';

/** Cute 2D Freya face catcher matched to real Freya's colors. */
export function FreyaCatcherSprite({ bump }: { bump: 'idle' | 'happy' | 'oops' }) {
  const f = THEME_CONFIG.freya;
  const scaleClass = bump === 'happy' ? 'scale-110' : bump === 'oops' ? 'scale-90 -rotate-3' : 'scale-100';

  return (
    <div className={`transition-transform duration-150 ${scaleClass}`}>
      <svg viewBox="0 0 96 84" className="h-auto w-full drop-shadow-md" aria-hidden="true">
        {/* Semi-perky tipped ears */}
        <path d="M18 32 Q6 10 24 14 Q36 18 34 36 Z" fill={f.furMain} stroke={f.furShade} strokeWidth="2" />
        <path d="M21 28 Q14 16 24 19 Q30 22 29 31 Z" fill={f.earInner} />
        <path d="M78 32 Q90 10 72 14 Q60 18 62 36 Z" fill={f.furMain} stroke={f.furShade} strokeWidth="2" />
        <path d="M75 28 Q82 16 72 19 Q66 22 67 31 Z" fill={f.earInner} />
        {/* Head */}
        <ellipse cx="48" cy="48" rx="34" ry="29" fill={f.furMain} />
        {/* Creamy-white forehead blaze & muzzle */}
        <path d="M48 20 C39 20 38 40 32 48 C27 56 34 72 48 72 C62 72 69 56 64 48 C58 40 57 20 48 20 Z" fill={f.chestCream} />
        {/* Eyes */}
        {bump === 'oops' ? (
          <>
            <path d="M31 44 L39 50 M39 44 L31 50" stroke={f.eyeDark} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M57 44 L65 50 M65 44 L57 50" stroke={f.eyeDark} strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="35" cy="46" r="4.8" fill={f.eyeDark} />
            <circle cx="36.6" cy="44.3" r="1.6" fill={f.eyeHighlight} />
            <circle cx="61" cy="46" r="4.8" fill={f.eyeDark} />
            <circle cx="62.6" cy="44.3" r="1.6" fill={f.eyeHighlight} />
          </>
        )}
        {/* Nose & happy smile + pink tongue */}
        <ellipse cx="48" cy="54" rx="6.2" ry="4.4" fill={f.noseDark} />
        <path d="M40 61 Q48 68 56 61" fill="none" stroke={f.noseDark} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M44 63 Q48 74 52 63 Z" fill={f.tonguePink} />
        {/* Subtle cheeks */}
        <ellipse cx="26" cy="55" rx="5.5" ry="3.2" fill={f.cheekBlush} opacity="0.55" />
        <ellipse cx="70" cy="55" rx="5.5" ry="3.2" fill={f.cheekBlush} opacity="0.55" />
      </svg>
    </div>
  );
}

interface MiniGameSummaryProps {
  score: number;
  highScore: number;
  isNewBest: boolean;
  coinsEarned: number;
  xpEarned: number;
  onPlayAgain: () => void;
  onClose: () => void;
}

/** Cozy end-of-round celebration card for Catch the Treats. */
export function MiniGameSummary({
  score,
  highScore,
  isNewBest,
  coinsEarned,
  xpEarned,
  onPlayAgain,
  onClose
}: MiniGameSummaryProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#2A1C12]/35 p-5 backdrop-blur-[2px]">
      <div
        className="w-full max-w-[290px] rounded-3xl border p-5 text-center shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1CE] text-[#C98A1A]">
          <Trophy className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-extrabold">Round Complete!</h3>
        {isNewBest && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FFE0E9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B83E67]">
            <Sparkles className="h-3 w-3" /> New Best!
          </span>
        )}

        <div className="my-4 rounded-2xl border p-3" style={{ backgroundColor: '#FFF5EB', borderColor: hud.border }}>
          <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: hud.textSecondary }}>
            Final Score
          </div>
          <div className="text-3xl font-black leading-tight">{score}</div>
          <div className="mt-1 text-[11px] font-bold" style={{ color: hud.textSecondary }}>
            Best: {Math.max(highScore, score)}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 text-xs font-bold">
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFF1CE] py-2 text-[#8A5B10]">
            <PesoCoin size="sm" /> +₱{coinsEarned.toLocaleString()}
          </div>
          <div className="flex items-center justify-center gap-1 rounded-xl bg-[#DCF5E8] py-2 text-[#2D8560]">
            <Sparkles className="h-4 w-4" /> +{xpEarned} XP
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-95"
            style={{ backgroundColor: hud.accentCoral }}
          >
            <RotateCcw className="h-4 w-4" /> Play Again
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border py-2 text-xs font-extrabold transition active:scale-95"
            style={{ borderColor: hud.border, color: hud.textSecondary, backgroundColor: '#FFFFFF' }}
          >
            Back to Room
          </button>
        </div>
      </div>
    </div>
  );
}

