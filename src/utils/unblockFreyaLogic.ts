import { UNBLOCK_FREYA_CONFIG } from '../config/arcadeConfig';

export type YardBlockKind = 'freya' | 'crate' | 'bench' | 'house' | 'bush';

export interface YardBlockDef {
  id: string;
  kind: YardBlockKind;
  orient: 'h' | 'v';
  x: number; // 0..5 top-left column
  y: number; // 0..5 top-left row
  len: 2 | 3;
}

export interface UnblockFreyaLevelDef {
  stage: number;
  name: string;
  parMoves: number; // Exact BFS optimal moves verified by solver script
  blocks: readonly YardBlockDef[];
}

export interface YardBlockPos {
  id: string;
  x: number;
  y: number;
}

const SIZE = UNBLOCK_FREYA_CONFIG.gridSize;

export function buildOccupancyGrid(blocks: readonly YardBlockDef[], excludeId?: string): string[][] {
  const grid = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ''));
  for (const b of blocks) {
    if (b.id === excludeId) continue;
    for (let k = 0; k < b.len; k += 1) {
      const gx = b.orient === 'h' ? b.x + k : b.x;
      const gy = b.orient === 'v' ? b.y + k : b.y;
      if (gy >= 0 && gy < SIZE && gx >= 0 && gx < SIZE) grid[gy][gx] = b.id;
    }
  }
  return grid;
}

/** Exact inclusive slide bounds `[minPos, maxPos]` along the block's fixed row (`h`) or column (`v`). */
export function getBlockSlideBounds(blocks: readonly YardBlockDef[], blockId: string): { min: number; max: number } {
  const b = blocks.find((item) => item.id === blockId);
  if (!b) return { min: 0, max: 0 };
  const grid = buildOccupancyGrid(blocks, b.id);
  const start = b.orient === 'h' ? b.x : b.y;
  let min = start;
  let max = start;

  while (min > 0) {
    const checkX = b.orient === 'h' ? min - 1 : b.x;
    const checkY = b.orient === 'v' ? min - 1 : b.y;
    if (grid[checkY][checkX] !== '') break;
    min -= 1;
  }
  while (max + b.len < SIZE) {
    const checkX = b.orient === 'h' ? max + b.len : b.x;
    const checkY = b.orient === 'v' ? max + b.len : b.y;
    if (grid[checkY][checkX] !== '') break;
    max += 1;
  }
  return { min, max };
}

export function moveYardBlock(blocks: readonly YardBlockDef[], blockId: string, nextCoord: number): YardBlockDef[] | null {
  const b = blocks.find((item) => item.id === blockId);
  if (!b) return null;
  const { min, max } = getBlockSlideBounds(blocks, blockId);
  const clamped = Math.max(min, Math.min(max, Math.round(nextCoord)));
  const current = b.orient === 'h' ? b.x : b.y;
  if (clamped === current) return null;
  return blocks.map((item) =>
    item.id !== blockId ? item : b.orient === 'h' ? { ...item, x: clamped } : { ...item, y: clamped }
  );
}

export function isFreyaUnblocked(blocks: readonly YardBlockDef[]): boolean {
  const freya = blocks.find((b) => b.kind === 'freya');
  return Boolean(freya && freya.y === UNBLOCK_FREYA_CONFIG.exitRow && freya.x >= UNBLOCK_FREYA_CONFIG.exitCol);
}

