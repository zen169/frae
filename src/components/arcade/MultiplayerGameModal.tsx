import { ArrowLeft, Heart, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { getArcadeGame, MULTIPLAYER_CONFIG } from '../../config/arcadeConfig';
import type { MultiplayerSession } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';
import { Connect4Board } from './Connect4Board';
import { VanishingTTTBoard } from './VanishingTTTBoard';

interface MultiplayerGameModalProps {
  session: MultiplayerSession;
  myName: string;
  isBotMode: boolean;
  onMove: (move: number) => void;
  onRematch: () => void;
  onExit: () => void;
}

/** Shared live match modal hosting Vanishing Tic-Tac-Toe & Paws Connect 4 (0 ₱ coins!). */
export function MultiplayerGameModal({
  session, myName, isBotMode, onMove, onRematch, onExit
}: MultiplayerGameModalProps) {
  const game = getArcadeGame(session.gameId);
  const isFinished = session.status === 'finished';
  const isMyTurn = !isFinished && session.turn === myName;
  const isHostTurn = session.turn === session.host;
  const iWon = isFinished && session.winner === myName;
  const isDraw = isFinished && session.winner === 'draw';
  const happyShown = session.extra.happinessGained ?? game.rewards.happiness;
  const xpShown = session.extra.xpEarned ?? 0;

  const badgeText = isFinished
    ? isDraw
      ? 'Cozy Draw!'
      : iWon
        ? 'You Won!'
        : `${session.winner} Won!`
    : isMyTurn
      ? 'Your Turn!'
      : `${session.turn}\u2019s Turn\u2026`;

  const renderPlayerPill = (name: string, tokenPath: string, bg: string, border: string, active: boolean) => (
    <div
      className={`flex items-center gap-1.5 rounded-2xl border-2 px-2.5 py-1.5 transition ${
        active ? 'scale-[1.03] shadow-md' : 'opacity-70'
      }`}
      style={{ backgroundColor: bg, borderColor: active ? '#4A3428' : border }}
    >
      <GameIcon src={tokenPath} size={22} />
      <span className="max-w-[82px] truncate text-[12px] font-extrabold text-[#4A3428]">
        {name === myName ? 'You' : name}
      </span>
    </div>
  );

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-label={game.title}
        className="flex max-h-[92%] w-full max-w-[382px] flex-col overflow-hidden rounded-[28px] border-2 bg-[#FFFBF4] shadow-2xl"
        style={{ borderColor: '#E8C596' }}
      >
        {/* Top Bar */}
        <div
          className="flex items-center justify-between border-b px-3.5 py-2.5"
          style={{ borderColor: '#E7C89E', background: 'linear-gradient(180deg, #FFF1D6 0%, #FFE2B5 100%)' }}
        >
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to room"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#4A3428] shadow-sm transition active:scale-90"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.6} />
          </button>

          <div className="min-w-0 text-center leading-tight">
            <h2 className="flex items-center justify-center gap-1.5 truncate text-[15px] font-extrabold text-[#4A3428]">
              <GameIcon src={game.iconPath} size={20} />
              <span className="truncate">{game.title}</span>
            </h2>
            <p className="text-[10px] font-bold text-[#86624B]">
              {isBotMode ? 'Practice vs Freya Bot' : 'Live 2-Player Match'} &bull; 0 {'\u20B1'}
            </p>
          </div>

          <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#FFE3EC] px-2 text-[10px] font-extrabold text-[#A43C5D]">
            <Heart className="h-3 w-3 fill-current" /> +{game.rewards.happiness}
          </span>
        </div>

        {/* Players & Turn Indicator */}
        <div className="flex flex-col items-center px-3.5 pb-3.5 pt-3">
          <div className="flex w-full items-center justify-between gap-2">
            {renderPlayerPill(session.host, MULTIPLAYER_CONFIG.hostTokenPath, MULTIPLAYER_CONFIG.hostBg, MULTIPLAYER_CONFIG.hostBorder, !isFinished && isHostTurn)}
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-sm"
              style={{
                backgroundColor: isFinished ? '#FFE8A3' : isMyTurn ? '#D8F5E5' : '#EFE2D2',
                color: isFinished ? '#7C4D0C' : isMyTurn ? '#216B4C' : '#7A5B43'
              }}
            >
              {badgeText}
            </span>
            {renderPlayerPill(session.guest, MULTIPLAYER_CONFIG.guestTokenPath, MULTIPLAYER_CONFIG.guestBg, MULTIPLAYER_CONFIG.guestBorder, !isFinished && !isHostTurn)}
          </div>

          {/* Board */}
          <div className="mt-3 w-full">
            {session.gameId === 'vanishing_ttt' ? (
              <VanishingTTTBoard session={session} isMyTurn={isMyTurn} onSelectCell={onMove} />
            ) : (
              <Connect4Board session={session} isMyTurn={isMyTurn} onSelectColumn={onMove} />
            )}
          </div>

          {/* Result Reward Card + Rematch / Back */}
          {isFinished && (
            <div
              className="mt-3 w-full rounded-2xl border-2 px-3 py-2.5 text-center shadow-sm"
              style={{ backgroundColor: '#FFF5DD', borderColor: '#E8C068' }}
            >
              <div className="flex items-center justify-center gap-1.5 text-[14px] font-extrabold text-[#4A3428]">
                <Trophy className="h-4 w-4 text-[#D68D18]" />
                <span>{isDraw ? 'Great match together!' : iWon ? 'Victory!' : `${session.winner} takes this round!`}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-extrabold">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE3EC] px-2.5 py-0.5 text-[#A43C5D]">
                  <Heart className="h-3 w-3 fill-current" /> +{happyShown} Happy
                </span>
                {xpShown > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F5EA] px-2.5 py-0.5 text-[#226E4B]">
                    <Sparkles className="h-3 w-3" /> +{xpShown} XP
                  </span>
                )}
                <span className="rounded-full bg-[#EFE4D6] px-2.5 py-0.5 text-[#7A5B43]">0 {'\u20B1'}</span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRematch}
                  className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-extrabold text-white shadow-sm transition active:scale-[0.97]"
                  style={{ background: 'linear-gradient(180deg, #5FD184 0%, #2F9E54 100%)' }}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.6} />
                  Rematch
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="rounded-xl border border-[#DFC4A6] bg-white py-2 text-[12px] font-extrabold text-[#6E4D33] transition active:scale-[0.97]"
                >
                  Back to Room
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

