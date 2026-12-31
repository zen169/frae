import { useEffect, useState } from 'react';
import { Bot, Loader2, X } from 'lucide-react';
import { getArcadeGame, MULTIPLAYER_CONFIG } from '../../config/arcadeConfig';
import type { MultiplayerGameId, MultiplayerSession } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';

interface MultiplayerWaitingModalProps {
  session: MultiplayerSession;
  onCancel: () => void;
  onPlayVsBot: (gameId: MultiplayerGameId) => void;
}

/** Sleek waiting / declined prompt shown on the host's screen after sending a live invite. */
export function MultiplayerWaitingModal({ session, onCancel, onPlayVsBot }: MultiplayerWaitingModalProps) {
  const game = getArcadeGame(session.gameId);
  const isDeclined = session.status === 'declined';
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setShowHint(false);
    if (isDeclined) return;
    const tid = window.setTimeout(() => setShowHint(true), MULTIPLAYER_CONFIG.waitingBotHintMs);
    return () => window.clearTimeout(tid);
  }, [isDeclined, session.matchId]);

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label={isDeclined ? 'Invite declined' : `Waiting for ${session.guest}`}
        className="w-full max-w-[320px] overflow-hidden rounded-[28px] border-2 bg-[#FFFBF4] p-5 text-center shadow-2xl"
        style={{ borderColor: '#E8C596' }}
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 p-1.5 shadow-sm"
          style={{ background: game.accentBg, borderColor: game.accentBorder }}
        >
          <GameIcon src={game.iconPath} size={48} />
        </div>

        <h2 className="mt-3 text-[18px] font-extrabold text-[#4A3428]">
          {isDeclined ? `${session.guest} is busy right now` : `Waiting for ${session.guest}\u2026`}
        </h2>

        <p className="mt-1 text-[12px] font-bold text-[#86624B]">
          {isDeclined
            ? `Practice ${game.title} with ${MULTIPLAYER_CONFIG.botName} instead?`
            : `Invite sent for ${game.title} (+${game.rewards.happiness} Happy, 0 \u20B1)`}
        </p>

        {!isDeclined && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFF0DB] px-3 py-1 text-[11px] font-bold text-[#A56724]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{showHint ? 'Still waiting — or play Freya Bot!' : 'Live invite ringing\u2026'}</span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onPlayVsBot(session.gameId)}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[13px] font-extrabold text-white shadow-md transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(180deg, #F6B95E 0%, #DF892B 100%)' }}
          >
            <Bot className="h-4 w-4" strokeWidth={2.5} />
            Play vs {MULTIPLAYER_CONFIG.botName}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="flex w-full items-center justify-center gap-1 rounded-2xl border border-[#DFC4A6] bg-[#FFF5E7] py-2 text-[12px] font-extrabold text-[#7B563A] transition active:scale-[0.98]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.5} />
            {isDeclined ? 'Close' : 'Cancel Invite'}
          </button>
        </div>
      </div>
    </div>
  );
}

