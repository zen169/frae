import type { UnblockFreyaLevelDef, YardBlockDef } from '../../utils/unblockFreyaLogic';

const F = (x: number): YardBlockDef => ({ id: 'freya', kind: 'freya', orient: 'h', x, y: 2, len: 2 });
const V = (id: string, x: number, y: number, len: 2 | 3, kind: YardBlockDef['kind'] = 'crate'): YardBlockDef =>
  ({ id, kind, orient: 'v', x, y, len });
const H = (id: string, x: number, y: number, len: 2 | 3, kind: YardBlockDef['kind'] = 'bench'): YardBlockDef =>
  ({ id, kind, orient: 'h', x, y, len });

/**
 * 10 curated 6×6 Rush Hour yard puzzles (Easy → Medium → Hard: par 3..18).
 * Every stage & exact BFS optimal `parMoves` is verified by the solver script.
 */
export const UNBLOCK_FREYA_LEVELS: readonly UnblockFreyaLevelDef[] = [
  {
    stage: 1, name: 'Gate Peek', parMoves: 3,
    blocks: [F(1), V('a', 3, 1, 2, 'bush'), V('b', 5, 2, 2, 'crate')]
  },
  {
    stage: 2, name: 'Sunny Porch', parMoves: 4,
    blocks: [F(0), V('a', 2, 1, 3, 'bench'), H('b', 2, 4, 2, 'crate'), V('c', 4, 1, 2, 'house')]
  },
  {
    stage: 3, name: 'Crate Shuffle', parMoves: 5,
    blocks: [
      F(1), V('a', 0, 1, 3, 'bush'), V('b', 3, 0, 3, 'bench'),
      H('c', 2, 3, 3, 'house'), V('d', 5, 1, 3, 'crate')
    ]
  },
  {
    stage: 4, name: 'Backyard Jam', parMoves: 6,
    blocks: [
      F(0), H('a', 3, 0, 3, 'bench'), V('b', 4, 3, 2, 'crate'), V('c', 2, 1, 2, 'bush'),
      H('d', 2, 5, 2, 'crate'), H('e', 1, 3, 3, 'bush'), H('f', 3, 1, 2, 'crate'),
      V('g', 5, 1, 2, 'house'), H('h', 0, 4, 3, 'house'), V('i', 5, 3, 2, 'house')
    ]
  },
  {
    stage: 5, name: 'Garden Gate', parMoves: 8,
    blocks: [
      F(1), V('a', 3, 1, 2, 'crate'), V('b', 1, 3, 2, 'crate'), H('c', 2, 4, 3, 'crate'),
      V('d', 5, 0, 3, 'bench'), H('e', 1, 5, 2, 'house'), V('f', 4, 0, 3, 'bench'),
      H('g', 3, 3, 3, 'house'), V('h', 0, 3, 2, 'crate')
    ]
  },
  {
    stage: 6, name: 'Bench Block', parMoves: 9,
    blocks: [
      F(0), H('a', 2, 1, 2, 'house'), V('b', 2, 2, 2, 'bench'), H('c', 1, 0, 2, 'bench'),
      V('d', 1, 4, 2, 'house'), V('e', 4, 2, 2, 'crate'), H('f', 3, 0, 2, 'bench'),
      V('g', 5, 0, 2, 'house'), H('h', 2, 5, 2, 'crate'), H('i', 4, 5, 2, 'bush'),
      H('j', 3, 4, 2, 'bush'), V('k', 5, 2, 3, 'bench')
    ]
  },
  {
    stage: 7, name: 'Cozy Courtyard', parMoves: 11,
    blocks: [
      F(1), V('a', 5, 1, 3, 'house'), V('b', 3, 2, 2, 'bench'), H('c', 3, 0, 2, 'bench'),
      H('d', 3, 4, 3, 'bench'), H('e', 1, 3, 2, 'bush'), V('f', 4, 1, 3, 'bush'),
      V('g', 0, 4, 2, 'crate'), H('h', 0, 1, 2, 'bench'), H('i', 1, 0, 2, 'house'),
      V('j', 2, 4, 2, 'house'), H('k', 3, 5, 2, 'crate')
    ]
  },
  {
    stage: 8, name: 'Hedge Maze', parMoves: 13,
    blocks: [
      F(2), V('a', 0, 3, 2, 'crate'), V('b', 1, 2, 3, 'house'), H('c', 2, 5, 2, 'bench'),
      H('d', 4, 5, 2, 'bench'), V('e', 2, 3, 2, 'bench'), V('f', 4, 0, 3, 'bench'),
      V('g', 5, 3, 2, 'bush'), H('h', 0, 1, 3, 'house'), H('i', 2, 0, 2, 'crate'),
      V('j', 5, 1, 2, 'crate'), H('k', 3, 3, 2, 'bush')
    ]
  },
  {
    stage: 9, name: 'Doghouse Dash', parMoves: 15,
    blocks: [
      F(1), H('a', 3, 4, 2, 'crate'), H('b', 1, 5, 2, 'house'), V('c', 4, 1, 3, 'crate'),
      V('d', 0, 2, 3, 'bush'), H('e', 4, 5, 2, 'house'), V('f', 0, 0, 2, 'house'),
      H('g', 1, 0, 3, 'bench'), V('h', 2, 3, 2, 'bush'), H('i', 2, 1, 2, 'house'),
      V('j', 5, 1, 2, 'bush')
    ]
  },
  {
    stage: 10, name: 'Grand Yard', parMoves: 18,
    blocks: [
      F(2), H('a', 3, 0, 3, 'bench'), V('b', 4, 1, 2, 'bench'), H('c', 4, 4, 2, 'bench'),
      V('d', 5, 2, 2, 'house'), H('e', 0, 3, 2, 'crate'), H('f', 3, 5, 2, 'bush'),
      V('g', 3, 3, 2, 'bench'), V('h', 2, 0, 2, 'crate'), V('i', 0, 4, 2, 'crate'),
      V('j', 2, 4, 2, 'bush'), H('k', 0, 1, 2, 'bush')
    ]
  }
];
