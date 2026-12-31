import { TREAT_MERGE_CONFIG } from '../config/arcadeConfig';

export type MergeDirection = 'left' | 'right' | 'up' | 'down';

export interface TreatMergeState {
  board: number[]; // flat 16-cell array (row * 4 + col)
  score: number;
  maxTile: number;
  moves: number;
  mergedIndices: number[];
  spawnedIndex: number;
  moveSeq: number;
  gameOver: boolean;
}

const SIZE = TREAT_MERGE_CONFIG.size;

function spawnRandomTile(board: number[]): number {
  const empty: number[] = [];
  for (let i = 0; i < board.length; i += 1) {
    if (board[i] === 0) empty.push(i);
  }
  if (empty.length === 0) return -1;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  board[pick] = Math.random() < TREAT_MERGE_CONFIG.spawnTwoChance ? 2 : 4;
  return pick;
}

export function getMaxTile(board: readonly number[]): number {
  let max = 0;
  for (let i = 0; i < board.length; i += 1) if (board[i] > max) max = board[i];
  return max;
}

export function hasAnyMergeMove(board: readonly number[]): boolean {
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const v = board[r * SIZE + c];
      if (v === 0) return true;
      if (c + 1 < SIZE && board[r * SIZE + c + 1] === v) return true;
      if (r + 1 < SIZE && board[(r + 1) * SIZE + c] === v) return true;
    }
  }
  return false;
}

export function createInitialTreatMerge(): TreatMergeState {
  const board = Array.from({ length: SIZE * SIZE }, () => 0);
  spawnRandomTile(board);
  const second = spawnRandomTile(board);
  return {
    board,
    score: 0,
    maxTile: getMaxTile(board),
    moves: 0,
    mergedIndices: [],
    spawnedIndex: second,
    moveSeq: 0,
    gameOver: false
  };
}

function slideCompact(values: readonly number[]): { line: number[]; gained: number; mergedAt: number[] } {
  const nz = values.filter((v) => v > 0);
  const line: number[] = [];
  const mergedAt: number[] = [];
  let gained = 0;

  let i = 0;
  while (i < nz.length) {
    if (i + 1 < nz.length && nz[i] === nz[i + 1]) {
      const nextVal = nz[i] * 2;
      mergedAt.push(line.length);
      line.push(nextVal);
      gained += nextVal;
      i += 2;
    } else {
      line.push(nz[i]);
      i += 1;
    }
  }
  while (line.length < SIZE) line.push(0);
  return { line, gained, mergedAt };
}

/** Execute one 2048 slide direction; returns `null` if no tile moved or merged. */
export function applyTreatMergeMove(state: TreatMergeState, dir: MergeDirection): TreatMergeState | null {
  if (state.gameOver) return null;
  const board = [...state.board];
  const mergedIndices: number[] = [];
  let moved = false;
  let scoreGain = 0;

  for (let outer = 0; outer < SIZE; outer += 1) {
    const idxs: number[] = [];
    for (let inner = 0; inner < SIZE; inner += 1) {
      if (dir === 'left') idxs.push(outer * SIZE + inner);
      else if (dir === 'right') idxs.push(outer * SIZE + (SIZE - 1 - inner));
      else if (dir === 'up') idxs.push(inner * SIZE + outer);
      else idxs.push((SIZE - 1 - inner) * SIZE + outer);
    }
    const vals = idxs.map((idx) => board[idx]);
    const { line, gained, mergedAt } = slideCompact(vals);
    scoreGain += gained;
    for (let k = 0; k < SIZE; k += 1) {
      if (board[idxs[k]] !== line[k]) moved = true;
      board[idxs[k]] = line[k];
    }
    for (const m of mergedAt) mergedIndices.push(idxs[m]);
  }

  if (!moved) return null;
  const spawnedIndex = spawnRandomTile(board);
  const maxTile = getMaxTile(board);
  return {
    board,
    score: state.score + scoreGain,
    maxTile,
    moves: state.moves + 1,
    mergedIndices,
    spawnedIndex,
    moveSeq: state.moveSeq + 1,
    gameOver: !hasAnyMergeMove(board)
  };
}

