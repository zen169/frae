import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  MathUtils,
  type Group,
  type Object3D,
  type PerspectiveCamera
} from 'three';
import { getCachedGlbClone, loadOptionalGlb, setObjectRenderOrder } from '../../utils/customAssetLoader';
import {
  BASKET_SHOP_GLB_PATH,
  DISH_GLB_PATHS,
  getCachedModelBounds,
  preloadAllKitchenGlbs,
  type DishKind,
  type StoreShelfSlotRef
} from '../../utils/kitchenTray3D';
import type { BasketHopEvent, BasketImpactEvent } from './FoodStoreCart';

export interface StoreFlying3D {
  id: number;
  foodId: string;
  glbPath: string | null;
  glbScale: number | [number, number, number];
  startX: number;
  startY: number;
  midX: number;
  peakY: number;
  endX: number;
  endY: number;
  spinDir: -1 | 1;
  startedAt: number;
  durationMs: number;
}

export interface StoreBasket3DItem {
  id: number;
  foodId: string;
  glbPath: string | null;
  glbScale: number | [number, number, number];
  slotIdx: number;
  addedAt: number;
}

interface FoodStoreCanvas3DProps {
  overlayRef: React.RefObject<HTMLDivElement>;
  storeSlotsRef: React.MutableRefObject<Map<string, StoreShelfSlotRef>>;
  slotVersion: number;
  flyingItems: readonly StoreFlying3D[];
  basketItems: readonly StoreBasket3DItem[];
  basketRef: React.RefObject<HTMLDivElement>;
  basketImpact: BasketImpactEvent | null;
  basketHop: BasketHopEvent | null;
}

/** Local cavity slots nestled INSIDE `basket_shop.glb` (floor ~0.029, top rim ~0.245, X[-0.20..0.20], Z[-0.11..0.11]). */
const BASKET_CAVITY_SLOTS: readonly { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number }[] = [
  { x: -0.11, y: 0.09, z: -0.04, rx: 0.12, ry:  0.25, rz: -0.22, scale: 0.86 },
  { x:  0.11, y: 0.09, z: -0.03, rx: 0.08, ry: -0.22, rz:  0.20, scale: 0.86 },
  { x:  0.00, y: 0.09, z:  0.03, rx: 0.14, ry:  0.10, rz: -0.12, scale: 0.90 },
  { x:  0.14, y: 0.13, z:  0.04, rx: 0.10, ry: -0.30, rz:  0.26, scale: 0.84 },
  { x: -0.13, y: 0.14, z:  0.04, rx: 0.16, ry:  0.18, rz: -0.28, scale: 0.84 },
  { x:  0.04, y: 0.15, z: -0.04, rx: 0.08, ry: -0.15, rz:  0.18, scale: 0.86 },
  { x: -0.05, y: 0.16, z:  0.02, rx: 0.10, ry:  0.08, rz:  0.10, scale: 0.88 },
  { x:  0.09, y: 0.19, z:  0.01, rx: 0.12, ry: -0.24, rz:  0.22, scale: 0.82 },
  { x: -0.09, y: 0.19, z: -0.02, rx: 0.14, ry:  0.26, rz: -0.16, scale: 0.82 },
  { x:  0.00, y: 0.21, z:  0.00, rx: 0.10, ry:  0.04, rz: -0.08, scale: 0.86 }
];

const DISH_TILT_X: Record<DishKind, number> = { plate: 0.28, bowl: 0.22, crate: 0.18, pedestal: 0.16 };
const DISH_SEAT_OFFSET: Record<DishKind, { yFactor: number; zOff: number; foodScale: number; foodTiltX: number }> = {
  plate:    { yFactor: 0.92, zOff: 0.01, foodScale: 0.72, foodTiltX: -0.22 },
  bowl:     { yFactor: 0.56, zOff: 0.00, foodScale: 0.68, foodTiltX: -0.16 },
  crate:    { yFactor: 0.36, zOff: 0.00, foodScale: 0.70, foodTiltX: -0.14 },
  pedestal: { yFactor: 0.98, zOff: 0.00, foodScale: 0.68, foodTiltX: -0.14 }
};

