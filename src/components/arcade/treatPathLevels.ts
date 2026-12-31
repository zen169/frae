import type { PipeKind, TreatPathLevelDef } from '../../utils/treatPathLogic';

/** Compact shorthand parser: '.' empty, 'I0'/'I1' straight, 'L0..3' corner, 'T0..3' tee, 'X0' cross. */
function p(rows: readonly string[]): { kind: PipeKind; solRot: 0 | 1 | 2 | 3 }[] {
  const out: { kind: PipeKind; solRot: 0 | 1 | 2 | 3 }[] = [];
  for (const row of rows) {
    for (const token of row.trim().split(/\s+/)) {
      const kind = token[0] as PipeKind;
      const solRot = (Number(token[1] ?? '0') % 4) as 0 | 1 | 2 | 3;
      out.push({ kind, solRot });
    }
  }
  return out;
}

/**
 * 10 hand-crafted garden pipe puzzles (Stages 1–4: 4×4, Stages 5–10: 5×5).
 * Base orientations (`rot = 0`): I = N|S, L = N|E, T = N|E|S, X = N|E|S|W.
 * Verified via Node BFS solver for start→goal solvability and bonus berry reachability.
 */
export const TREAT_PATH_LEVELS: readonly TreatPathLevelDef[] = [
  {
    stage: 1, name: 'Sunny Stroll', size: 4, startRow: 1, goalRow: 2,
    tiles: p([
      '.  .  .  .',
      'I1 L2 .  .',
      '.  L0 I1 I1',
      '.  .  .  .'
    ])
  },
  {
    stage: 2, name: 'Garden Bend', size: 4, startRow: 0, goalRow: 3,
    tiles: p([
      'I1 I1 L2 . ',
      '.  .  I0 . ',
      '.  L1 L3 . ',
      '.  L0 I1 I1'
    ])
  },
  {
    stage: 3, name: 'Berry Detour', size: 4, startRow: 2, goalRow: 1, berry: [0, 1],
    tiles: p([
      '.  L1 L2 . ',
      '.  I0 T0 I1',
      'I1 T3 L3 . ',
      '.  .  .  .'
    ])
  },
  {
    stage: 4, name: 'Daisy Maze', size: 4, startRow: 3, goalRow: 0, berry: [1, 0],
    tiles: p([
      '.  L1 I1 I1',
      'L1 T2 .  . ',
      'I0 I0 .  . ',
      'L3 L3 .  .'
    ])
  },
  {
    stage: 5, name: 'Clover Crossing', size: 5, startRow: 2, goalRow: 2, berry: [0, 2],
    tiles: p([
      '.  .  L1 L2 . ',
      '.  .  I0 I0 . ',
      'I1 I1 T3 T3 I1',
      '.  .  .  .  . ',
      '.  .  .  .  .'
    ])
  },
  {
    stage: 6, name: 'Zigzag Yard', size: 5, startRow: 0, goalRow: 4, berry: [2, 4],
    tiles: p([
      'I1 L2 .  .  . ',
      '.  L0 I1 L2 . ',
      '.  .  .  I0 L2',
      '.  .  .  T0 L3',
      '.  .  .  L0 I1'
    ])
  },
  {
    stage: 7, name: 'Rosebush Loop', size: 5, startRow: 4, goalRow: 0, berry: [3, 4],
    tiles: p([
      '.  .  L1 I1 I1',
      '.  .  I0 .  . ',
      '.  L1 L3 .  . ',
      '.  I0 .  L1 L2',
      'I1 T3 I1 L3 .'
    ])
  },
  {
    stage: 8, name: 'Puppy Fountain', size: 5, startRow: 1, goalRow: 3, berry: [4, 1],
    tiles: p([
      '.  .  .  .  . ',
      'I1 L2 .  L1 L2',
      '.  I0 .  I0 I0',
      '.  T0 I1 L3 L0',
      '.  L0 .  .  .'
    ])
  },
  {
    stage: 9, name: 'Twin Hedges', size: 5, startRow: 0, goalRow: 4, berry: [0, 4],
    tiles: p([
      'I1 T1 I1 I1 L2',
      '.  I0 .  .  . ',
      '.  L0 I1 L2 . ',
      '.  .  .  I0 . ',
      '.  .  .  L0 I1'
    ])
  },
  {
    stage: 10, name: 'Golden Patio', size: 5, startRow: 2, goalRow: 0, berry: [4, 2],
    tiles: p([
      '.  .  .  L1 I1',
      '.  L1 I1 L3 . ',
      'I1 T2 .  .  . ',
      '.  I0 .  .  . ',
      '.  L0 I1 .  .'
    ])
  }
];
