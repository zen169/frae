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
  DISH_GLB_PATHS,
  getCachedModelBounds,
  parseCssTransform2D,
  preloadAllKitchenGlbs,
  type DishKind,
  type ParsedCssTransform2D,
  type StoreShelfSlotRef
} from '../../utils/kitchenTray3D';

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
  basketBounceElRef: React.RefObject<HTMLDivElement>;
}

const PILE_SLOTS: readonly { x: number; y: number; rotZ: number; rotY: number; scale: number; zOff: number }[] = [
  { x: 58,  y: 74, rotZ: -0.24, rotY: 0.25,  scale: 0.92, zOff: -0.05 },
  { x: 112, y: 76, rotZ: 0.22,  rotY: -0.2,  scale: 0.92, zOff: -0.04 },
  { x: 85,  y: 72, rotZ: -0.1,  rotY: 0.12,  scale: 0.96, zOff: -0.01 },
  { x: 140, y: 72, rotZ: 0.28,  rotY: -0.3,  scale: 0.90, zOff: -0.06 },
  { x: 66,  y: 59, rotZ: -0.3,  rotY: 0.18,  scale: 0.94, zOff: 0.02 },
  { x: 126, y: 60, rotZ: 0.24,  rotY: -0.18, scale: 0.94, zOff: 0.01 },
  { x: 96,  y: 57, rotZ: 0.1,   rotY: 0.08,  scale: 0.98, zOff: 0.04 },
  { x: 48,  y: 56, rotZ: -0.18, rotY: 0.28,  scale: 0.88, zOff: -0.02 },
  { x: 144, y: 55, rotZ: 0.32,  rotY: -0.26, scale: 0.88, zOff: -0.02 },
  { x: 84,  y: 47, rotZ: -0.14, rotY: 0.1,   scale: 0.92, zOff: 0.06 }
];

const DISH_TILT_X: Record<DishKind, number> = {
  plate: 0.28,
  bowl: 0.22,
  crate: 0.18,
  pedestal: 0.16
};

const DISH_SEAT_OFFSET: Record<DishKind, { yFactor: number; zOff: number; foodScale: number; foodTiltX: number }> = {
  plate:    { yFactor: 0.92, zOff: 0.01, foodScale: 0.72, foodTiltX: -0.22 },
  bowl:     { yFactor: 0.56, zOff: 0.00, foodScale: 0.68, foodTiltX: -0.16 },
  crate:    { yFactor: 0.36, zOff: 0.00, foodScale: 0.70, foodTiltX: -0.14 },
  pedestal: { yFactor: 0.98, zOff: 0.00, foodScale: 0.68, foodTiltX: -0.14 }
};

const STORE_DEPTH_M = 5.0;
const DISH_RENDER_ORDER = 10;
const FLY_RENDER_ORDER = 40;
const BASKET_XFORM: ParsedCssTransform2D = { rotRad: 0, scaleX: 1, scaleY: 1, tx: 0, ty: 0 };

export function getBasket3DSlotTargetOffset(slotIdx: number): { xRatio: number; yRatio: number } {
  const s = PILE_SLOTS[slotIdx % PILE_SLOTS.length];
  return { xRatio: s.x / 204, yRatio: (s.y - 12) / 122 };
}

/**
 * Single transparent WebGL `<Canvas>` powering the 100% 3D Food Store:
 * real 3D clay dishes & foods resting cleanly on both painted shelves (both outgoing & incoming
 * stalls slide live via DOM rects), 3D parabolic buy arcs, and 3D miniature foods piled inside the basket!
 */
