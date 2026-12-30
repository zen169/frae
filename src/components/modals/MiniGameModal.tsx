import { useRef } from 'react';
import { Pause, Play, Trophy, X } from 'lucide-react';
import { MINIGAME_CONFIG } from '../../config/minigameConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { useMiniGameLoop } from '../../hooks/useMiniGameLoop';
import { FreyaCatcherSprite, MiniGameSummary } from './MiniGameParts';

interface MiniGameModalProps {
  highScore: number;
  soundMuted: boolean;
  onComplete: (score: number, coinsEarned: number, xpEarned: number) => { isNewBest: boolean; xpEarned: number };
  onClose: () => void;
}

export function MiniGameModal({ highScore, soundMuted, onComplete, onClose }: MiniGameModalProps) {
  const cfg = MINIGAME_CONFIG;
  const hud = THEME_CONFIG.hud;
  const arenaRef = useRef<HTMLDivElement>(null);
  const { paused, setPaused, bump, snap, result, resetRound, setCatcherPct } = useMiniGameLoop(soundMuted, onComplete);

  const handlePointer = (clientX: number) => {
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCatcherPct(((clientX - rect.left) / rect.width) * 100);
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-gradient-to-b from-[#BEE4FF] via-[#FFF6EC] to-[#F5DEC4]" role="dialog" aria-label={cfg.title}>
      <header className="safe-top flex items-center justify-between gap-2 px-3 pb-2">
        <div className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-extrabold shadow-sm" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>
          <span>{Math.ceil(snap.timeLeft)}s</span>
          <span className="h-3 w-px bg-[#D8B08A]" />
          <span>Score: {snap.score}</span>
          {snap.combo >= 2 && <span className="rounded-full bg-[#FFE0E9] px-1.5 py-0.5 text-[10px] text-[#B83E67]">{snap.combo}x</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-extrabold" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textSecondary }}>
            <Trophy className="h-3 w-3 text-[#C98A1A]" /> {Math.max(highScore, snap.score)}
          </span>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume' : 'Pause'} className="flex h-8 w-8 items-center justify-center rounded-full border shadow-sm" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close mini-game" className="flex h-8 w-8 items-center justify-center rounded-full border shadow-sm" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div
        ref={arenaRef}
        className="relative flex-1 touch-none overflow-hidden"
        onPointerDown={(e) => handlePointer(e.clientX)}
        onPointerMove={(e) => handlePointer(e.clientX)}
      >
        <div className="pointer-events-none absolute inset-x-0 top-1 text-center text-[11px] font-bold text-[#8A6347]">
          Drag or use &larr; &rarr; arrow keys
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[12%] border-t-2 border-[#D8B08A]/60 bg-[#C99669]/75" />

        {snap.items.map((it) => (
          <div key={it.id} className="pointer-events-none absolute select-none leading-none drop-shadow-sm" style={{ left: `${it.xPct}%`, top: `${it.yPct}%`, fontSize: `${it.cfg.sizePx}px`, transform: 'translate(-50%, -50%)' }}>
            {it.cfg.emoji}
          </div>
        ))}

        {snap.popups.map((p) => (
          <div key={p.id} className={`pointer-events-none absolute whitespace-nowrap text-sm font-black drop-shadow-sm ${p.isBad ? 'text-[#B84134]' : 'text-[#2D8560]'}`} style={{ left: `${p.xPct}%`, top: `${p.yPct}%`, transform: 'translate(-50%, -50%)', opacity: Math.min(1, p.ttl * 2) }}>
            {p.text}
          </div>
        ))}

        <div className="pointer-events-none absolute" style={{ left: `${snap.catcherX}%`, bottom: `${cfg.catcherBottomPct}%`, width: `${cfg.catcherWidthPct}%`, transform: 'translateX(-50%)' }}>
          <FreyaCatcherSprite bump={bump} />
        </div>

        {paused && !result && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#2A1C12]/30 backdrop-blur-[2px]">
            <div className="rounded-3xl border px-6 py-5 text-center shadow-xl" style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}>
              <div className="mb-3 text-base font-extrabold">Paused</div>
              <button type="button" onClick={() => setPaused(false)} className="rounded-2xl px-5 py-2 text-sm font-extrabold text-white active:scale-95" style={{ backgroundColor: hud.accentCoral }}>
                Resume
              </button>
            </div>
          </div>
        )}

        {result && (
          <MiniGameSummary
            score={result.score} highScore={highScore} isNewBest={result.isNewBest}
            coinsEarned={result.coins} xpEarned={result.xp} onPlayAgain={resetRound} onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}
