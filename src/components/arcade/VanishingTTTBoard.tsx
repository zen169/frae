import { MULTIPLAYER_CONFIG } from '../../config/arcadeConfig';
import type { MultiplayerSession } from '../../types/game';
import { getVanishingIndex } from '../../utils/vanishingTttLogic';
import { GameIcon } from '../shared/GameIcon';

interface VanishingTTTBoardProps {
  session: MultiplayerSession;
  isMyTurn: boolean;
  onSelectCell: (index: number) => void;
}

/** 3×3 Vanishing Tic-Tac-Toe board (max 3 marks/player; oldest pulses & fades before removal on the 4th). */
export function VanishingTTTBoard({ session, isMyTurn, onSelectCell }: VanishingTTTBoardProps) {
  const winLine = new Set(session.extra.winLine ?? []);
  const vanishingIdx = getVanishingIndex(session);
  const canPlay = session.status === 'active' && isMyTurn;

  return (
    <div className="flex flex-col items-center">
      <div
        className="grid w-full max-w-[292px] grid-cols-3 gap-2.5 rounded-[26px] border-2 p-3 shadow-inner"
        style={{ backgroundColor: '#F6E6D1', borderColor: '#E1C099' }}
      >
        {Array.from({ length: 9 }, (_, idx) => {
          const val = session.board[idx] ?? 0;
          const isHostMark = val === 1;
          const isGuestMark = val === 2;
          const isWinning = winLine.has(idx);
          const isVanishing = idx === vanishingIdx && val !== 0;
          const isLastMove = session.extra.lastMove === idx && val !== 0;

          const bg = isWinning
            ? '#FFF2C2'
            : isHostMark
              ? MULTIPLAYER_CONFIG.hostBg
              : isGuestMark
                ? MULTIPLAYER_CONFIG.guestBg
                : '#FFFBF4';
          const border = isWinning
            ? '#E5A93A'
            : isHostMark
              ? MULTIPLAYER_CONFIG.hostBorder
              : isGuestMark
                ? MULTIPLAYER_CONFIG.guestBorder
                : '#E6CEB2';

          return (
            <button
              key={idx}
              type="button"
              disabled={!canPlay || val !== 0}
              onClick={() => onSelectCell(idx)}
              aria-label={`Cell ${idx + 1}${isHostMark ? `, ${session.host}` : isGuestMark ? `, ${session.guest}` : ', empty'}${isVanishing ? ', fading next' : ''}`}
              className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 transition duration-150 ${
                canPlay && val === 0 ? 'cursor-pointer hover:brightness-95 active:scale-95' : 'cursor-default'
              } ${isWinning ? 'arcade-win-cell z-10' : ''} ${isVanishing ? 'ttt-vanish-cue' : ''}`}
              style={{ backgroundColor: bg, borderColor: border }}
            >
              {val !== 0 && (
                <span
                  key={`${idx}-${val}-${isLastMove ? 'new' : 'stay'}`}
                  className={`flex items-center justify-center drop-shadow-sm ${isLastMove ? 'arcade-mark-pop' : ''}`}
                >
                  <GameIcon src={isHostMark ? MULTIPLAYER_CONFIG.hostTokenPath : MULTIPLAYER_CONFIG.guestTokenPath} size={48} />
                </span>
              )}
              {isVanishing && (
                <span className="pointer-events-none absolute bottom-1 rounded-full bg-[#DF7A68] px-1.5 py-[1px] text-[8px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                  fade
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] font-bold text-[#86624B]">
        {vanishingIdx >= 0 ? (
          <>
            <GameIcon src={session.turn === session.host ? MULTIPLAYER_CONFIG.hostTokenPath : MULTIPLAYER_CONFIG.guestTokenPath} size={15} />
            <span>Oldest dashed mark vanishes on next move!</span>
          </>
        ) : (
          'Max 3 marks each — oldest fades on your 4th move!'
        )}
      </p>
    </div>
  );
}