const STORE_DEPTH_M = 5.0;
const DISH_RENDER_ORDER = 10;
const FLY_RENDER_ORDER = 40;
const HOP_DURATION_MS = 540;
const IMPACT_DURATION_MS = 340;
const HOP_KEYS = [0, 0.12, 0.42, 0.72, 0.88, 1];
const HOP_Y = [0, -4, 48, -4, 6, 0];
const HOP_SX = [1, 1.05, 1.12, 1.10, 0.97, 1];
const HOP_SY = [1, 0.94, 1.12, 0.87, 1.05, 1];
const HOP_ROT = [0, -0.025, 0.11, -0.04, 0.015, 0];

function sampleKeyframes(keys: readonly number[], vals: readonly number[], t: number): number {
  if (t <= 0) return vals[0];
  if (t >= 1) return vals[vals.length - 1];
  for (let i = 0; i < keys.length - 1; i += 1) {
    if (t <= keys[i + 1]) {
      const u = (t - keys[i]) / Math.max(1e-4, keys[i + 1] - keys[i]);
      const s = u * u * (3 - 2 * u);
      return vals[i] + (vals[i + 1] - vals[i]) * s;
    }
  }
  return vals[vals.length - 1];
}

export function getBasket3DSlotTargetOffset(slotIdx: number): { xRatio: number; yRatio: number } {
  const s = BASKET_CAVITY_SLOTS[slotIdx % BASKET_CAVITY_SLOTS.length];
  return { xRatio: 0.5 + s.x * 1.15, yRatio: 0.36 };
}

/**
 * Single transparent WebGL `<Canvas>` powering the 100% 3D Food Store:
 * real 3D clay dishes & foods resting cleanly on both painted shelves, 3D parabolic buy arcs,
 * AND the true 3D slatted `basket_shop.glb` with genuine WebGL depth occlusion for piled 3D items!
 */
export function FoodStoreCanvas3D(props: FoodStoreCanvas3DProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[15]" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 36, near: 0.1, far: 24, position: [0, 0, STORE_DEPTH_M] }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.06
        }}
      >
        <ambientLight intensity={0.62} color="#FFF6E8" />
        <hemisphereLight args={['#FFF7EA', '#BA8B61', 0.85]} />
        <directionalLight position={[-2.4, 3.2, 4.2]} intensity={1.75} color="#FFE9C8" />
        <directionalLight position={[2.2, 1.4, 2.5]} intensity={0.65} color="#F2E8FF" />
        <FoodStoreScene3D {...props} />
      </Canvas>
    </div>
  );
}

interface SlotHandle {
  key: string;
  slotGroup: Group | null;
  dishPivot: Group | null;
  foodPivot: Group | null;
  dishKind: DishKind;
  dishWidth: number;
  dishMaxY: number;
  foodMinY: number;
  hasFood: boolean;
}

