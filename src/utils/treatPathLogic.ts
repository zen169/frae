export type PipeKind = '.' | 'I' | 'L' | 'T' | 'X';

export interface TreatPathLevelDef {
  stage: number;
  name: string;
  size: 4 | 5;
  startRow: number;
  goalRow: number;
  berry?: readonly [number, number];
  /** Solved tile definitions row-major (`size * size`). */
  tiles: readonly { kind: PipeKind; solRot: 0 | 1 | 2 | 3 }[];
}

export const DIR_N = 1;
export const DIR_E = 2;
export const DIR_S = 4;
export const DIR_W = 8;

const BASE_MASK: Record<PipeKind, number> = {
  '.': 0,
  I: DIR_N | DIR_S,
  L: DIR_N | DIR_E,
  T: DIR_N | DIR_E | DIR_S,
  X: DIR_N | DIR_E | DIR_S | DIR_W
};

/** Rotate 4-bit NESW connection mask clockwise by `rot` quarter-turns. */
export function getPipeMask(kind: PipeKind, rot: number): number {
  let mask = BASE_MASK[kind];
  const steps = ((rot % 4) + 4) % 4;
  for (let i = 0; i < steps; i += 1) {
    mask = ((mask & 1 ? 2 : 0) | (mask & 2 ? 4 : 0) | (mask & 4 ? 8 : 0) | (mask & 8 ? 1 : 0));
  }
  return mask;
}

export interface FlowResult {
  connected: Set<number>;
  solved: boolean;
  gotBerry: boolean;
}

/** BFS from Freya's left-edge gate `(startRow, 0)` across mutually open pipe neighbors. */
export function computeTreatPathFlow(level: TreatPathLevelDef, rotations: readonly number[]): FlowResult {
  const { size, startRow, goalRow, berry, tiles } = level;
  const connected = new Set<number>();
  const startIdx = startRow * size;
  const startMask = getPipeMask(tiles[startIdx].kind, rotations[startIdx]);
  if ((startMask & DIR_W) === 0) return { connected, solved: false, gotBerry: false };

  const queue: number[] = [startIdx];
  connected.add(startIdx);
  const dirs: readonly [number, number, number, number][] = [
    [-1, 0, DIR_N, DIR_S], [0, 1, DIR_E, DIR_W], [1, 0, DIR_S, DIR_N], [0, -1, DIR_W, DIR_E]
  ];

  while (queue.length > 0) {
    const idx = queue.shift()!;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const mask = getPipeMask(tiles[idx].kind, rotations[idx]);
    for (const [dr, dc, outBit, inBit] of dirs) {
      if ((mask & outBit) === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nIdx = nr * size + nc;
      if (connected.has(nIdx)) continue;
      const nMask = getPipeMask(tiles[nIdx].kind, rotations[nIdx]);
      if ((nMask & inBit) !== 0) {
        connected.add(nIdx);
        queue.push(nIdx);
      }
    }
  }

  const goalIdx = goalRow * size + (size - 1);
  const goalMask = getPipeMask(tiles[goalIdx].kind, rotations[goalIdx]);
  const solved = connected.has(goalIdx) && (goalMask & DIR_E) !== 0;
  const gotBerry = Boolean(berry && connected.has(berry[0] * size + berry[1]));
  return { connected, solved, gotBerry };
}

/** Exact minimum clockwise quarter-turns from `rot` to match `solRot` respecting pipe symmetry. */
export function minTurnsToSolve(kind: PipeKind, curRot: number, solRot: number): number {
  if (kind === '.' || kind === 'X') return 0;
  if (kind === 'I') return ((solRot - curRot) % 2 + 2) % 2;
  return ((solRot - curRot) % 4 + 4) % 4;
}

/** Scramble every rotatable tile by 1–3 quarter-turns and guarantee puzzle does NOT start solved. */
export function scrambleTreatPath(level: TreatPathLevelDef): { rotations: number[]; angles: number[]; parMoves: number } {
  let rotations: number[] = [];
  for (let attempt = 0; attempt < 25; attempt += 1) {
    rotations = level.tiles.map((t) => {
      if (t.kind === '.' || t.kind === 'X') return t.solRot;
      const shift = t.kind === 'I' ? 1 : 1 + Math.floor(Math.random() * 3);
      return (t.solRot + shift) % 4;
    });
    if (!computeTreatPathFlow(level, rotations).solved) break;
  }
  const parMoves = Math.max(
    1,
    level.tiles.reduce((acc, t, i) => acc + minTurnsToSolve(t.kind, rotations[i], t.solRot), 0)
  );
  return { rotations, angles: rotations.map((r) => r * 90), parMoves };
}