export function FoodStoreCanvas3D({
  overlayRef, storeSlotsRef, slotVersion, flyingItems, basketItems, basketRef, basketBounceElRef
}: FoodStoreCanvas3DProps) {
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
        <FoodStoreScene3D
          overlayRef={overlayRef}
          storeSlotsRef={storeSlotsRef}
          slotVersion={slotVersion}
          flyingItems={flyingItems}
          basketItems={basketItems}
          basketRef={basketRef}
          basketBounceElRef={basketBounceElRef}
        />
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
  overlayRef, storeSlotsRef, slotVersion, flyingItems, basketItems, basketRef, basketBounceElRef
}: FoodStoreCanvas3DProps) {
  const [assetsReady, setAssetsReady] = useState(() => Boolean(getCachedGlbClone(DISH_GLB_PATHS.plate)));
  const [slotList, setSlotList] = useState<Array<{ key: string; foodId: string; glbPath: string | null; dishKind: DishKind }>>([]);
  const slotHandlesRef = useRef<Map<string, SlotHandle>>(new Map());
  const flyRefs = useRef<Map<number, Group>>(new Map());
  const basketRefs = useRef<Map<number, Group>>(new Map());

  useEffect(() => {
    let alive = true;
    void preloadAllKitchenGlbs().then(() => { if (alive) setAssetsReady(true); });
    return () => { alive = false; };
  }, []);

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

    // 1. Shelf dishes & foods (tracks both outgoing & incoming stalls seamlessly during slide!)
    const slots = storeSlotsRef.current;
    slotHandlesRef.current.forEach((h) => {
      const s = slots.get(h.key);
      const sg = h.slotGroup;
      if (!s || !sg || !s.slotEl || !assetsReady) {
        if (sg) sg.visible = false;
        return;
      }
      const sr = s.slotEl.getBoundingClientRect();
      if (sr.width <= 1 || sr.height <= 1) {
        sg.visible = false;
        return;
      }
      const cxPx = sr.left - rootRect.left + sr.width * 0.5;
      const basePx = sr.bottom - rootRect.top - 4;
      if (cxPx < -120 || cxPx > rootRect.width + 120) {
        sg.visible = false;
        return;
      }
      sg.visible = true;
      sg.position.set(toWorldX(cxPx), toWorldY(basePx), 0);

      const dishTargetW = sr.width * 0.96 * pxToWorld;
      const dishScale = Math.max(0.001, dishTargetW / h.dishWidth);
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
        const lockDim = s.isLocked ? 0.86 : 1;
        const baseFoodS = ((h.dishWidth * cfg.foodScale) / 0.30) * lockDim;
        const sy = gy * baseFoodS;
        h.foodPivot.position.set(0, h.dishMaxY * cfg.yFactor - h.foodMinY * sy, cfg.zOff);
        h.foodPivot.rotation.set(cfg.foodTiltX, 0, 0);
        h.foodPivot.scale.set(gx * baseFoodS, sy, gz * baseFoodS);
      }
    });

    // 2. Falling 3D parabolic duplicates
    const now = performance.now();
    for (const item of flyingItems) {
      const grp = flyRefs.current.get(item.id);
      if (!grp) continue;
      const t = MathUtils.clamp((now - item.startedAt) / item.durationMs, 0, 1);
      const u = t;
      const inv = 1 - u;
      const pxX = inv * inv * item.startX + 2 * inv * u * item.midX + u * u * item.endX;
      const pxY = inv * inv * item.startY + 2 * inv * u * item.peakY + u * u * item.endY;
      const scArc = MathUtils.lerp(1.05, 0.72, t * t) + Math.sin(Math.PI * t) * 0.16;
      const rawS = item.glbScale;
      const gs = Array.isArray(rawS) ? rawS[0] : rawS;
      const worldS = (56 * pxToWorld / 0.30) * gs * scArc;
      grp.position.set(toWorldX(pxX), toWorldY(pxY), 0.35);
      grp.rotation.set(0.18, t * Math.PI * 0.5 * item.spinDir, -t * 0.5 * item.spinDir);
      grp.scale.setScalar(worldS);
    }

    // 3. Piled miniature 3D foods inside the basket cavity (syncs with hop & impact bounce!)
    const cartEl = basketRef.current;
    if (cartEl) {
      const cr = cartEl.getBoundingClientRect();
      parseCssTransform2D(basketBounceElRef.current, BASKET_XFORM);
      const cartCx = cr.left - rootRect.left + cr.width * 0.5;
      const cartTop = cr.top - rootRect.top;
      for (const item of basketItems) {
        const grp = basketRefs.current.get(item.id);
        if (!grp) continue;
        const slot = PILE_SLOTS[item.slotIdx % PILE_SLOTS.length];
        const ageSec = Math.max(0, (now - item.addedAt) / 1000);
        const pop = ageSec < 0.24 ? 1 + Math.sin((ageSec / 0.24) * Math.PI) * 0.18 : 1;
        const localX = (slot.x / 204 - 0.5) * cr.width;
        const localY = (slot.y / 122) * cr.height;
        const pxX = cartCx + localX * Math.cos(BASKET_XFORM.rotRad) + BASKET_XFORM.tx;
        const pxY = cartTop + localY + localX * Math.sin(BASKET_XFORM.rotRad) + BASKET_XFORM.ty;
        const rawS = item.glbScale;
        const gs = Array.isArray(rawS) ? rawS[0] : rawS;
        const worldS = (44 * pxToWorld / 0.30) * gs * slot.scale * pop;
        grp.position.set(toWorldX(pxX), toWorldY(pxY), slot.zOff - 0.08);
        grp.rotation.set(0.14, slot.rotY, slot.rotZ - BASKET_XFORM.rotRad);
        grp.scale.setScalar(worldS);
      }
    }
  });

  if (!assetsReady) return null;

  return (
    <group name="FoodStoreScene3D">
      {slotList.map((item) => (
        <StoreSlot3D
          key={item.key}
          slotKey={item.key}
          foodId={item.foodId}
          glbPath={item.glbPath}
          dishKind={item.dishKind}
          handlesRef={slotHandlesRef}
        />
      ))}

      {flyingItems.map((item) => (
        <MiniFood3D
          key={`fly-${item.id}`}
          glbPath={item.glbPath}
          renderOrder={FLY_RENDER_ORDER}
          onRef={(g) => {
            if (g) flyRefs.current.set(item.id, g);
            else flyRefs.current.delete(item.id);
          }}
        />
      ))}

      {basketItems.map((item) => (
        <MiniFood3D
          key={`bsk-${item.id}`}
          glbPath={item.glbPath}
          renderOrder={DISH_RENDER_ORDER + 5}
          onRef={(g) => {
            if (g) basketRefs.current.set(item.id, g);
            else basketRefs.current.delete(item.id);
          }}
        />
      ))}
    </group>
  );
}

function StoreSlot3D({
  slotKey, foodId, glbPath, dishKind, handlesRef
}: {
  slotKey: string;
  foodId: string;
  glbPath: string | null;
  dishKind: DishKind;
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
      key: slotKey,
      slotGroup: slotGroupRef.current,
      dishPivot: dishPivotRef.current,
      foodPivot: foodPivotRef.current,
      dishKind,
      dishWidth: db.width,
      dishMaxY: db.maxY,
      foodMinY: fb.minY,
      hasFood: Boolean(foodObj)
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

function MiniFood3D({
  glbPath, renderOrder, onRef
}: {
  glbPath: string | null;
  renderOrder: number;
  onRef: (g: Group | null) => void;
}) {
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

