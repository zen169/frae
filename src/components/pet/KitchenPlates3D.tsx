import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CircleGeometry,
  MathUtils,
  MeshBasicMaterial,
  type Group,
  type Mesh,
  type Object3D,
  type PerspectiveCamera
} from 'three';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { getCachedGlbClone, loadOptionalGlb, setObjectRenderOrder } from '../../utils/customAssetLoader';
import {
  getCachedModelBounds,
  parseCssTransform2D,
  preloadAllKitchenGlbs,
  type KitchenPlateSlotRef,
  type ParsedCssTransform2D
} from '../../utils/kitchenTray3D';

interface KitchenPlates3DProps {
  visible: boolean;
  traySlotsRef: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  trayVersion: number;
}

interface MountedSlotHandle {
  key: string;
  slotGroup: Group | null;
  platePivot: Group | null;
  foodPivot: Group | null;
  shadowMesh: Mesh | null;
  plateTopSurfaceY: number;
  foodMinY: number;
  hasFoodGlb: boolean;
}

const SHARED_SHADOW_GEO = new CircleGeometry(0.14, 16);
const SHARED_SHADOW_MAT = new MeshBasicMaterial({
  color: '#5A3A24',
  transparent: true,
  opacity: 0.22,
  depthWrite: false
});

const PLATE_XFORM: ParsedCssTransform2D = { rotRad: 0, scaleX: 1, scaleY: 1, tx: 0, ty: 0 };
const FOOD_XFORM: ParsedCssTransform2D = { rotRad: 0, scaleX: 1, scaleY: 1, tx: 0, ty: 0 };
const PLATE_RENDER_ORDER = 20;

/**
 * Renders always-visible 3D `plate_ceramic.glb` plates and resting 3D clay food `.glb`s
 * in camera-locked foreground space inside `PetCanvas` (zero extra WebGL context).
 * Each food is nested DIRECTLY inside its `platePivot` `<group>` and seated squarely on
 * `plate_ceramic.glb`'s measured top surface so it NEVER sinks below the plate.
 */