function FoodStoreScene3D({
  overlayRef, storeSlotsRef, slotVersion, flyingItems, basketItems, basketRef, basketImpact, basketHop
}: FoodStoreCanvas3DProps) {
  const [assetsReady, setAssetsReady] = useState(() => Boolean(getCachedGlbClone(DISH_GLB_PATHS.plate)));
  const [basketObj, setBasketObj] = useState<Object3D | null>(() => getCachedGlbClone(BASKET_SHOP_GLB_PATH));
  const [slotList, setSlotList] = useState<Array<{ key: string; foodId: string; glbPath: string | null; dishKind: DishKind }>>([]);
  const slotHandlesRef = useRef<Map<string, SlotHandle>>(new Map());
  const flyRefs = useRef<Map<number, Group>>(new Map());
  const basketGroupRef = useRef<Group>(null);
  const hopStateRef = useRef<{ startedAt: number; dir: -1 | 1 } | null>(null);
  const impactStateRef = useRef<{ startedAt: number; dir: -1 | 1 } | null>(null);

  useEffect(() => {
    let alive = true;
    void preloadAllKitchenGlbs().then(() => {
      if (!alive) return;
      setAssetsReady(true);
      setBasketObj((prev) => prev ?? getCachedGlbClone(BASKET_SHOP_GLB_PATH));
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (basketHop) hopStateRef.current = { startedAt: performance.now(), dir: basketHop.dir };
  }, [basketHop]);

  useEffect(() => {
    if (basketImpact) impactStateRef.current = { startedAt: performance.now(), dir: basketImpact.dir };
  }, [basketImpact]);

  useEffect(() => {
    const next: Array<{ key: string; foodId: string; glbPath: string | null; dishKind: DishKind }> = [];
    storeSlotsRef.current.forEach((s) => {
      next.push({ key: s.key, foodId: s.foodId, glbPath: s.glbPath, dishKind: s.dishKind });
    });
    setSlotList(next);
  }, [storeSlotsRef, slotVersion]);

  useFrame(({ camera, gl }) => {
    const pCam = camera as PerspectiveCamera;
    const rootRect = overlayRef.current?.getBoundingClientRect() ?? gl.domElement.getBoundingClientRect();
    if (rootRect.width <= 0 || rootRect.height <= 0) return;

    const halfH = Math.tan(MathUtils.degToRad(pCam.fov || 36) * 0.5) * STORE_DEPTH_M;
    const halfW = halfH * (rootRect.width / rootRect.height);
    const pxToWorld = (halfH * 2) / rootRect.height;
    const toWorldX = (pxX: number) => ((pxX / rootRect.width) * 2 - 1) * halfW;
    const toWorldY = (pxY: number) => -((pxY / rootRect.height) * 2 - 1) * halfH;

    // 1. Shelf dishes & foods (tracks live sliding DOM rects!)
    const slots = storeSlotsRef.current;
    slotHandlesRef.current.forEach((h) => {
      const s = slots.get(h.key);
      const sg = h.slotGroup;
      if (!s || !sg || !s.slotEl || !assetsReady) { if (sg) sg.visible = false; return; }
      const sr = s.slotEl.getBoundingClientRect();
      if (sr.width <= 1 || sr.height <= 1) { sg.visible = false; return; }
      const cxPx = sr.left - rootRect.left + sr.width * 0.5;
      const basePx = sr.bottom - rootRect.top - 4;
      if (cxPx < -120 || cxPx > rootRect.width + 120) { sg.visible = false; return; }
      sg.visible = true;
      sg.position.set(toWorldX(cxPx), toWorldY(basePx), 0);

      const dishScale = Math.max(0.001, (sr.width * 0.96 * pxToWorld) / h.dishWidth);
      if (h.dishPivot) {
        h.dishPivot.rotation.set(DISH_TILT_X[h.dishKind], 0, 0);
        h.dishPivot.scale.setScalar(dishScale);
      }
      if (h.foodPivot && h.hasFood) {
        h.foodPivot.visible = true;
        const cfg = DISH_SEAT_OFFSET[h.dishKind];
        const rawS = s.glbScale;
        const gx = Array.isArray(rawS) ? rawS[0] : rawS;
        const gy = Array.isArray(rawS) ? rawS[1] : rawS;
        const gz = Array.isArray(rawS) ? rawS[2] : rawS;
        const baseFoodS = ((h.dishWidth * cfg.foodScale) / 0.30) * (s.isLocked ? 0.86 : 1);
        const sy = gy * baseFoodS;
        h.foodPivot.position.set(0, h.dishMaxY * cfg.yFactor - h.foodMinY * sy, cfg.zOff);
        h.foodPivot.rotation.set(cfg.foodTiltX, 0, 0);
        h.foodPivot.scale.set(gx * baseFoodS, sy, gz * baseFoodS);
      }
    });

    // 2. Falling 3D parabolic duplicates dropping straight into the real 3D basket cavity
    const now = performance.now();
    for (const item of flyingItems) {
      const grp = flyRefs.current.get(item.id);
      if (!grp) continue;
      const t = MathUtils.clamp((now - item.startedAt) / item.durationMs, 0, 1);
      const inv = 1 - t;
      const pxX = inv * inv * item.startX + 2 * inv * t * item.midX + t * t * item.endX;
      const pxY = inv * inv * item.startY + 2 * inv * t * item.peakY + t * t * item.endY;
      const scArc = MathUtils.lerp(1.05, 0.72, t * t) + Math.sin(Math.PI * t) * 0.16;
      const gs = Array.isArray(item.glbScale) ? item.glbScale[0] : item.glbScale;
      grp.position.set(toWorldX(pxX), toWorldY(pxY), 0.35);
      grp.rotation.set(0.18, t * Math.PI * 0.5 * item.spinDir, -t * 0.5 * item.spinDir);
      grp.scale.setScalar((56 * pxToWorld / 0.30) * gs * scArc);
    }

    // 3. True 3D slatted `basket_shop.glb` + nested piled 3D items (genuine WebGL depth occlusion!)
    const bg = basketGroupRef.current;
    const cartEl = basketRef.current;
    if (bg && cartEl && basketObj) {
      bg.visible = true;
      const cr = cartEl.getBoundingClientRect();
      const cxPx = cr.left - rootRect.left + cr.width * 0.5;
      const bottomPx = cr.bottom - rootRect.top - 10;
      let hopY = 0, sx = 1, sy = 1, rz = 0;

      if (hopStateRef.current) {
        const u = (now - hopStateRef.current.startedAt) / HOP_DURATION_MS;
        if (u >= 1) hopStateRef.current = null;
        else {
          hopY = sampleKeyframes(HOP_KEYS, HOP_Y, u) * pxToWorld;
          sx = sampleKeyframes(HOP_KEYS, HOP_SX, u);
          sy = sampleKeyframes(HOP_KEYS, HOP_SY, u);
          rz = sampleKeyframes(HOP_KEYS, HOP_ROT, u) * hopStateRef.current.dir;
        }
      } else if (impactStateRef.current) {
        const u = (now - impactStateRef.current.startedAt) / IMPACT_DURATION_MS;
        if (u >= 1) impactStateRef.current = null;
        else {
          hopY = sampleKeyframes([0, 0.28, 0.65, 1], [0, -7, 3.5, 0], u) * pxToWorld;
          sx = sampleKeyframes([0, 0.28, 0.65, 1], [1, 1.07, 0.98, 1], u);
          sy = sampleKeyframes([0, 0.28, 0.65, 1], [1, 0.90, 1.04, 1], u);
          rz = sampleKeyframes([0, 0.28, 0.65, 1], [0, -0.08, 0.03, 0], u) * impactStateRef.current.dir;
        }
      }

      const bBounds = getCachedModelBounds(BASKET_SHOP_GLB_PATH, basketObj);
      const basketScale = Math.max(0.001, (cr.width * 0.98 * pxToWorld) / Math.max(0.2, bBounds.width));
      bg.position.set(toWorldX(cxPx), toWorldY(bottomPx) + hopY, 0.05);
      bg.rotation.set(0.26, 0, rz);
      bg.scale.set(basketScale * sx, basketScale * sy, basketScale * sx);
    }
  });

  if (!assetsReady) return null;

  return (
    <group name="FoodStoreScene3D">
      {slotList.map((item) => (
        <StoreSlot3D key={item.key} slotKey={item.key} foodId={item.foodId} glbPath={item.glbPath} dishKind={item.dishKind} handlesRef={slotHandlesRef} />
      ))}

      {flyingItems.map((item) => (
        <MiniFood3D
          key={`fly-${item.id}`}
          glbPath={item.glbPath}
          renderOrder={FLY_RENDER_ORDER}
          onRef={(g) => { if (g) flyRefs.current.set(item.id, g); else flyRefs.current.delete(item.id); }}
        />
      ))}

      <group ref={basketGroupRef} name="ShopBasket3D" visible={false}>
        {basketObj && <primitive object={basketObj} />}
        {basketItems.map((item) => {
          const slot = BASKET_CAVITY_SLOTS[item.slotIdx % BASKET_CAVITY_SLOTS.length];
          const gs = Array.isArray(item.glbScale) ? item.glbScale[0] : item.glbScale;
          return (
            <group
              key={`bsk-${item.id}`}
              position={[slot.x, slot.y, slot.z]}
              rotation={[slot.rx, slot.ry, slot.rz]}
              scale={0.62 * gs * slot.scale}
            >
              <MiniFood3D glbPath={item.glbPath} renderOrder={DISH_RENDER_ORDER + 2} />
            </group>
          );
        })}
      </group>
    </group>
  );
}

function StoreSlot3D({
  slotKey, foodId, glbPath, dishKind, handlesRef
}: {
  slotKey: string; foodId: string; glbPath: string | null; dishKind: DishKind;
  handlesRef: React.MutableRefObject<Map<string, SlotHandle>>;
}) {
  const slotGroupRef = useRef<Group>(null);
  const dishPivotRef = useRef<Group>(null);
  const foodPivotRef = useRef<Group>(null);
  const dishPath = DISH_GLB_PATHS[dishKind];

  const [dishObj, setDishObj] = useState<Object3D | null>(() => {
    const o = getCachedGlbClone(dishPath);
    if (o) setObjectRenderOrder(o, DISH_RENDER_ORDER);
    return o;
  });
  const [foodObj, setFoodObj] = useState<Object3D | null>(() => {
    const o = getCachedGlbClone(glbPath);
    if (o) setObjectRenderOrder(o, DISH_RENDER_ORDER + 2);
    return o;
  });

  useEffect(() => {
    if (dishObj) return undefined;
    let alive = true;
    void loadOptionalGlb(dishPath, `StoreDish_${dishKind}`).then((o) => {
      if (!alive || !o) return;
      setObjectRenderOrder(o, DISH_RENDER_ORDER);
      setDishObj(o);
    });
    return () => { alive = false; };
  }, [dishKind, dishObj, dishPath]);

  useEffect(() => {
    if (!glbPath || foodObj) return undefined;
    let alive = true;
    void loadOptionalGlb(glbPath, `StoreFood_${foodId}`).then((o) => {
      if (!alive || !o) return;
      setObjectRenderOrder(o, DISH_RENDER_ORDER + 2);
      setFoodObj(o);
    });
    return () => { alive = false; };
  }, [foodId, foodObj, glbPath]);

  useEffect(() => {
    const db = dishObj ? getCachedModelBounds(dishPath, dishObj) : { minY: 0, maxY: 0.06, width: 0.42 };
    const fb = glbPath && foodObj ? getCachedModelBounds(glbPath, foodObj) : { minY: -0.15, maxY: 0.15, width: 0.3 };
    handlesRef.current.set(slotKey, {
      key: slotKey, slotGroup: slotGroupRef.current, dishPivot: dishPivotRef.current, foodPivot: foodPivotRef.current,
      dishKind, dishWidth: db.width, dishMaxY: db.maxY, foodMinY: fb.minY, hasFood: Boolean(foodObj)
    });
    return () => { handlesRef.current.delete(slotKey); };
  }, [dishKind, dishObj, dishPath, foodObj, glbPath, handlesRef, slotKey]);

  return (
    <group ref={slotGroupRef} visible={false}>
      <group ref={dishPivotRef}>
        {dishObj && <primitive object={dishObj} />}
        <group ref={foodPivotRef} visible={false}>
          {foodObj && <primitive object={foodObj} />}
        </group>
      </group>
    </group>
  );
}

function MiniFood3D({ glbPath, renderOrder, onRef }: { glbPath: string | null; renderOrder: number; onRef?: (g: Group | null) => void }) {
  const [obj, setObj] = useState<Object3D | null>(() => {
    const c = getCachedGlbClone(glbPath);
    if (c) setObjectRenderOrder(c, renderOrder);
    return c;
  });

  useEffect(() => {
    if (!glbPath || obj) return undefined;
    let alive = true;
    void loadOptionalGlb(glbPath, 'StoreMiniFood').then((c) => {
      if (!alive || !c) return;
      setObjectRenderOrder(c, renderOrder);
      setObj(c);
    });
    return () => { alive = false; };
  }, [glbPath, obj, renderOrder]);

  if (!obj) return null;
  return (
    <group ref={onRef} renderOrder={renderOrder}>
      <primitive object={obj} />
    </group>
  );
}
