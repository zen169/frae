import { Box3, type Object3D } from 'three';
import { FOOD_ITEMS } from './foodCatalog';
import { preloadGlbUrls } from './customAssetLoader';

export type DishKind = 'plate' | 'bowl' | 'crate' | 'pedestal';

export const DISH_GLB_PATHS: Record<DishKind, string> = {
  plate: '/models/dishes/plate_ceramic.glb',
  bowl: '/models/dishes/bowl_ceramic.glb',
  crate: '/models/dishes/crate_wood.glb',
  pedestal: '/models/dishes/cake_stand.glb'
};

export const BASKET_SHOP_GLB_PATH = '/models/dishes/basket_shop.glb';

export const DISH_BY_FOOD: Record<string, DishKind> = {
  salmon: 'plate',
  steak: 'plate',
  fried_chicken: 'bowl',
  shrimp: 'plate',
  meatball: 'bowl',
  banana: 'crate',
  strawberry: 'bowl',
  watermelon: 'plate',
  blueberry: 'bowl',
  carrot: 'crate',
  bone: 'crate',
  star_biscuit: 'pedestal',
  pretzel: 'plate',
  heart_biscuit: 'pedestal',
  doggy_donut: 'pedestal'
};

const FALLBACK_DISHES: readonly DishKind[] = ['bowl', 'plate', 'crate'];

export function getFoodDishKind(foodId: string, idx = 0): DishKind {
  return DISH_BY_FOOD[foodId] ?? FALLBACK_DISHES[idx % FALLBACK_DISHES.length];
}

/** Preloads all 15 food `.glb`s + 4 dish `.glb`s (~400 KB total) quietly once per session. */
export function preloadAllKitchenGlbs(): Promise<void> {
  const urls: (string | null | undefined)[] = [
    DISH_GLB_PATHS.plate,
    DISH_GLB_PATHS.bowl,
    DISH_GLB_PATHS.crate,
    DISH_GLB_PATHS.pedestal,
    BASKET_SHOP_GLB_PATH,
    ...FOOD_ITEMS.map((f) => f.glbPath)
  ];
  return preloadGlbUrls(urls, 'kitchen_foods_and_dishes');
}

/** Mutable DOM/animation snapshot for a single Kitchen carousel plate slot (zero React re-renders/frame). */
export interface KitchenPlateSlotRef {
  key: string;
  foodId: string;
  glbPath: string | null;
  glbScale: number | [number, number, number];
  plateAnchorEl: HTMLElement | null;
  plateBounceEl: HTMLElement | null;
  foodAnimEl: HTMLElement | null;
  badgeEl: HTMLElement | null;
  isFoodHidden: boolean;
  isVisibleSlot: boolean;
}

/** Mutable DOM snapshot for one Food Store shelf slot (`[data-store-slot]`). */
export interface StoreShelfSlotRef {
  key: string;
  foodId: string;
  glbPath: string | null;
  glbScale: number | [number, number, number];
  dishKind: DishKind;
  isLocked: boolean;
  slotEl: HTMLElement | null;
  buttonEl: HTMLElement | null;
}

/** Mutable live drag/flight transform mirrored from `useFoodDrag` into `DraggedFood3D` at 60fps. */
export interface FoodDragVisualRef {
  active: boolean;
  phase: 'idle' | 'dragging' | 'returning' | 'feeding' | 'catching';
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

export interface ModelBoundsY {
  minY: number;
  maxY: number;
  width: number;
}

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
const BOUNDS_CACHE = new Map<string, ModelBoundsY>();

/** Computes & caches an unscaled model's local Y bounds and X/Z span so foods sit flush on dishes. */
export function getCachedModelBounds(cacheKey: string, obj: Object3D): ModelBoundsY {
  const cached = BOUNDS_CACHE.get(cacheKey);
  if (cached) return cached;
  obj.updateMatrixWorld(true);
  SCRATCH_BOX.setFromObject(obj);
  const bounds: ModelBoundsY = {
    minY: Number.isFinite(SCRATCH_BOX.min.y) ? SCRATCH_BOX.min.y : -0.15,
    maxY: Number.isFinite(SCRATCH_BOX.max.y) ? SCRATCH_BOX.max.y : 0.15,
    width: Number.isFinite(SCRATCH_BOX.max.x - SCRATCH_BOX.min.x)
      ? Math.max(0.1, SCRATCH_BOX.max.x - SCRATCH_BOX.min.x)
      : 0.3
  };
  BOUNDS_CACHE.set(cacheKey, bounds);
  return bounds;
}
