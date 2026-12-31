import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { calcTreatMergeCoins, getMergeTileMeta, TREAT_MERGE_CONFIG } from '../../config/arcadeConfig';
import { playSound } from '../../utils/sound';
import { applyTreatMergeMove, createInitialTreatMerge, type MergeDirection, type TreatMergeState } from '../../utils/treatMergeLogic';
import { GameIcon } from '../shared/GameIcon';
import { SoloWinCard } from './SoloWinCard';

export interface SoloCompletionSummary {
  coinsEarned: number; xpEarned: number; happinessGained: number; headline: string; detail: string;
}

interface TreatMergeGameProps {
  soundMuted: boolean;
  onReportHud: (label: string, value: string) => void;
  onFinishRound: (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onExit: () => void;
}

/** 4×4 Puppy 2048 game with touch-swipe (`touch-action: none`), Arrow/WASD keys & anti-farm Cash Out. */
export function TreatMergeGame({ soundMuted, onReportHud, onFinishRound, onExit }: TreatMergeGameProps) {
  const [game, setGame] = useState<TreatMergeState>(() => createInitialTreatMerge());
  const [summary, setSummary] = useState<SoloCompletionSummary | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const claimedRef = useRef(false);
  const gameRef = useRef(game);
  gameRef.current = game;

  const projectedCoins = calcTreatMergeCoins(game.score, game.maxTile);
  const minScore = TREAT_MERGE_CONFIG.minScoreForCoins;
  const maxMeta = getMergeTileMeta(game.maxTile);

  useEffect(() => {
    onReportHud('Score', `${game.score.toLocaleString()}`);
  }, [game.score, onReportHud]);

  const finishRound = useCallback((stateToClaim: TreatMergeState, reason: 'gameover' | 'cashout') => {
    if (claimedRef.current) return;
    claimedRef.current = true;
    const coins = calcTreatMergeCoins(stateToClaim.score, stateToClaim.maxTile);
    const meta = getMergeTileMeta(stateToClaim.maxTile);
    const msg = coins > 0
      ? `scored ${stateToClaim.score} in Treat Merge (${meta.label}, +₱${coins})`
      : `practiced Treat Merge (${stateToClaim.score} pts)`;
    const res = onFinishRound(stateToClaim.score, coins, coins > 0 ? TREAT_MERGE_CONFIG.happiness : Math.round(TREAT_MERGE_CONFIG.happiness * 0.4), msg);
    playSound(coins > 0 ? 'gameOver' : 'tap', soundMuted);
    setSummary({
      coinsEarned: res.coinsEarned, xpEarned: res.xpEarned, happinessGained: res.happinessGained,
      headline: reason === 'gameover' ? 'Board Full!' : coins > 0 ? 'Cashed Out!' : 'Round Ended',
      detail: `Score ${stateToClaim.score.toLocaleString()} \u2022 Top: ${meta.label}`
    });
  }, [onFinishRound, soundMuted]);

  const handleMove = useCallback((dir: MergeDirection) => {
    if (summary || claimedRef.current) return;
    const next = applyTreatMergeMove(gameRef.current, dir);
    if (!next) return;
    playSound(next.mergedIndices.length > 0 ? 'merge_pop' : 'block_slide', soundMuted);
    setGame(next);
    if (next.gameOver) finishRound(next, 'gameover');
  }, [finishRound, soundMuted, summary]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      let dir: MergeDirection | null = null;
      if (k === 'arrowleft' || k === 'a') dir = 'left';
      else if (k === 'arrowright' || k === 'd') dir = 'right';
      else if (k === 'arrowup' || k === 'w') dir = 'up';
      else if (k === 'arrowdown' || k === 's') dir = 'down';
      if (dir) { e.preventDefault(); handleMove(dir); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleMove]);

  const resetGame = () => {
    claimedRef.current = false; setSummary(null); setGame(createInitialTreatMerge()); playSound('tap', soundMuted);
  };

  const mergedSet = new Set(game.mergedIndices);

  return (
    <div className="flex flex-col items-center px-3.5 pb-3.5 pt-2.5">
      <div className="mb-2 flex w-full max-w-[324px] items-center justify-between gap-2 text-[11px] font-extrabold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0CF] px-2.5 py-1 text-[#825115]">
          <GameIcon src={maxMeta.iconPath} size={17} />
          <span>Top: {maxMeta.label} ({game.maxTile})</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5E9] px-2.5 py-1 text-[#216B4C]">
          {projectedCoins > 0 ? `Cash out: \u20B1${projectedCoins}` : `${Math.max(0, minScore - game.score)} pts to \u20B1`}
        </span>
      </div>

      {/* 4×4 Touch-swipe board */}
      <div
        role="application"
        aria-label="Treat Merge 4 by 4 grid"
        style={{ touchAction: 'none', backgroundColor: '#DFC39F', borderColor: '#B88F60' }}
        className="grid aspect-square w-full max-w-[324px] grid-cols-4 gap-2 rounded-[22px] border-2 p-2.5 shadow-inner"
        onPointerDown={(e) => {
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerUp={(e) => {
          const start = swipeStartRef.current;
          swipeStartRef.current = null;
          if (!start) return;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < TREAT_MERGE_CONFIG.minSwipePx) return;
          handleMove(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        }}
        onPointerCancel={() => { swipeStartRef.current = null; }}
      >
        {game.board.map((val, idx) => {
          const meta = val > 0 ? getMergeTileMeta(val) : null;
          const isMerged = mergedSet.has(idx);
          const isSpawn = idx === game.spawnedIndex && val > 0;
          return (
            <div
              key={idx}
              className="flex aspect-square items-center justify-center rounded-2xl border-2"
              style={{
                backgroundColor: meta ? meta.bg : 'rgba(255, 248, 236, 0.55)',
                borderColor: meta ? meta.border : 'rgba(184, 143, 96, 0.35)'
              }}
            >
              {meta && (
                <div
                  key={`${game.moveSeq}-${idx}-${val}-${isMerged ? 'm' : isSpawn ? 's' : 'k'}`}
                  className={`flex h-full w-full flex-col items-center justify-center leading-none ${
                    isMerged ? 'arcade-merge-pop' : isSpawn ? 'arcade-mark-pop' : ''
                  }`}
                >
                  <GameIcon src={meta.iconPath} size={34} />
                  <span className="mt-0.5 text-[11px] font-extrabold tabular-nums" style={{ color: meta.text }}>{val}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-2 text-center text-[11px] font-bold text-[#86624B]">
        Swipe (or Arrow / WASD keys) to merge treats!
      </p>

      {!summary ? (
        <div className="mt-2.5 grid w-full max-w-[324px] grid-cols-2 gap-2">
          <button
            type="button" onClick={resetGame}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFC4A6] bg-[#FFF5E7] py-2.5 text-[12px] font-extrabold text-[#6D4C32] transition active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} /> New Game
          </button>
          <button
            type="button" onClick={() => finishRound(game, 'cashout')}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-extrabold text-white shadow-sm transition active:scale-[0.97]"
            style={{ background: projectedCoins > 0 ? 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' : 'linear-gradient(180deg, #C9B29A 0%, #9E856B 100%)' }}
          >
            {projectedCoins > 0 ? `Cash Out (\u20B1${projectedCoins})` : `Finish (0 \u20B1)`}
          </button>
        </div>
      ) : (
        <SoloWinCard
          headline={summary.headline} detail={summary.detail}
          coins={summary.coinsEarned} happy={summary.happinessGained} xp={summary.xpEarned}
          primaryLabel="Play Again" onPrimary={resetGame} onExit={onExit}
        />
      )}
    </div>
  );
}