export function KitchenPlates3D({ visible, traySlotsRef, trayVersion }: KitchenPlates3DProps) {
  const hudRootRef = useRef<Group>(null);
  const handlesRef = useRef<Map<string, MountedSlotHandle>>(new Map());
  const [assetsReady, setAssetsReady] = useState(() =>
    Boolean(getCachedGlbClone(FEEDING_CONFIG.food3D.plateGlbPath))
  );
  const [slotList, setSlotList] = useState<Array<{ key: string; foodId: string; glbPath: string | null }>>([]);

  useEffect(() => {
    let alive = true;
    void preloadAllKitchenGlbs().then(() => {
      if (alive) setAssetsReady(true);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!visible) {
      setSlotList([]);
      return;
    }
    const next: Array<{ key: string; foodId: string; glbPath: string | null }> = [];
    traySlotsRef.current.forEach((slot) => {
      next.push({ key: slot.key, foodId: slot.foodId, glbPath: slot.glbPath });
    });
    setSlotList(next);
  }, [traySlotsRef, trayVersion, visible]);

  useFrame(({ camera, gl }) => {
    const hudRoot = hudRootRef.current;
    if (!hudRoot) return;
    hudRoot.visible = visible;
    if (!visible) return;

    const pCam = camera as PerspectiveCamera;
    const f3 = FEEDING_CONFIG.food3D;
    const rect = gl.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    hudRoot.position.copy(pCam.position);
    hudRoot.quaternion.copy(pCam.quaternion);

    const fovRad = MathUtils.degToRad(pCam.fov || 40);
    const halfH = Math.tan(fovRad * 0.5) * f3.trayDepthM;
    const halfW = halfH * (rect.width / rect.height);
    const pxToWorld = (halfH * 2) / rect.height;

    const slots = traySlotsRef.current;
    handlesRef.current.forEach((h) => {
      const slot = slots.get(h.key);
      const sg = h.slotGroup;
      if (!slot || !sg || !slot.plateAnchorEl || !assetsReady) {
        if (sg) sg.visible = false;
        return;
      }

      const pr = slot.plateAnchorEl.getBoundingClientRect();
      if (pr.width <= 1 || pr.height <= 1) {
        sg.visible = false;
        return;
      }
      const cx = pr.left + pr.width * 0.5;
      const cy = pr.bottom - pr.height * f3.plateCenterBottomRatio;
      if (cx < rect.left - 130 || cx > rect.right + 130) {
        sg.visible = false;
        return;
      }
      sg.visible = true;

      const ndcX = ((cx - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((cy - rect.top) / rect.height) * 2 - 1);
      sg.position.set(ndcX * halfW, ndcY * halfH, -f3.trayDepthM);

      parseCssTransform2D(slot.plateBounceEl, PLATE_XFORM);
      const baseSlotPxW = pr.width / Math.max(0.1, PLATE_XFORM.scaleX);
      // Smooth hero scale boost for the middle plate (works seamlessly across both looping & static carousels!)
      const distFromCenterPx = Math.abs(cx - (rect.left + rect.width * 0.5));
      const heroT = 1 - MathUtils.clamp(distFromCenterPx / f3.heroScaleRadiusPx, 0, 1);
      const smoothHeroT = heroT * heroT * (3 - 2 * heroT);
      const heroMult = MathUtils.lerp(f3.sideScaleMult, f3.centerScaleMult, smoothHeroT);

      const plateWorldW = baseSlotPxW * pxToWorld * f3.plateVisualWidthMult * heroMult;
      const plateScale = Math.max(0.001, plateWorldW / f3.plateGlbWidthM);

      // Keep the 2D `xN` badge cleanly positioned above/beside the scaled plate with zero React re-renders.
      if (slot.badgeEl) {
        const badgeLiftY = -Math.round((heroMult - 1) * 44);
        const badgePushX = Math.round((heroMult - 1) * 18);
        slot.badgeEl.style.translate = `${badgePushX}px ${badgeLiftY}px`;
      }

      if (h.platePivot) {
        h.platePivot.rotation.set(f3.plateTiltXRad, 0, -PLATE_XFORM.rotRad * 0.9);
        h.platePivot.scale.set(
          plateScale * PLATE_XFORM.scaleX,
          plateScale * PLATE_XFORM.scaleY,
          plateScale * PLATE_XFORM.scaleX
        );
      }

      const showFood = h.hasFoodGlb && !slot.isFoodHidden;
      if (h.shadowMesh) {
        h.shadowMesh.visible = showFood;
        h.shadowMesh.position.y = h.plateTopSurfaceY + 0.002;
      }

      if (h.foodPivot) {
        if (!showFood) {
          h.foodPivot.visible = false;
          return;
        }
        parseCssTransform2D(slot.foodAnimEl, FOOD_XFORM);
        const fsx = Math.max(0, FOOD_XFORM.scaleX);
        const fsy = Math.max(0, FOOD_XFORM.scaleY);
        h.foodPivot.visible = fsx > 0.04 && fsy > 0.04;
        if (!h.foodPivot.visible) return;

        const rawScale = slot.glbScale;
        const gsX = Array.isArray(rawScale) ? rawScale[0] : rawScale;
        const gsY = Array.isArray(rawScale) ? rawScale[1] : rawScale;
        const gsZ = Array.isArray(rawScale) ? rawScale[2] : rawScale;
        const localFoodBase = (f3.plateGlbWidthM * f3.restingFoodScaleRatio) / 0.30;
        const liftY = Math.max(0, -FOOD_XFORM.ty * 0.004);
        const finalSy = gsY * localFoodBase * fsy;

        // Seated squarely on plate_ceramic.glb's measured top surface (never sinks below plate!).
        h.foodPivot.position.set(
          FOOD_XFORM.tx * 0.003,
          h.plateTopSurfaceY - h.foodMinY * finalSy + liftY,
          0.012
        );
        h.foodPivot.rotation.set(f3.restingFoodTiltXRad, 0, -FOOD_XFORM.rotRad * 0.9);
        h.foodPivot.scale.set(
          gsX * localFoodBase * fsx,
          finalSy,
          gsZ * localFoodBase * fsx
        );
      }
    });
  });

  if (!visible) return null;

  return (
    <group ref={hudRootRef} name="KitchenPlates3D">
      {assetsReady &&
        slotList.map((item) => (
          <PlateSlot3D
            key={item.key}
            slotKey={item.key}
            foodId={item.foodId}
            glbPath={item.glbPath}
            handlesRef={handlesRef}
          />
        ))}
    </group>
  );
}

interface PlateSlot3DProps {
  slotKey: string;
  foodId: string;
  glbPath: string | null;
  handlesRef: React.MutableRefObject<Map<string, MountedSlotHandle>>;
}

function PlateSlot3D({ slotKey, foodId, glbPath, handlesRef }: PlateSlot3DProps) {
  const slotGroupRef = useRef<Group>(null);
  const platePivotRef = useRef<Group>(null);
  const foodPivotRef = useRef<Group>(null);
  const shadowMeshRef = useRef<Mesh>(null);
  const [plateObj, setPlateObj] = useState<Object3D | null>(() => {
    const obj = getCachedGlbClone(FEEDING_CONFIG.food3D.plateGlbPath);
    if (obj) setObjectRenderOrder(obj, PLATE_RENDER_ORDER);
    return obj;
  });
  const [foodObj, setFoodObj] = useState<Object3D | null>(() => {
    const obj = getCachedGlbClone(glbPath);
    if (obj) setObjectRenderOrder(obj, PLATE_RENDER_ORDER + 1);
    return obj;
  });

  useEffect(() => {
    if (plateObj) return undefined;
    let alive = true;
    void loadOptionalGlb(FEEDING_CONFIG.food3D.plateGlbPath, 'Dish_plate_ceramic').then((obj) => {
      if (!alive || !obj) return;
      setObjectRenderOrder(obj, PLATE_RENDER_ORDER);
      setPlateObj(obj);
    });
    return () => { alive = false; };
  }, [plateObj]);

  useEffect(() => {
    if (!glbPath) { setFoodObj(null); return undefined; }
    let alive = true;
    const cached = getCachedGlbClone(glbPath);
    if (cached) {
      setObjectRenderOrder(cached, PLATE_RENDER_ORDER + 1);
      setFoodObj(cached);
      return undefined;
    }
    void loadOptionalGlb(glbPath, `PlateFood_${foodId}`).then((obj) => {
      if (!alive || !obj) return;
      setObjectRenderOrder(obj, PLATE_RENDER_ORDER + 1);
      setFoodObj(obj);
    });
    return () => { alive = false; };
  }, [foodId, glbPath]);

  useEffect(() => {
    const platePath = FEEDING_CONFIG.food3D.plateGlbPath;
    const plateBounds = plateObj ? getCachedModelBounds(platePath, plateObj) : { minY: 0, maxY: 0.057, width: 0.42 };
    const plateTopSurfaceY = plateBounds.maxY * FEEDING_CONFIG.food3D.plateSurfaceYFactor;
    const foodMinY = glbPath && foodObj ? getCachedModelBounds(glbPath, foodObj).minY : -0.15;
    handlesRef.current.set(slotKey, {
      key: slotKey,
      slotGroup: slotGroupRef.current,
      platePivot: platePivotRef.current,
      foodPivot: foodPivotRef.current,
      shadowMesh: shadowMeshRef.current,
      plateTopSurfaceY,
      foodMinY,
      hasFoodGlb: Boolean(foodObj)
    });
    return () => { handlesRef.current.delete(slotKey); };
  }, [foodObj, glbPath, handlesRef, plateObj, slotKey]);

  return (
    <group ref={slotGroupRef} name={`KitchenPlateSlot_${slotKey}`} visible={false}>
      <group ref={platePivotRef}>
        {plateObj && <primitive object={plateObj} />}
        <mesh
          ref={shadowMeshRef}
          geometry={SHARED_SHADOW_GEO}
          material={SHARED_SHADOW_MAT}
          renderOrder={PLATE_RENDER_ORDER}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.056, 0]}
          visible={false}
        />
        <group ref={foodPivotRef} visible={false}>
          {foodObj && <primitive object={foodObj} />}
        </group>
      </group>
    </group>
  );
}
