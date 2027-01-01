import { Box3, type Object3D } from 'three';

/** Mutable DOM/animation snapshot for a single Kitchen carousel plate slot (zero React re-renders/frame). */
export interface KitchenPlateSlotRef {
  key: string;
  foodId: string;
  glbPath: string | null;
  glbScale: number | [number, number, number];
  plateAnchorEl: HTMLElement | null;
  plateBounceEl: HTMLElement | null;
  foodAnimEl: HTMLElement | null;
  isFoodHidden: boolean;
  isVisibleSlot: boolean;
}

/** Mutable live drag/flight transform mirrored from `useFoodDrag` into `DraggedFood3D` at 60fps. */
export interface FoodDragVisualRef {
  active: boolean;
  phase: 'idle' | 'dragging' | 'returning' | 'feeding';
  foodId: string | null;
  clientX: number;
  clientY: number;
  scale: number;
  rotateDeg: number;
  opacity: number;
  flightT: number;
  startDepthT: number;
}

export interface ParsedCssTransform2D {
  rotRad: number;
  scaleX: number;
  scaleY: number;
  tx: number;
  ty: number;
}

export interface LoadedTray3DState {
  plateReady: boolean;
  foodIds: ReadonlySet<string>;
}

export const EMPTY_LOADED_TRAY_3D: LoadedTray3DState = {
  plateReady: false,
  foodIds: new Set<string>()
};

export function createFoodDragVisualRef(): FoodDragVisualRef {
  return {
    active: false,
    phase: 'idle',
    foodId: null,
    clientX: 0,
    clientY: 0,
    scale: 1,
    rotateDeg: 0,
    opacity: 1,
    flightT: 0,
    startDepthT: 0
  };
}

/** Zero-allocation parser for CSS `matrix(a, b, c, d, tx, ty)` computed transforms. */
export function parseCssTransform2D(el: HTMLElement | null, out: ParsedCssTransform2D): void {
  out.rotRad = 0;
  out.scaleX = 1;
  out.scaleY = 1;
  out.tx = 0;
  out.ty = 0;
  if (!el) return;
  const raw = window.getComputedStyle(el).transform;
  if (!raw || raw === 'none') return;
  const start = raw.indexOf('(');
  const end = raw.indexOf(')');
  if (start < 0 || end <= start) return;
  const parts = raw.slice(start + 1, end).split(',');
  if (parts.length < 6) return;
  const a = Number.parseFloat(parts[0]) || 0;
  const b = Number.parseFloat(parts[1]) || 0;
  const c = Number.parseFloat(parts[2]) || 0;
  const d = Number.parseFloat(parts[3]) || 0;
  const tx = Number.parseFloat(parts[4]) || 0;
  const ty = Number.parseFloat(parts[5]) || 0;
  out.rotRad = Math.atan2(b, a);
  out.scaleX = Math.hypot(a, b) || 1;
  out.scaleY = Math.hypot(c, d) || 1;
  out.tx = tx;
  out.ty = ty;
}

const SCRATCH_BOX = new Box3();
const MIN_Y_CACHE = new Map<string, number>();

/** Computes & caches an unscaled model's local bottom Y so it sits flush inside the ceramic plate well. */
export function getCachedModelMinY(cacheKey: string, obj: Object3D): number {
  const cached = MIN_Y_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;
  obj.updateMatrixWorld(true);
  SCRATCH_BOX.setFromObject(obj);
  const minY = Number.isFinite(SCRATCH_BOX.min.y) ? SCRATCH_BOX.min.y : -0.15;
  MIN_Y_CACHE.set(cacheKey, minY);
  return minY;
}

