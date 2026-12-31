import { CONNECT_4_CONFIG } from '../config/arcadeConfig';
import type { MultiplayerExtra, MultiplayerSession } from '../types/game';

const { rows: ROWS, cols: COLS, connectLength: NEED } = CONNECT_4_CONFIG;
const DIRS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, 1], [1, -1]];

export function createEmptyConnect4Board(): number[] {
  return Array.from({ length: ROWS * COLS }, () => 0);
}

/** Return lowest empty row index in `col` (`0` top .. `5` bottom), or `-1` if column is full. */
export function getDropRow(board: readonly number[], col: number): number {
  if (col < 0 || col >= COLS) return -1;
  for (let r = ROWS - 1; r >= 0; r -= 1) {
    if (board[r * COLS + col] === 0) return r;
  }
  return -1;
}

export function findConnect4Winner(board: readonly number[]): { mark: 1 | 2; line: number[] } | null {
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const mark = board[r * COLS + c];
      if (mark !== 1 && mark !== 2) continue;
      for (const [dr, dc] of DIRS) {
        const line: number[] = [r * COLS + c];
        let matched = true;
        for (let k = 1; k < NEED; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr * COLS + nc] !== mark) {
            matched = false;
            break;
          }
          line.push(nr * COLS + nc);
        }
        if (matched) return { mark, line };
      }
    }
  }
  return null;
}

/** Drop a token into `col` for the active turn player and evaluate 4-in-a-row / draw. */
export function applyConnect4Move(session: MultiplayerSession, col: number, now: number): MultiplayerSession | null {
  if (session.status !== 'active') return null;
  const row = getDropRow(session.board, col);
  if (row < 0) return null;

  const isHost = session.turn === session.host;
  const mark: 1 | 2 = isHost ? 1 : 2;
  const cellIdx = row * COLS + col;
  const board = [...session.board];
  board[cellIdx] = mark;

  const win = findConnect4Winner(board);
  const isDraw = !win && board.every((v) => v !== 0);
  const extra: MultiplayerExtra = {
    lastMove: cellIdx,
    dropSeq: (session.extra.dropSeq ?? 0) + 1,
    ...(win ? { winLine: win.line } : {})
  };

  if (win || isDraw) {
    return {
      ...session,
      board,
      extra,
      winner: win ? (win.mark === 1 ? session.host : session.guest) : 'draw',
      status: 'finished',
      updatedAt: now
    };
  }
  return {
    ...session,
    board,
    extra,
    turn: isHost ? session.guest : session.host,
    updatedAt: now
  };
}

/** Playful, center-favoring Freya Bot move selector for Paws Connect 4. */
export function pickConnect4BotMove(session: MultiplayerSession): number {
  const validCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => getDropRow(session.board, c) >= 0);
  if (validCols.length === 0) return -1;

  for (const col of validCols) {
    if (applyConnect4Move(session, col, 0)?.winner === session.guest) return col;
  }
  const hostSim: MultiplayerSession = { ...session, turn: session.host };
  for (const col of validCols) {
    if (applyConnect4Move(hostSim, col, 0)?.winner === session.host) return col;
  }
  const safeCols = validCols.filter((col) => {
    const afterBot = applyConnect4Move(session, col, 0);
    if (!afterBot || afterBot.status === 'finished') return true;
    return !validCols.some((reply) => applyConnect4Move(afterBot, reply, 0)?.winner === session.host);
  });
  const pool = safeCols.length > 0 ? safeCols : validCols;
  pool.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - 0.5) * 1.4);
  return pool[0];
}

