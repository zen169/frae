import { VANISHING_TTT_CONFIG } from '../config/arcadeConfig';
import type { MultiplayerExtra, MultiplayerSession } from '../types/game';

const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export function createEmptyVanishingTttBoard(): number[] {
  return Array.from({ length: VANISHING_TTT_CONFIG.size * VANISHING_TTT_CONFIG.size }, () => 0);
}

export function getTttQueue(extra: MultiplayerExtra, mark: 1 | 2): number[] {
  const raw = mark === 1 ? extra.hostQueue : extra.guestQueue;
  return Array.isArray(raw) ? raw.filter((i) => Number.isInteger(i) && i >= 0 && i < 9) : [];
}

/** Cell index of the oldest mark that will vanish when the current turn player places their next piece. */
export function getVanishingIndex(session: MultiplayerSession): number {
  if (session.status !== 'active') return -1;
  const mark: 1 | 2 = session.turn === session.host ? 1 : 2;
  const queue = getTttQueue(session.extra, mark);
  return queue.length >= VANISHING_TTT_CONFIG.maxMarksPerPlayer ? queue[0] : -1;
}

export function findTttWinner(board: readonly number[]): { mark: 1 | 2; line: number[] } | null {
  for (const [a, b, c] of WIN_LINES) {
    const v = board[a];
    if ((v === 1 || v === 2) && board[b] === v && board[c] === v) {
      return { mark: v, line: [a, b, c] };
    }
  }
  return null;
}

/** Apply one Vanishing Tic-Tac-Toe move: FIFO removes oldest mark if player already has 3 down, then checks 3-in-a-row. */
export function applyVanishingTttMove(session: MultiplayerSession, cellIdx: number, now: number): MultiplayerSession | null {
  if (session.status !== 'active' || cellIdx < 0 || cellIdx >= 9 || session.board[cellIdx] !== 0) return null;
  const isHost = session.turn === session.host;
  const mark: 1 | 2 = isHost ? 1 : 2;
  const board = [...session.board];
  const hostQueue = getTttQueue(session.extra, 1);
  const guestQueue = getTttQueue(session.extra, 2);
  const activeQueue = isHost ? hostQueue : guestQueue;

  let lastVanished: number | undefined;
  if (activeQueue.length >= VANISHING_TTT_CONFIG.maxMarksPerPlayer) {
    const oldest = activeQueue.shift();
    if (oldest !== undefined) {
      board[oldest] = 0;
      lastVanished = oldest;
    }
  }
  activeQueue.push(cellIdx);
  board[cellIdx] = mark;

  const win = findTttWinner(board);
  const extra: MultiplayerExtra = {
    hostQueue,
    guestQueue,
    lastMove: cellIdx,
    ...(lastVanished !== undefined ? { lastVanished } : {}),
    ...(win ? { winLine: win.line } : {})
  };

  if (win) {
    return {
      ...session,
      board,
      extra,
      winner: win.mark === 1 ? session.host : session.guest,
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

/** Friendly, smart-yet-beatable Freya Bot move selector for Vanishing Tic-Tac-Toe. */
export function pickVanishingTttBotMove(session: MultiplayerSession): number {
  const open = session.board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (open.length === 0) return -1;

  for (const idx of open) {
    const sim = applyVanishingTttMove(session, idx, 0);
    if (sim?.winner === session.guest) return idx;
  }
  const hostTurnSim: MultiplayerSession = { ...session, turn: session.host };
  for (const idx of open) {
    const sim = applyVanishingTttMove(hostTurnSim, idx, 0);
    if (sim?.winner === session.host) return idx;
  }
  if (open.includes(4) && Math.random() < 0.72) return 4;
  const corners = open.filter((i) => i === 0 || i === 2 || i === 6 || i === 8);
  if (corners.length > 0 && Math.random() < 0.7) {
    return corners[Math.floor(Math.random() * corners.length)];
  }
  return open[Math.floor(Math.random() * open.length)];
}

