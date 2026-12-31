import { useCallback, useState } from 'react';
import { ArrowLeft, Trophy } from 'lucide-react';
import { getArcadeGame } from '../../config/arcadeConfig';
import type { SoloGameId } from '../../types/game';
import { TreatMergeGame } from './TreatMergeGame';
import { TreatPathGame } from './TreatPathGame';
import { UnblockFreyaGame } from './UnblockFreyaGame';

export type PlayableSoloGameId = Extract<SoloGameId, 'treat_merge' | 'treat_path' | 'unblock_freya'>;

interface SoloGameModalProps {
  gameId: PlayableSoloGameId;
  bestScore: number;
  soundMuted: boolean;
  onFinishRound: (
    gameId: PlayableSoloGameId,
    scoreOrWins: number,
    coinsEarned: number,
    happinessGain: number,
    activityMessage: string
  ) => { coinsEarned: number; xpEarned: number; happinessGained: number };
  onClose: () => void;
}

/** Shared cozy shell hosting the playable solo puzzle games (`Treat Merge`, `Treat Path`, `Unblock Freya`). */
export function SoloGameModal({ gameId, bestScore, soundMuted, onFinishRound, onClose }: SoloGameModalProps) {
  const game = getArcadeGame(gameId);
  const [hud, setHud] = useState<{ label: string; value: string }>({
    label: gameId === 'treat_merge' ? 'Score' : 'Stage',
    value: gameId === 'treat_merge' ? '0' : '1/10'
  });

  const handleReportHud = useCallback((label: string, value: string) => {
    setHud((prev) => (prev.label === label && prev.value === value ? prev : { label, value }));
  }, []);

  const handleFinish = useCallback(
    (scoreOrWins: number, coinsEarned: number, happinessGain: number, activityMessage: string) =>
      onFinishRound(gameId, scoreOrWins, coinsEarned, happinessGain, activityMessage),
    [gameId, onFinishRound]
  );

  const bestLabel = gameId === 'treat_merge' ? `${bestScore.toLocaleString()}` : `${bestScore}/30 \u2605`;

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-label={game.title}
        className="flex max-h-[92%] w-full max-w-[384px] flex-col overflow-hidden rounded-[28px] border-2 bg-[#FFFBF4] shadow-2xl"
        style={{ borderColor: '#E8C596' }}
      >
        <div
          className="flex items-center justify-between gap-2 border-b px-3 py-2.5"
          style={{ borderColor: '#E7C89E', background: 'linear-gradient(180deg, #FFF1D6 0%, #FFE2B5 100%)' }}
        >
          <button
            type="button" onClick={onClose} aria-label="Back to Arcade"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/85 text-[#4A3428] shadow-sm transition active:scale-90"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.6} />
          </button>

          <div className="min-w-0 flex-1 text-center leading-tight">
            <h2 className="truncate text-[15px] font-extrabold text-[#4A3428]">{game.icon} {game.title}</h2>
            <p className="text-[10px] font-bold text-[#86624B] tabular-nums">
              {hud.label}: {hud.value}
            </p>
          </div>

          <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#FFF0B8] px-2.5 text-[10px] font-extrabold text-[#875308] tabular-nums">
            <Trophy className="h-3 w-3 text-[#C9830C]" /> {bestLabel}
          </span>
        </div>

        <div className="overflow-y-auto">
          {gameId === 'treat_merge' && (
            <TreatMergeGame soundMuted={soundMuted} onReportHud={handleReportHud} onFinishRound={handleFinish} onExit={onClose} />
          )}
          {gameId === 'treat_path' && (
            <TreatPathGame soundMuted={soundMuted} onReportHud={handleReportHud} onFinishRound={handleFinish} onExit={onClose} />
          )}
          {gameId === 'unblock_freya' && (
            <UnblockFreyaGame soundMuted={soundMuted} onReportHud={handleReportHud} onFinishRound={handleFinish} onExit={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}

