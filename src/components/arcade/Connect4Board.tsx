import { useState, type CSSProperties } from 'react';
import { CONNECT_4_CONFIG, MULTIPLAYER_CONFIG } from '../../config/arcadeConfig';
import type { MultiplayerSession } from '../../types/game';
import { getDropRow } from '../../utils/connect4Logic';
import { GameIcon } from '../shared/GameIcon';

interface Connect4BoardProps {
  session: MultiplayerSession;
  isMyTurn: boolean;
  onSelectColumn: (col: number) => void;
}

const { rows: ROWS, cols: COLS } = CONNECT_4_CONFIG;

/** 7×6 Paws Connect 4 board with column tap targets, smooth drop animation & 4-in-a-row glow. */
export function Connect4Board({ session, isMyTurn, onSelectColumn }: Connect4BoardProps) {
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const winLine = new Set(session.extra.winLine ?? []);
  const canPlay = session.status === 'active' && isMyTurn;
  const myMarkTokenPath = session.turn === session.host ? MULTIPLAYER_CONFIG.hostTokenPath : MULTIPLAYER_CONFIG.guestTokenPath;

  return (
    <div className="flex flex-col items-center">
      {/* Subtle column drop indicator row */}
      <div className="mb-1 grid w-full max-w-[330px] grid-cols-7 gap-1 px-2">
        {Array.from({ length: COLS }, (_, col) => {
          const open = canPlay && getDropRow(session.board, col) >= 0;
          const highlighted = open && hoverCol === col;
          return (
            <button
              key={col}
              type="button"
              disabled={!open}
              onPointerEnter={() => setHoverCol(col)}
              onPointerLeave={() => setHoverCol((c) => (c === col ? null : c))}
              onClick={() => onSelectColumn(col)}
              aria-label={`Drop in column ${col + 1}`}
              className="flex h-6 items-center justify-center rounded-full text-sm transition"
              style={{ opacity: highlighted ? 1 : open ? 0.45 : 0 }}
            >
              <span className={`inline-flex items-center justify-center ${highlighted ? 'scale-110 transition-transform' : ''}`}>
                <GameIcon src={myMarkTokenPath} size={20} />
              </span>
            </button>
          );
        })}
      </div>

      {/* Wooden cozy grid frame */}
      <div
        className="grid w-full max-w-[330px] grid-cols-7 gap-1.5 rounded-[22px] border-2 p-2 shadow-inner"
        style={{ background: 'linear-gradient(180deg, #E8C59B 0%, #CFA271 100%)', borderColor: '#B58350' }}
      >
        {Array.from({ length: ROWS * COLS }, (_, idx) => {
          const row = Math.floor(idx / COLS);
          const col = idx % COLS;
          const val = session.board[idx] ?? 0;
          const isHostMark = val === 1;
          const isGuestMark = val === 2;
          const isWinning = winLine.has(idx);
          const isLastDrop = session.extra.lastMove === idx && val !== 0;
          const colOpen = canPlay && getDropRow(session.board, col) >= 0;
          const colHovered = colOpen && hoverCol === col;
          const dropStyle = isLastDrop ? ({ '--drop-rows': row + 1 } as CSSProperties) : undefined;

          return (
            <button
              key={idx}
              type="button"
              disabled={!colOpen}
              onPointerEnter={() => setHoverCol(col)}
              onPointerLeave={() => setHoverCol((c) => (c === col ? null : c))}
              onClick={() => onSelectColumn(col)}
              aria-label={`Row ${row + 1} column ${col + 1}${isHostMark ? `, ${session.host}` : isGuestMark ? `, ${session.guest}` : ''}`}
              className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-full border transition ${
                colOpen ? 'cursor-pointer' : 'cursor-default'
              } ${isWinning ? 'arcade-win-cell z-10' : ''}`}
              style={{
                backgroundColor: colHovered && val === 0 ? '#FFF6E8' : '#7C5636',
                borderColor: isWinning ? '#FFE299' : '#654227',
                boxShadow: val === 0 ? 'inset 0 2px 4px rgba(0,0,0,0.34)' : undefined
              }}
            >
              {val !== 0 && (
                <span
                  key={isLastDrop ? `drop-${session.extra.dropSeq ?? 0}` : `static-${idx}-${val}`}
                  style={{
                    ...dropStyle,
                    background: isHostMark
                      ? 'linear-gradient(180deg, #FFF5D8 0%, #F2BE68 100%)'
                      : 'linear-gradient(180deg, #FFEBF2 0%, #F093B2 100%)',
                    borderColor: isHostMark ? '#C98324' : '#C95A82'
                  }}
                  className={`flex h-full w-full items-center justify-center rounded-full border-2 p-0.5 shadow-sm ${
                    isLastDrop ? 'c4-token-drop' : ''
                  }`}
                >
                  <GameIcon src={isHostMark ? MULTIPLAYER_CONFIG.hostTokenPath : MULTIPLAYER_CONFIG.guestTokenPath} className="h-[88%] w-[88%]" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-center text-[11px] font-bold text-[#86624B]">
        Tap any column to drop your piece — first to 4 wins!
      </p>
    </div>
  );
}

